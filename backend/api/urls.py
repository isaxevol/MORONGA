"""URL routing para la API de control del xArm."""

from django.urls import path
from . import views

urlpatterns = [
    # ── Servo (control individual/múltiple) ──
    path("servo/move/", views.servo_move, name="servo-move"),
    path("servo/move-all/", views.servo_move_all, name="servo-move-all"),
    path("servo/position/<int:servo_id>/", views.servo_position, name="servo-position"),
    path("servo/positions/", views.servo_positions_all, name="servo-positions-all"),

    # ── Secuencias / Macros ──
    path("sequences/", views.sequence_list, name="sequence-list"),
    path("sequence/run/", views.sequence_run, name="sequence-run"),
    path("sequence/stop/", views.sequence_stop, name="sequence-stop"),

    # ── Cinemática ──
    path("kinematics/move/", views.kinematics_move, name="kinematics-move"),
    path("kinematics/forward/", views.kinematics_forward, name="kinematics-forward"),
    path("kinematics/workspace/", views.kinematics_workspace, name="kinematics-workspace"),

    # ── Status y conexión ──
    path("status/", views.arm_status, name="arm-status"),
    path("connect/", views.arm_connect, name="arm-connect"),
    path("disconnect/", views.arm_disconnect, name="arm-disconnect"),
    path("stop/", views.arm_stop, name="arm-stop"),
]
