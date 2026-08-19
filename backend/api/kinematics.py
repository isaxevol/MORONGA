"""
Cinemática Inversa — Modelo Denavit-Hartenberg para xArm 1S (6-DOF)

Simplificación geométrica:
  - Servos 2-5 controlan la posición XYZ (4-DOF posicionamiento)
  - Servo 6 controla la orientación de la muñeca (roll)
  - Servo 1 controla la pinza (apertura/cierre)

Tabla DH (convención estándar):
  Joint   θ (var)     d (mm)    a (mm)    α (rad)
  ─────   ────────    ──────    ──────    ───────
  1 Base   θ₁          72        0         π/2
  2 Hombro θ₂           0       104         0
  3 Codo   θ₃           0       104         0
  4 Muñeca θ₄           0        66         0

NOTA: Las longitudes d1, a2, a3, a4 son aproximadas.
      Medir tu brazo armado para máxima precisión.
"""

import math
import logging
from dataclasses import dataclass
from typing import Optional

import numpy as np

logger = logging.getLogger(__name__)


# ══════════════════════════════════════════════
#  Parámetros del brazo (MEDIR Y AJUSTAR)
# ══════════════════════════════════════════════

@dataclass
class ArmConfig:
    """Dimensiones físicas del brazo xArm 1S."""
    d1: float = 72.0    # Base → Hombro (altura, mm)
    a2: float = 104.0   # Hombro → Codo (mm)
    a3: float = 104.0   # Codo → Muñeca (mm)
    a4: float = 66.0    # Muñeca → Punta pinza (mm)

    # Límites de ángulo por articulación (grados)
    # Servo range: 0-1000 → 0°-240° → offset al centro en 120°
    joint_limits: tuple = (
        (-120.0, 120.0),   # Base (θ₁)
        (-120.0, 120.0),   # Hombro (θ₂)
        (-120.0, 120.0),   # Codo (θ₃)
        (-120.0, 120.0),   # Muñeca (θ₄)
    )

    # Offsets: posición servo 500 = ángulo 0° (centro)
    servo_center: int = 500


# ══════════════════════════════════════════════
#  Resultado de Cinemática
# ══════════════════════════════════════════════

@dataclass
class IKResult:
    """Resultado del cálculo de cinemática inversa."""
    success: bool
    angles_deg: Optional[list[float]] = None   # [θ₁, θ₂, θ₃, θ₄] en grados
    servo_positions: Optional[list[int]] = None  # Posiciones servo (0-1000)
    message: str = ""


@dataclass
class FKResult:
    """Resultado del cálculo de cinemática directa."""
    x: float = 0.0
    y: float = 0.0
    z: float = 0.0
    angles_deg: Optional[list[float]] = None


# ══════════════════════════════════════════════
#  Motor de Cinemática
# ══════════════════════════════════════════════

