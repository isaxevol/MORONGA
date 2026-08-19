"""
Views — Endpoints REST para controlar el brazo xArm 1S.
"""

import logging

from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .arm_driver import XArmDriver
from .kinematics import XArmKinematics
from .sequences import SequenceExecutor
from .serializers import (
    ConnectSerializer,
    KinematicsMoveSerializer,
    SequenceRunSerializer,
    ServoMoveAllSerializer,
    ServoMoveSerializer,
)

logger = logging.getLogger(__name__)

# ══════════════════════════════════════════════
#  Instancias globales (singleton)
# ══════════════════════════════════════════════

_driver = XArmDriver(
    port=getattr(settings, "XARM_SERIAL_PORT", "COM7"),
    baudrate=getattr(settings, "XARM_BAUDRATE", 9600),
    timeout=getattr(settings, "XARM_TIMEOUT", 1.0),
    simulation=getattr(settings, "XARM_SIMULATION", True),
)

_kinematics = XArmKinematics()
_executor = SequenceExecutor(_driver)

# Auto-connect al iniciar
_driver.connect()


def _get_driver() -> XArmDriver:
    return _driver


def _get_executor() -> SequenceExecutor:
    return _executor


# ══════════════════════════════════════════════
#  SERVO — Control individual y múltiple
# ══════════════════════════════════════════════


