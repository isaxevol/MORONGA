"""
Secuencias y Macros para el brazo xArm 1S.

Define secuencias de movimientos predefinidas (pick & place, apilar, etc.)
y un executor que las recorre paso a paso con los tiempos correctos.
"""

import time
import threading
import logging
from dataclasses import dataclass, field
from typing import Optional

from .arm_driver import XArmDriver

logger = logging.getLogger(__name__)


# ══════════════════════════════════════════════
#  Definición de pasos y secuencias
# ══════════════════════════════════════════════

@dataclass
class SequenceStep:
    """Un paso individual dentro de una secuencia."""
    servos: list[dict]     # [{id: 1, position: 500}, ...]
    time_ms: int = 1000    # Duración del movimiento
    delay_ms: int = 500    # Pausa después del movimiento
    label: str = ""        # Descripción del paso


@dataclass
class Sequence:
    """Una secuencia completa de movimientos."""
    name: str
    description: str
    steps: list[SequenceStep] = field(default_factory=list)
    icon: str = ""


# ══════════════════════════════════════════════
#  Secuencias predefinidas
# ══════════════════════════════════════════════

# Posición de reposo — todos los servos centrados
HOME = Sequence(
    name="home",
    description="Posición de reposo (todos los servos al centro)",
    icon="home",
    steps=[
        SequenceStep(
            servos=[
                {"id": 1, "position": 500},  # Pinza abierta
                {"id": 2, "position": 500},  # Base centro
                {"id": 3, "position": 500},  # Hombro centro
                {"id": 4, "position": 500},  # Codo centro
                {"id": 5, "position": 500},  # Muñeca centro
                {"id": 6, "position": 500},  # Roll centro
            ],
            time_ms=1500,
            delay_ms=500,
            label="Mover a posición HOME",
        ),
    ],
)

# ──────────────────────────────────────────────
#  Caja Delgada — Movimientos individuales
#  Datos de tabla Index 14–26 para evitar colisiones
# ──────────────────────────────────────────────
PICK_THIN_BOX = Sequence(
    name="pick_thin_box",
    description="Levantar caja delgada — movimientos individuales paso a paso",
    icon="thin_box",
    steps=[
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 505},
                {"id": 5, "position": 470},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 14",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 350},
                {"id": 5, "position": 470},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 15",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 350},
                {"id": 5, "position": 635},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 16",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 675},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 350},
                {"id": 5, "position": 635},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 17",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 675},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 350},
                {"id": 5, "position": 480},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 18",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 675},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 495},
                {"id": 5, "position": 480},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 19",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 675},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 495},
                {"id": 5, "position": 480},
                {"id": 6, "position": 865},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 20",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 675},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 305},
                {"id": 5, "position": 480},
                {"id": 6, "position": 865},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 21",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 675},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 305},
                {"id": 5, "position": 600},
                {"id": 6, "position": 865},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 22",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 165},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 305},
                {"id": 5, "position": 600},
                {"id": 6, "position": 865},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 23",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 165},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 305},
                {"id": 5, "position": 470},
                {"id": 6, "position": 865},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 24",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 165},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 495},
                {"id": 5, "position": 470},
                {"id": 6, "position": 865},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 25",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 165},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 495},
                {"id": 5, "position": 470},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 26",
        ),
        # ── Paso 27: HOME final ──
        SequenceStep(
            servos=[
                {"id": 1, "position": 500},
                {"id": 2, "position": 500},
                {"id": 3, "position": 500},
                {"id": 4, "position": 500},
                {"id": 5, "position": 500},
                {"id": 6, "position": 500},
            ],
            time_ms=1800,
            delay_ms=500,
            label="Volver a posición HOME",
        ),
    ],
)

