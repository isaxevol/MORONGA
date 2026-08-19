"""
Serializers — Validación de datos de entrada para la API REST.
"""

from rest_framework import serializers


class ServoMoveSerializer(serializers.Serializer):
    """Mover un servo individual."""
    id = serializers.IntegerField(min_value=1, max_value=6)
    position = serializers.IntegerField(min_value=0, max_value=1000)
    time = serializers.IntegerField(min_value=100, max_value=10000, default=1000)


class ServoItemSerializer(serializers.Serializer):
    """Un servo dentro de un movimiento múltiple."""
    id = serializers.IntegerField(min_value=1, max_value=6)
    position = serializers.IntegerField(min_value=0, max_value=1000)


class ServoMoveAllSerializer(serializers.Serializer):
    """Mover múltiples servos simultáneamente."""
    servos = ServoItemSerializer(many=True)
    time = serializers.IntegerField(min_value=100, max_value=10000, default=1000)

    def validate_servos(self, value):
        if not value:
            raise serializers.ValidationError("Se requiere al menos un servo")
        if len(value) > 6:
            raise serializers.ValidationError("Máximo 6 servos")
        # Verificar IDs únicos
        ids = [s["id"] for s in value]
        if len(ids) != len(set(ids)):
            raise serializers.ValidationError("IDs de servo duplicados")
        return value


class SequenceRunSerializer(serializers.Serializer):
    """Ejecutar una secuencia por nombre."""
    name = serializers.CharField(max_length=50)
    box_width_mm = serializers.FloatField(
        required=False,
        allow_null=True,
        min_value=5.0,
        max_value=60.0,
        help_text="Medida opcional de la caja en mm para adaptar la pinza (5.0 a 60.0 mm)"
    )



class KinematicsMoveSerializer(serializers.Serializer):
    """Mover a una coordenada XYZ usando cinemática inversa."""
    x = serializers.FloatField()
    y = serializers.FloatField()
    z = serializers.FloatField()
    gripper = serializers.IntegerField(
        min_value=0, max_value=1000, default=500,
        help_text="Posición de la pinza (0=abierta, 1000=cerrada)"
    )
    time = serializers.IntegerField(min_value=100, max_value=10000, default=1500)
    pitch = serializers.FloatField(
        default=-90.0,
        help_text="Ángulo de pitch de la pinza en grados (-90=hacia abajo)"
    )


class ConnectSerializer(serializers.Serializer):
    """Parámetros de conexión serial."""
    port = serializers.CharField(max_length=20, default="COM7")
    baudrate = serializers.IntegerField(default=9600)
    simulation = serializers.BooleanField(default=False)