@api_view(["POST"])
def servo_move(request):
    """
    POST /api/servo/move/
    Mover un servo individual.
    Body: {"id": 3, "position": 500, "time": 1000}
    """
    serializer = ServoMoveSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    driver = _get_driver()

    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    success = driver.move_servo(data["id"], data["position"], data["time"])
    if success:
        return Response({
            "status": "ok",
            "servo_id": data["id"],
            "position": data["position"],
            "time_ms": data["time"],
        })
    return Response(
        {"error": "Error al enviar comando"},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


@api_view(["POST"])
def servo_move_all(request):
    """
    POST /api/servo/move-all/
    Mover múltiples servos simultáneamente.
    Body: {"servos": [{"id": 1, "position": 500}, ...], "time": 1000}
    """
    serializer = ServoMoveAllSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    driver = _get_driver()

    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    success = driver.move_servos(data["servos"], data["time"])
    if success:
        return Response({
            "status": "ok",
            "servos": data["servos"],
            "time_ms": data["time"],
        })
    return Response(
        {"error": "Error al enviar comando"},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


@api_view(["GET"])
def servo_position(request, servo_id):
    """
    GET /api/servo/position/<id>/
    Leer posición actual de un servo.
    """
    if servo_id < 1 or servo_id > 6:
        return Response(
            {"error": "ID de servo inválido (1-6)"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    driver = _get_driver()
    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    position = driver.read_servo_position(servo_id)
    if position is not None:
        return Response({
            "servo_id": servo_id,
            "position": position,
            "angle_deg": driver.position_to_angle(position),
        })
    return Response(
        {"error": f"No se pudo leer la posición del servo {servo_id}"},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


@api_view(["GET"])
def servo_positions_all(request):
    """
    GET /api/servo/positions/
    Leer posición de todos los servos.
    """
    driver = _get_driver()
    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    positions = driver.read_all_positions()
    result = {}
    for sid, pos in positions.items():
        result[str(sid)] = {
            "position": pos,
            "angle_deg": driver.position_to_angle(pos) if pos is not None else None,
        }
    return Response({"servos": result})


# ══════════════════════════════════════════════
#  SECUENCIAS / MACROS
# ══════════════════════════════════════════════


@api_view(["GET"])
def sequence_list(request):
    """
    GET /api/sequences/
    Listar todas las secuencias disponibles.
    """
    sequences = SequenceExecutor.list_sequences()
    executor = _get_executor()
    return Response({
        "sequences": sequences,
        "executor_status": executor.status,
    })


@api_view(["POST"])
def sequence_run(request):
    """
    POST /api/sequence/run/
    Ejecutar una secuencia por nombre.
    Body: {"name": "home"}
    """
    serializer = SequenceRunSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    driver = _get_driver()
    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    executor = _get_executor()
    name = serializer.validated_data["name"]
    box_width_mm = serializer.validated_data.get("box_width_mm")

    sequence_obj = None
    if name == "pick_custom_box" or box_width_mm is not None:
        from .sequences import create_custom_box_sequence
        width = box_width_mm if box_width_mm is not None else 25.0
        sequence_obj = create_custom_box_sequence(width)

    started = executor.run_sequence(name, sequence_obj=sequence_obj)

    if started:
        msg = f"Secuencia '{name}' iniciada"
        if box_width_mm is not None:
            msg += f" (ancho de caja: {box_width_mm} mm)"
        return Response({
            "status": "ok",
            "message": msg,
            "executor_status": executor.status,
        })
    return Response(
        {"error": f"No se pudo iniciar la secuencia '{name}'. ¿Ya hay una en ejecución?"},
        status=status.HTTP_409_CONFLICT,
    )


@api_view(["POST"])
def sequence_stop(request):
    """
    POST /api/sequence/stop/
    Detener la secuencia en ejecución.
    """
    executor = _get_executor()
    executor.stop()
    return Response({
        "status": "ok",
        "message": "Secuencia detenida",
    })


# ══════════════════════════════════════════════
#  CINEMÁTICA
# ══════════════════════════════════════════════


@api_view(["POST"])
def kinematics_move(request):
    """
    POST /api/kinematics/move/
    Mover a una coordenada XYZ usando cinemática inversa.
    Body: {"x": 150, "y": 0, "z": 100, "gripper": 500, "time": 1500}
    """
    serializer = KinematicsMoveSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    driver = _get_driver()

    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    # Calcular IK
    result = _kinematics.inverse_kinematics(
        x=data["x"],
        y=data["y"],
        z=data["z"],
        pitch_deg=data["pitch"],
    )

    if not result.success:
        return Response(
            {"error": result.message, "reachable": False},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Construir movimiento: IK da servos para joints 2-5, más gripper y roll
    servos = [
        {"id": 1, "position": data["gripper"]},          # Pinza
        {"id": 2, "position": result.servo_positions[0]},  # Base
        {"id": 3, "position": result.servo_positions[1]},  # Hombro
        {"id": 4, "position": result.servo_positions[2]},  # Codo
        {"id": 5, "position": result.servo_positions[3]},  # Muñeca
    ]

    success = driver.move_servos(servos, data["time"])

    if success:
        return Response({
            "status": "ok",
            "target": {"x": data["x"], "y": data["y"], "z": data["z"]},
            "angles_deg": result.angles_deg,
            "servo_positions": result.servo_positions,
            "reachable": True,
        })
    return Response(
        {"error": "Error al enviar comando al brazo"},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


@api_view(["GET"])
def kinematics_forward(request):
    """
    GET /api/kinematics/forward/
    Calcular posición XYZ actual usando cinemática directa.
    """
    driver = _get_driver()
    if not driver.is_connected:
        return Response(
            {"error": "Brazo no conectado"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    # Leer posiciones de servos 2-5
    positions = []
    for sid in range(2, 6):
        pos = driver.read_servo_position(sid)
        if pos is None:
            return Response(
                {"error": f"No se pudo leer servo {sid}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        positions.append(pos)

    fk = _kinematics.forward_from_servos(positions)
    return Response({
        "x": round(fk.x, 2),
        "y": round(fk.y, 2),
        "z": round(fk.z, 2),
        "angles_deg": [round(a, 2) for a in fk.angles_deg],
        "servo_positions": positions,
    })


@api_view(["GET"])
def kinematics_workspace(request):
    """
    GET /api/kinematics/workspace/
    Información del workspace alcanzable.
    """
    info = _kinematics.get_workspace_info()
    return Response(info)


# ══════════════════════════════════════════════
#  STATUS Y CONEXIÓN
# ══════════════════════════════════════════════


@api_view(["GET"])
def arm_status(request):
    """
    GET /api/status/
    Estado general del brazo.
    """
    driver = _get_driver()
    executor = _get_executor()

    return Response({
        "driver": driver.get_status(),
        "sequence": executor.status,
    })


@api_view(["POST"])
def arm_connect(request):
    """
    POST /api/connect/
    Conectar o reconectar el puerto serial.
    Body: {"port": "COM7", "baudrate": 9600, "simulation": false}
    """
    serializer = ConnectSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    driver = _get_driver()

    # Reconectar con nuevos parámetros
    driver.disconnect()
    driver.port = data["port"]
    driver.baudrate = data["baudrate"]
    driver.simulation = data["simulation"]

    success = driver.connect()
    if success:
        return Response({
            "status": "ok",
            "message": f"Conectado a {data['port']} @ {data['baudrate']} baud"
                       + (" (simulación)" if data["simulation"] else ""),
            "driver": driver.get_status(),
        })
    return Response(
        {"error": f"No se pudo conectar a {data['port']}"},
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


@api_view(["POST"])
def arm_disconnect(request):
    """
    POST /api/disconnect/
    Desconectar el puerto serial.
    """
    driver = _get_driver()
    driver.disconnect()
    return Response({
        "status": "ok",
        "message": "Desconectado",
    })


@api_view(["POST"])
def arm_stop(request):
    """
    POST /api/stop/
    Parada de emergencia — detener todos los servos y secuencias.
    """
    driver = _get_driver()
    executor = _get_executor()

    executor.stop()
    driver.stop_all()

    return Response({
        "status": "ok",
        "message": "Parada de emergencia ejecutada",
    })