# ──────────────────────────────────────────────
#  Caja Ancha — Movimientos individuales
#  Datos de tabla Index 1–13 para evitar colisiones
# ──────────────────────────────────────────────
PICK_WIDE_BOX = Sequence(
    name="pick_wide_box",
    description="Levantar caja ancha — movimientos individuales paso a paso",
    icon="wide_box",
    steps=[
        SequenceStep(
            servos=[
                {"id": 1, "position": 500},
                {"id": 2, "position": 500},
                {"id": 3, "position": 915},
                {"id": 4, "position": 500},
                {"id": 5, "position": 500},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 1: Posición inicial",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 0},
                {"id": 2, "position": 500},
                {"id": 3, "position": 915},
                {"id": 4, "position": 500},
                {"id": 5, "position": 485},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 2: Abrir pinza y preparar muñeca",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 0},
                {"id": 2, "position": 500},
                {"id": 3, "position": 915},
                {"id": 4, "position": 500},
                {"id": 5, "position": 735},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 3: Bajar muñeca a la caja",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 485},
                {"id": 2, "position": 500},
                {"id": 3, "position": 915},
                {"id": 4, "position": 500},
                {"id": 5, "position": 735},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 4: Cerrar pinza (agarrar)",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 485},
                {"id": 2, "position": 500},
                {"id": 3, "position": 915},
                {"id": 4, "position": 500},
                {"id": 5, "position": 475},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 5: Levantar muñeca",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 485},
                {"id": 2, "position": 500},
                {"id": 3, "position": 915},
                {"id": 4, "position": 500},
                {"id": 5, "position": 475},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 6: Girar base/roll",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 485},
                {"id": 2, "position": 500},
                {"id": 3, "position": 900},
                {"id": 4, "position": 405},
                {"id": 5, "position": 465},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 7: Mover hombro y codo",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 485},
                {"id": 2, "position": 500},
                {"id": 3, "position": 900},
                {"id": 4, "position": 405},
                {"id": 5, "position": 645},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 8: Bajar muñeca a mesa",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 485},
                {"id": 2, "position": 500},
                {"id": 3, "position": 875},
                {"id": 4, "position": 345},
                {"id": 5, "position": 645},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 9: Ajustar codo y hombro",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 875},
                {"id": 4, "position": 345},
                {"id": 5, "position": 645},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 10: Abrir pinza (soltar)",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 330},
                {"id": 5, "position": 470},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 11: Retraer brazo",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 505},
                {"id": 5, "position": 470},
                {"id": 6, "position": 855},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 12: Levantar codo",
        ),
        SequenceStep(
            servos=[
                {"id": 1, "position": 215},
                {"id": 2, "position": 500},
                {"id": 3, "position": 865},
                {"id": 4, "position": 505},
                {"id": 5, "position": 470},
                {"id": 6, "position": 500},
            ],
            time_ms=2000,
            delay_ms=500,
            label="Index 13: Desgirar a posición final",
        ),
        # ── Paso 14: HOME final ──
        SequenceStep(
            servos=[
                {"id": 1, "position": 500},
                {"id": 2, "position": 500},
                {"id": 3, "position": 500},
                {"id": 4, "position": 500},
                {"id": 5, "position": 500},
                {"id": 6, "position": 500},
            ],
            time_ms=1800,
            delay_ms=500,
            label="Volver a posición HOME",
        ),
    ],
)

# ──────────────────────────────────────────────
#  Saludo — Demostración de movimiento de ejes
#  (Placeholder hasta que el usuario proporcione
#   los valores exactos)
# ──────────────────────────────────────────────
GREETING = Sequence(
    name="greeting",
    description="Saludo — demostración de todos los ejes",
    icon="greeting",
    steps=[
        # Posición inicial
        SequenceStep(
            servos=[{"id": i, "position": 500} for i in range(1, 7)],
            time_ms=1500,
            delay_ms=300,
            label="Posición inicial",
        ),
        # Levantar brazo bien alto (Seguro, lejos de la mesa)
        SequenceStep(
            servos=[
                {"id": 1, "position": 200},   # Pinza abierta
                {"id": 2, "position": 500},   # Base centro
                {"id": 3, "position": 650},   # Hombro levantado erguido
                {"id": 4, "position": 550},   # Codo recogido alto
                {"id": 5, "position": 450},   # Muñeca orientada al frente
            ],
            time_ms=1800,
            delay_ms=500,
            label="Elevando brazo a posición alta de saludo",
        ),
        # Wave 1 — Giro suave izquierda con pinza cerrando lento
        SequenceStep(
            servos=[
                {"id": 1, "position": 650},   # Pinza entrecerrada
                {"id": 2, "position": 430}    # Giro suave izquierda
            ],
            time_ms=1400,
            delay_ms=300,
            label="Saludo suave izquierda",
        ),
        # Wave 2 — Giro suave derecha con pinza abriendo lento
        SequenceStep(
            servos=[
                {"id": 1, "position": 250},   # Pinza abierta
                {"id": 2, "position": 570}    # Giro suave derecha
            ],
            time_ms=1400,
            delay_ms=300,
            label="Saludo suave derecha",
        ),
        # Wave 3 — Giro suave izquierda con pinza cerrando lento
        SequenceStep(
            servos=[
                {"id": 1, "position": 650},   # Pinza entrecerrada
                {"id": 2, "position": 430}    # Giro suave izquierda
            ],
            time_ms=1400,
            delay_ms=300,
            label="Saludo suave izquierda",
        ),
        # Wave 4 — Giro suave derecha con pinza abriendo lento
        SequenceStep(
            servos=[
                {"id": 1, "position": 250},   # Pinza abierta
                {"id": 2, "position": 570}    # Giro suave derecha
            ],
            time_ms=1400,
            delay_ms=300,
            label="Saludo suave derecha",
        ),
        # Centro suave
        SequenceStep(
            servos=[
                {"id": 1, "position": 500},   # Pinza neutra
                {"id": 2, "position": 500}    # Base centro
            ],
            time_ms=1200,
            delay_ms=400,
            label="Retorno al centro",
        ),
        # Demostración de muñeca roll (suave)
        SequenceStep(
            servos=[{"id": 6, "position": 350}],
            time_ms=1200,
            delay_ms=300,
            label="Demo: roll izquierda suave",
        ),
        SequenceStep(
            servos=[{"id": 6, "position": 650}],
            time_ms=1200,
            delay_ms=300,
            label="Demo: roll derecha suave",
        ),
        SequenceStep(
            servos=[{"id": 6, "position": 500}],
            time_ms=1000,
            delay_ms=300,
            label="Demo: roll centro",
        ),
        # Volver a HOME
        SequenceStep(
            servos=[{"id": i, "position": 500} for i in range(1, 7)],
            time_ms=1800,
            delay_ms=500,
            label="Volver a HOME",
        ),
    ],
)

# Secuencia de demostración rápida
DEMO = Sequence(
    name="demo",
    description="Demostración rápida de movimientos",
    icon="demo",
    steps=[
        SequenceStep(
            servos=[{"id": i, "position": 500} for i in range(1, 7)],
            time_ms=1500,
            delay_ms=500,
            label="Posición inicial",
        ),
        SequenceStep(
            servos=[{"id": 2, "position": 300}],
            time_ms=1000,
            delay_ms=300,
            label="Base izquierda",
        ),
        SequenceStep(
            servos=[{"id": 2, "position": 700}],
            time_ms=1000,
            delay_ms=300,
            label="Base derecha",
        ),
        SequenceStep(
            servos=[{"id": 2, "position": 500}],
            time_ms=1000,
            delay_ms=300,
            label="Base centro",
        ),
        SequenceStep(
            servos=[{"id": 3, "position": 700}, {"id": 4, "position": 300}],
            time_ms=1200,
            delay_ms=300,
            label="Brazo extiende",
        ),
        SequenceStep(
            servos=[{"id": 3, "position": 300}, {"id": 4, "position": 700}],
            time_ms=1200,
            delay_ms=300,
            label="Brazo recoge",
        ),
        SequenceStep(
            servos=[{"id": 1, "position": 300}],
            time_ms=600,
            delay_ms=300,
            label="Pinza abre",
        ),
        SequenceStep(
            servos=[{"id": 1, "position": 600}],
            time_ms=600,
            delay_ms=300,
            label="Pinza cierra",
        ),
        SequenceStep(
            servos=[{"id": i, "position": 500} for i in range(1, 7)],
            time_ms=1500,
            delay_ms=500,
            label="Volver a HOME",
        ),
    ],
)

# ──────────────────────────────────────────────
#  Cajas con dimensiones dinámicas en mm
# ──────────────────────────────────────────────
SERVO1_CLOSED_MAX_POS = 750  # Posición para caja pequeña (~5mm)
SERVO1_OPEN_MAX_POS = 250    # Posición para caja grande (~60mm)
MIN_BOX_MM = 5.0
MAX_BOX_MM = 60.0


def calc_gripper_positions(width_mm: float) -> tuple[int, int]:
    """
    Calcula (pos_close, pos_open) para el Servo 1 según el tamaño del objeto en mm.
    Límites mecánicos:
    - pos_close clamping entre 250 y 750
    - pos_open clamping entre 180 y 500
    """
    w = max(MIN_BOX_MM, min(MAX_BOX_MM, float(width_mm)))
    fraction = (w - MIN_BOX_MM) / (MAX_BOX_MM - MIN_BOX_MM)
    close_pos = int(round(SERVO1_CLOSED_MAX_POS - fraction * (SERVO1_CLOSED_MAX_POS - SERVO1_OPEN_MAX_POS)))
    close_pos = max(250, min(750, close_pos))
    open_pos = max(180, min(500, close_pos - 180))
    return close_pos, open_pos


def create_custom_box_sequence(width_mm: float) -> Sequence:
    """Genera una secuencia adaptada al ancho específico de caja en mm."""
    close_pos, open_pos = calc_gripper_positions(width_mm)
    w_clean = round(width_mm, 1)

    return Sequence(
        name="pick_custom_box",
        description=f"Levantar caja personalizada ({w_clean} mm) — Movimientos individuales",
        icon="custom_box",
        steps=[
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 915},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 500},
                    {"id": 6, "position": 500},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 1: Posición inicial (S1={open_pos})",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 915},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 485},
                    {"id": 6, "position": 500},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 2: Preparar muñeca (S1={open_pos})",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 915},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 735},
                    {"id": 6, "position": 500},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 3: Bajar a la caja (S1={open_pos})",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": close_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 915},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 735},
                    {"id": 6, "position": 500},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 4: Cerrar garra (S1={close_pos}, {w_clean}mm)",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": close_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 915},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 475},
                    {"id": 6, "position": 500},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 5: Levantar muñeca",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": close_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 915},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 475},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 6: Girar base/roll",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": close_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 900},
                    {"id": 4, "position": 405},
                    {"id": 5, "position": 465},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 7: Mover hombro y codo",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": close_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 900},
                    {"id": 4, "position": 405},
                    {"id": 5, "position": 645},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 8: Bajar muñeca a mesa",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": close_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 875},
                    {"id": 4, "position": 345},
                    {"id": 5, "position": 645},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 9: Ajustar codo y hombro",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 875},
                    {"id": 4, "position": 345},
                    {"id": 5, "position": 645},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 10: Abrir pinza (soltar)",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 865},
                    {"id": 4, "position": 330},
                    {"id": 5, "position": 470},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 11: Retraer brazo",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 865},
                    {"id": 4, "position": 505},
                    {"id": 5, "position": 470},
                    {"id": 6, "position": 855},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 12: Levantar codo",
            ),
            SequenceStep(
                servos=[
                    {"id": 1, "position": open_pos},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 865},
                    {"id": 4, "position": 505},
                    {"id": 5, "position": 470},
                    {"id": 6, "position": 500},
                ],
                time_ms=2000,
                delay_ms=500,
                label=f"Index 13: Desgirar a posición final",
            ),
            # ── Paso 14: HOME final ──
            SequenceStep(
                servos=[
                    {"id": 1, "position": 500},
                    {"id": 2, "position": 500},
                    {"id": 3, "position": 500},
                    {"id": 4, "position": 500},
                    {"id": 5, "position": 500},
                    {"id": 6, "position": 500},
                ],
                time_ms=1800,
                delay_ms=500,
                label="Volver a posición HOME",
            ),
        ],
    )