class XArmKinematics:
    """
    Solver de cinemática directa e inversa para el xArm 1S.

    Usa solución geométrica (analítica) para el cálculo de IK,
    que es más eficiente y determinista que métodos numéricos
    para un brazo planar con base rotatoria.
    """

    def __init__(self, config: Optional[ArmConfig] = None):
        self.config = config or ArmConfig()

    # ── Conversiones servo ↔ ángulo ──

    def angle_to_servo(self, angle_deg: float) -> int:
        """
        Convierte ángulo (grados, 0° = centro) a posición servo (0-1000).

        El servo tiene rango 0-240°, con 120° siendo el centro mecánico.
        Posición servo 500 = 120° = nuestro 0°.
        """
        # angle_deg ∈ [-120, 120] → servo ∈ [0, 1000]
        servo_pos = int(self.config.servo_center + (angle_deg / 120.0) * 500)
        return max(0, min(1000, servo_pos))

    def servo_to_angle(self, servo_pos: int) -> float:
        """
        Convierte posición servo (0-1000) a ángulo (grados, 0° = centro).
        """
        return ((servo_pos - self.config.servo_center) / 500.0) * 120.0

    # ── Matrices de transformación DH ──

    @staticmethod
    def dh_matrix(theta_rad: float, d: float, a: float, alpha_rad: float) -> np.ndarray:
        """
        Matriz de transformación homogénea Denavit-Hartenberg (convención estándar).

        T = Rz(θ) · Tz(d) · Tx(a) · Rx(α)
        """
        ct, st = math.cos(theta_rad), math.sin(theta_rad)
        ca, sa = math.cos(alpha_rad), math.sin(alpha_rad)

        return np.array([
            [ct, -st * ca,  st * sa, a * ct],
            [st,  ct * ca, -ct * sa, a * st],
            [0,        sa,       ca,      d],
            [0,         0,        0,      1],
        ])

    # ══════════════════════════════════════════════
    #  CINEMÁTICA DIRECTA (FK)
    # ══════════════════════════════════════════════

    def forward_kinematics(self, angles_deg: list[float]) -> FKResult:
        """
        Calcula la posición XYZ de la punta del efector final
        dadas las 4 ángulos articulares.

        Args:
            angles_deg: [θ₁, θ₂, θ₃, θ₄] en grados (0° = centro)

        Returns:
            FKResult con coordenadas XYZ en mm
        """
        if len(angles_deg) != 4:
            raise ValueError("Se requieren exactamente 4 ángulos")

        c = self.config
        theta = [math.radians(a) for a in angles_deg]

        # Matrices DH para cada articulación
        T01 = self.dh_matrix(theta[0], c.d1, 0,    math.pi / 2)
        T12 = self.dh_matrix(theta[1], 0,    c.a2, 0)
        T23 = self.dh_matrix(theta[2], 0,    c.a3, 0)
        T34 = self.dh_matrix(theta[3], 0,    c.a4, 0)

        # Transformación total
        T04 = T01 @ T12 @ T23 @ T34

        x = T04[0, 3]
        y = T04[1, 3]
        z = T04[2, 3]

        return FKResult(x=x, y=y, z=z, angles_deg=angles_deg)

    def forward_from_servos(self, servo_positions: list[int]) -> FKResult:
        """
        FK desde posiciones de servo directamente.

        Args:
            servo_positions: [servo2, servo3, servo4, servo5] (IDs 2-5)
        """
        angles = [self.servo_to_angle(p) for p in servo_positions]
        return self.forward_kinematics(angles)

    # ══════════════════════════════════════════════
    #  CINEMÁTICA INVERSA (IK) — Solución Geométrica
    # ══════════════════════════════════════════════

    def inverse_kinematics(
        self,
        x: float,
        y: float,
        z: float,
        pitch_deg: float = -90.0,
    ) -> IKResult:
        """
        Calcula los ángulos articulares para alcanzar la posición (x, y, z).

        Usa solución geométrica (ley de cosenos) en el plano vertical,
        con θ₁ calculado por atan2 en el plano horizontal.

        Args:
            x, y, z:    Coordenadas objetivo en mm (origen en base del brazo)
            pitch_deg:  Ángulo de pitch de la pinza (-90° = apuntando abajo)

        Returns:
            IKResult con ángulos y posiciones servo
        """
        c = self.config
        pitch_rad = math.radians(pitch_deg)

        # ── θ₁: Rotación de la base ──
        theta1 = math.atan2(y, x)

        # ── Posición de la muñeca (restando el efector final) ──
        # La muñeca está a distancia a4 del punto objetivo, en la dirección del pitch
        r_total = math.sqrt(x**2 + y**2)

        wx = r_total - c.a4 * math.cos(pitch_rad)
        wz = (z - c.d1) - c.a4 * math.sin(pitch_rad)

        # ── Distancia de la muñeca al hombro ──
        D = math.sqrt(wx**2 + wz**2)

        # ── Verificar alcanzabilidad ──
        max_reach = c.a2 + c.a3
        min_reach = abs(c.a2 - c.a3)

        if D > max_reach or D < min_reach:
            return IKResult(
                success=False,
                message=(
                    f"Punto ({x:.1f}, {y:.1f}, {z:.1f}) fuera del workspace. "
                    f"Distancia muñeca={D:.1f}mm, rango=[{min_reach:.1f}, {max_reach:.1f}]mm"
                ),
            )

        # ── θ₃: Codo (ley de cosenos) ──
        cos_theta3 = (D**2 - c.a2**2 - c.a3**2) / (2 * c.a2 * c.a3)
        cos_theta3 = max(-1.0, min(1.0, cos_theta3))  # Clamp numérico

        # Elegimos "codo arriba" (theta3 negativo) para evitar colisiones con la mesa
        theta3 = -math.acos(cos_theta3)

        # ── θ₂: Hombro ──
        alpha = math.atan2(wz, wx)
        beta = math.atan2(
            c.a3 * math.sin(theta3),
            c.a2 + c.a3 * math.cos(theta3),
        )
        theta2 = alpha + beta

        # ── θ₄: Muñeca (mantener pitch deseado) ──
        theta4 = pitch_rad - theta2 - theta3

        # ── Convertir a grados ──
        angles_deg = [
            math.degrees(theta1),
            math.degrees(theta2),
            math.degrees(theta3),
            math.degrees(theta4),
        ]

        # ── Verificar límites articulares ──
        for i, (angle, (lo, hi)) in enumerate(
            zip(angles_deg, c.joint_limits)
        ):
            if angle < lo or angle > hi:
                return IKResult(
                    success=False,
                    message=(
                        f"Ángulo de articulación {i + 1} fuera de límites: "
                        f"{angle:.1f}° ∉ [{lo:.1f}°, {hi:.1f}°]"
                    ),
                )

        # ── Convertir a posiciones servo ──
        servo_positions = [self.angle_to_servo(a) for a in angles_deg]

        logger.info(
            f"IK ({x:.1f}, {y:.1f}, {z:.1f}) → "
            f"ángulos={[f'{a:.1f}°' for a in angles_deg]} → "
            f"servos={servo_positions}"
        )

        return IKResult(
            success=True,
            angles_deg=angles_deg,
            servo_positions=servo_positions,
            message="OK",
        )

    # ══════════════════════════════════════════════
    #  UTILIDADES
    # ══════════════════════════════════════════════

    def get_workspace_info(self) -> dict:
        """Retorna información sobre el workspace alcanzable."""
        c = self.config
        max_reach = c.a2 + c.a3 + c.a4
        min_reach = abs(c.a2 - c.a3)

        return {
            "link_lengths_mm": {
                "d1_base_height": c.d1,
                "a2_upper_arm": c.a2,
                "a3_forearm": c.a3,
                "a4_wrist_to_gripper": c.a4,
            },
            "max_horizontal_reach_mm": max_reach,
            "min_horizontal_reach_mm": min_reach,
            "max_height_mm": c.d1 + c.a2 + c.a3 + c.a4,
        }
