"""
xArm Serial Driver — Protocolo Hiwonder Bus Servo
Comunicación directa con el brazo xArm 1S (6-DOF) vía UART/USB.

Protocolo de trama:
  Header: 0x55 0x55
  Length: Número de parámetros + 2
  CMD:    Comando (0x03 = mover, 0x15 = leer pos, etc.)
  Params: Datos específicos del comando
"""

import serial
import threading
import time
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class XArmDriver:
    """
    Driver singleton para controlar el brazo xArm vía protocolo serial Hiwonder.

    Encapsula la construcción de tramas hexadecimales y la comunicación serial
    thread-safe con el controlador STM32 del brazo.
    """

    # ── Comandos del protocolo Hiwonder ──
    CMD_SERVO_MOVE = 0x03
    CMD_ACTION_GROUP_RUN = 0x06
    CMD_ACTION_STOP = 0x07
    CMD_ACTION_SPEED = 0x0B
    CMD_GET_BATTERY_VOLTAGE = 0x0F
    CMD_SERVO_STOP = 0x14
    CMD_SERVO_POS_READ = 0x15

    # ── Constantes ──
    HEADER = bytes([0x55, 0x55])
    SERVO_MIN_POS = 0
    SERVO_MAX_POS = 1000
    NUM_SERVOS = 6

    # ── Singleton ──
    _instance: Optional["XArmDriver"] = None
    _lock = threading.Lock()

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def __init__(
        self,
        port: str = "COM7",
        baudrate: int = 9600,
        timeout: float = 1.0,
        simulation: bool = False,
    ):
        if self._initialized:
            return
        self._initialized = True

        self.port = port
        self.baudrate = baudrate
        self.timeout = timeout
        self.simulation = simulation
        self._serial: Optional[serial.Serial] = None
        self._serial_lock = threading.Lock()
        self._connected = False
        self._last_positions = {i: 500 for i in range(1, 7)}

    # ══════════════════════════════════════════════
    #  CONEXIÓN
    # ══════════════════════════════════════════════

    def connect(self) -> bool:
        """Abre el puerto serial hacia el xArm."""
        if self.simulation:
            logger.info("[SIM] Modo simulación activo — no se abre puerto serial")
            self._connected = True
            return True

        try:
            with self._serial_lock:
                if self._serial and self._serial.is_open:
                    self._serial.close()

                self._serial = serial.Serial(
                    port=self.port,
                    baudrate=self.baudrate,
                    timeout=self.timeout,
                )
                self._connected = True
                logger.info(f"Conectado a {self.port} @ {self.baudrate} baud")
                return True
        except serial.SerialException as e:
            logger.error(f"Error al conectar a {self.port}: {e}")
            self._connected = False
            return False

    def disconnect(self):
        """Cierra el puerto serial."""
        with self._serial_lock:
            if self._serial and self._serial.is_open:
                self._serial.close()
            self._connected = False
            logger.info("Puerto serial cerrado")

    @property
    def is_connected(self) -> bool:
        if self.simulation:
            return self._connected
        return self._connected and self._serial is not None and self._serial.is_open

    # ══════════════════════════════════════════════
    #  PROTOCOLO — Construcción de tramas
    # ══════════════════════════════════════════════

    def _build_frame(self, cmd: int, params: list[int]) -> bytearray:
        """
        Construye una trama completa del protocolo Hiwonder.

        Formato: [0x55, 0x55, length, cmd, ...params]
        length = len(params) + 2
        """
        length = len(params) + 2
        frame = bytearray([0x55, 0x55, length, cmd]) + bytearray(params)
        return frame

    def _send(self, frame: bytearray) -> bool:
        """Envía una trama por el puerto serial."""
        if self.simulation:
            hex_str = " ".join(f"0x{b:02X}" for b in frame)
            logger.info(f"[SIM] TX → {hex_str}")
            return True

        if not self.is_connected:
            logger.error("No conectado — imposible enviar trama")
            return False

        try:
            with self._serial_lock:
                self._serial.write(frame)
                self._serial.flush()
            hex_str = " ".join(f"0x{b:02X}" for b in frame)
            logger.debug(f"TX → {hex_str}")
            return True
        except serial.SerialException as e:
            logger.error(f"Error de escritura serial: {e}")
            return False

    def _read(self, size: int) -> Optional[bytes]:
        """Lee bytes del puerto serial."""
        if self.simulation:
            logger.info(f"[SIM] RX ← (simulado, {size} bytes)")
            return None

        if not self.is_connected:
            return None

        try:
            with self._serial_lock:
                data = self._serial.read(size)
            if data:
                hex_str = " ".join(f"0x{b:02X}" for b in data)
                logger.debug(f"RX ← {hex_str}")
            return data if len(data) == size else None
        except serial.SerialException as e:
            logger.error(f"Error de lectura serial: {e}")
            return None

    # ══════════════════════════════════════════════
    #  COMANDOS DE ALTO NIVEL
    # ══════════════════════════════════════════════

    def move_servo(self, servo_id: int, position: int, time_ms: int = 1000) -> bool:
        """
        Mueve un servo individual a una posición.

        Args:
            servo_id: ID del servo (1-6)
            position: Posición destino (0-1000)
            time_ms:  Duración del movimiento en ms
        """
        position = max(self.SERVO_MIN_POS, min(self.SERVO_MAX_POS, position))

        params = [
            0x01,                       # Número de servos
            time_ms & 0xFF,             # Tiempo low byte
            (time_ms >> 8) & 0xFF,      # Tiempo high byte
            servo_id,                   # ID del servo
            position & 0xFF,            # Posición low byte
            (position >> 8) & 0xFF,     # Posición high byte
        ]

        frame = self._build_frame(self.CMD_SERVO_MOVE, params)
        logger.info(
            f"Mover servo {servo_id} → pos {position} en {time_ms}ms"
        )
        self._last_positions[servo_id] = position
        return self._send(frame)

    def move_servos(
        self, servos: list[dict], time_ms: int = 1000
    ) -> bool:
        """
        Mueve múltiples servos simultáneamente.

        Args:
            servos:  Lista de dicts [{id: int, position: int}, ...]
            time_ms: Duración del movimiento en ms
        """
        num = len(servos)
        if num == 0 or num > self.NUM_SERVOS:
            logger.error(f"Número de servos inválido: {num}")
            return False

        params = [
            num,
            time_ms & 0xFF,
            (time_ms >> 8) & 0xFF,
        ]

        for s in servos:
            sid = s["id"]
            pos = max(self.SERVO_MIN_POS, min(self.SERVO_MAX_POS, s["position"]))
            params.extend([
                sid,
                pos & 0xFF,
                (pos >> 8) & 0xFF,
            ])

        frame = self._build_frame(self.CMD_SERVO_MOVE, params)
        ids_str = ", ".join(f"S{s['id']}→{s['position']}" for s in servos)
        logger.info(f"Mover servos [{ids_str}] en {time_ms}ms")
        for s in servos:
            self._last_positions[s['id']] = s['position']
        return self._send(frame)

    def read_servo_position(self, servo_id: int) -> Optional[int]:
        """
        Lee la posición actual de un servo.

        Args:
            servo_id: ID del servo (1-6)

        Returns:
            Posición actual (0-1000) o None si falla
        """
        params = [
            0x01,       # Cantidad de servos a leer
            servo_id,   # ID del servo
        ]
        frame = self._build_frame(self.CMD_SERVO_POS_READ, params)

        if not self.simulation and self.is_connected:
            try:
                with self._serial_lock:
                    self._serial.reset_input_buffer()
            except Exception:
                pass

        if not self._send(frame):
            return self._last_positions.get(servo_id, 500)

        # Esperar respuesta del controlador
        time.sleep(0.04)

        # Respuesta esperada: 0x55 0x55 LEN 0x15 COUNT [ID POS_L POS_H ...]
        header = self._read(2)
        if header != b"\x55\x55":
            logger.warning("Header de respuesta inválido")
            return self._last_positions.get(servo_id, 500)

        length_byte = self._read(1)
        if not length_byte:
            return self._last_positions.get(servo_id, 500)
        length = length_byte[0]

        body = self._read(length)
        if not body or len(body) < 4:
            return self._last_positions.get(servo_id, 500)

        # body[0] = CMD (0x15), body[1] = count, body[2] = ID
        # body[3] = POS_L, body[4] = POS_H
        if body[0] == self.CMD_SERVO_POS_READ and len(body) >= 5:
            pos = body[3] | (body[4] << 8)
            logger.info(f"Servo {servo_id} posición actual: {pos}")
            self._last_positions[servo_id] = pos
            return pos

        return self._last_positions.get(servo_id, 500)

    def read_all_positions(self) -> dict[int, Optional[int]]:
        """Lee la posición de todos los servos (1-6)."""
        positions = {}
        for sid in range(1, self.NUM_SERVOS + 1):
            positions[sid] = self.read_servo_position(sid)
            if not self.simulation:
                time.sleep(0.02)  # Pequeña pausa entre lecturas
        return positions

    def stop_servo(self, servo_id: int) -> bool:
        """Detiene el movimiento de un servo específico."""
        params = [0x01, servo_id]
        frame = self._build_frame(self.CMD_SERVO_STOP, params)
        logger.info(f"Deteniendo servo {servo_id}")
        return self._send(frame)

    def stop_all(self) -> bool:
        """Detiene todos los servos."""
        params = [self.NUM_SERVOS] + list(range(1, self.NUM_SERVOS + 1))
        frame = self._build_frame(self.CMD_SERVO_STOP, params)
        logger.info("Deteniendo todos los servos")
        return self._send(frame)

    def get_battery_voltage(self) -> Optional[int]:
        """
        Lee el voltaje de la batería.

        Returns:
            Voltaje en mV o None si falla
        """
        frame = self._build_frame(self.CMD_GET_BATTERY_VOLTAGE, [])

        if self.simulation:
            self._send(frame)
            return 7400  # 7.4V simulado

        if not self._send(frame):
            return None

        time.sleep(0.05)

        header = self._read(2)
        if header != b"\x55\x55":
            return None

        length_byte = self._read(1)
        if not length_byte:
            return None

        body = self._read(length_byte[0])
        if not body or len(body) < 3:
            return None

        if body[0] == self.CMD_GET_BATTERY_VOLTAGE:
            voltage = body[1] | (body[2] << 8)
            logger.info(f"Voltaje batería: {voltage}mV")
            return voltage

        return None

    # ══════════════════════════════════════════════
    #  UTILIDADES
    # ══════════════════════════════════════════════

    @staticmethod
    def position_to_angle(position: int) -> float:
        """Convierte posición servo (0-1000) a ángulo (0°-240°)."""
        return (position / 1000.0) * 240.0

    @staticmethod
    def angle_to_position(angle: float) -> int:
        """Convierte ángulo (0°-240°) a posición servo (0-1000)."""
        return int((angle / 240.0) * 1000.0)

    def get_status(self) -> dict:
        """Retorna el estado actual del driver."""
        voltage = self.get_battery_voltage() if self.is_connected else None
        return {
            "connected": self.is_connected,
            "port": self.port,
            "baudrate": self.baudrate,
            "simulation": self.simulation,
            "voltage_mv": voltage,
        }