# ── Registro de secuencias ──
SEQUENCE_REGISTRY: dict[str, Sequence] = {
    "home": HOME,
    "pick_thin_box": PICK_THIN_BOX,
    "pick_wide_box": PICK_WIDE_BOX,
    "pick_custom_box": create_custom_box_sequence(25.0),
    "greeting": GREETING,
    "demo": DEMO,
}


# ══════════════════════════════════════════════
#  Executor de secuencias
# ══════════════════════════════════════════════

class SequenceExecutor:
    """Ejecuta secuencias de movimientos en un hilo separado."""

    def __init__(self, driver: XArmDriver):
        self.driver = driver
        self._running = False
        self._thread: Optional[threading.Thread] = None
        self._current_sequence: Optional[str] = None
        self._current_step: int = 0
        self._total_steps: int = 0

    @property
    def is_running(self) -> bool:
        return self._running

    @property
    def status(self) -> dict:
        return {
            "running": self._running,
            "sequence": self._current_sequence,
            "current_step": self._current_step,
            "total_steps": self._total_steps,
        }

    def run_sequence(self, name: str, sequence_obj: Optional[Sequence] = None) -> bool:
        """
        Inicia la ejecución de una secuencia por nombre o con un objeto Sequence dinámico.

        Returns:
            True si la secuencia se inició correctamente
        """
        if self._running:
            logger.warning("Ya hay una secuencia en ejecución")
            return False

        sequence = sequence_obj or SEQUENCE_REGISTRY.get(name)
        if not sequence:
            logger.error(f"Secuencia '{name}' no encontrada")
            return False

        self._running = True
        self._current_sequence = name
        self._current_step = 0
        self._total_steps = len(sequence.steps)

        self._thread = threading.Thread(
            target=self._execute,
            args=(sequence,),
            daemon=True,
        )
        self._thread.start()
        logger.info(f"Secuencia '{name}' iniciada ({self._total_steps} pasos)")
        return True


    def stop(self):
        """Detiene la secuencia en ejecución."""
        if self._running:
            self._running = False
            self.driver.stop_all()
            logger.info("Secuencia detenida por el usuario")

    def _execute(self, sequence: Sequence):
        """Ejecuta los pasos de la secuencia secuencialmente."""
        try:
            for i, step in enumerate(sequence.steps):
                if not self._running:
                    break

                self._current_step = i + 1
                logger.info(
                    f"[{sequence.name}] Paso {i + 1}/{len(sequence.steps)}: "
                    f"{step.label}"
                )

                # Enviar movimiento
                self.driver.move_servos(step.servos, step.time_ms)

                # Esperar que termine el movimiento + delay
                total_wait = (step.time_ms + step.delay_ms) / 1000.0
                elapsed = 0.0
                while elapsed < total_wait and self._running:
                    time.sleep(0.05)
                    elapsed += 0.05

            if self._running:
                logger.info(f"Secuencia '{sequence.name}' completada")
        except Exception as e:
            logger.error(f"Error ejecutando secuencia: {e}")
        finally:
            self._running = False
            self._current_sequence = None
            self._current_step = 0

    @staticmethod
    def list_sequences() -> list[dict]:
        """Lista todas las secuencias disponibles."""
        return [
            {
                "name": seq.name,
                "description": seq.description,
                "icon": seq.icon,
                "steps_count": len(seq.steps),
            }
            for seq in SEQUENCE_REGISTRY.values()
        ]
