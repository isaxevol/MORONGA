% ==========================================================
% Animacion de secuencia real grabada - xArm 1S (26 pasos)
% Cinematica Directa DH + Jacobiana + Cuaternion Dual (nativo, sin toolbox)
% ==========================================================
clear; clc; close all;

% 1. Parametros fisicos del brazo (mm) -- AJUSTAR con medidas reales
L1 = 105; L2 = 88; L3 = 98; L4 = 165;

% 2. Secuencia real grabada: [Index, Time_ms, ID1, ID2, ID3, ID4, ID5, ID6]
%    ID1=Pinza  ID2=Muneca_Roll  ID3=Muneca_Pitch  ID4=Codo  ID5=Hombro  ID6=Base
seq = [
     1 2000 500   500 915 500 500 500;
     2 2000   0   500 915 500 500 485;
     3 2000   0   500 915 500 500 735;
     4 2000 485   500 915 500 500 735;
     5 2000 485   500 915 500 500 475;
     6 2000 485   500 915 500 500 855;
     7 2000 485   500 900 405 465 855;
     8 2000 485   500 900 405 645 855;
     9 2000 485   500 875 345 645 855;
    10 2000 215   500 875 345 645 855;
    11 2000 215   500 865 330 470 855;
    12 2000 215   500 865 505 470 855;
    13 2000 215   500 865 505 470 500;
    14 2000 215   500 865 505 470 500;
    15 2000 215   500 865 350 470 500;
    16 2000 215   500 865 350 635 500;
    17 2000 675   500 865 350 635 500;
    18 2000 675   500 865 350 480 500;
    19 2000 675   500 865 495 480 500;
    20 2000 675   500 865 495 480 865;
    21 2000 675   500 865 305 480 865;
    22 2000 675   500 865 305 600 865;
    23 2000 165   500 865 305 600 865;
    24 2000 165   500 865 305 470 865;
    25 2000 165   500 865 495 470 865;
    26 2000 165   500 865 495 470 500;
];

n_pasos = size(seq,1);
gripper_pos = seq(:,3);          % ID1
roll_pos    = seq(:,4);          % ID2 (solo orientacion)
pitch_pos   = seq(:,5);          % ID3 -> theta4 (Muneca)
codo_pos    = seq(:,6);          % ID4 -> theta3
hombro_pos  = seq(:,7);          % ID5 -> theta2
base_pos    = seq(:,8);          % ID6 -> theta1

% 3. Conversion posicion servo (0-1000, centro=500) a angulo (deg)
%    angulo = (posicion - 500) * 0.24   [rango fisico 0-1000 -> 0-240 deg]
pos2ang = @(p) (p - 500) * 0.24;

Q = [pos2ang(base_pos), pos2ang(hombro_pos), pos2ang(codo_pos), pos2ang(pitch_pos)]; % [n_pasos x 4]

% 4. Interpolacion entre pasos para animacion suave
pasos_interp = 15;                 % submuestras entre cada par de posiciones
Q_anim = [];
for i = 1:n_pasos-1
    for k = 1:pasos_interp
        t = k/pasos_interp;
        Q_anim = [Q_anim; Q(i,:) + t*(Q(i+1,:) - Q(i,:))]; %#ok<AGROW>
    end
end
Q_anim = [Q(1,:); Q_anim];

% 5. Funcion DH nativa
calcDH = @(th, d, a, alp) [
    cosd(th) -sind(th)*cosd(alp)  sind(th)*sind(alp) a*cosd(th);
    sind(th)  cosd(th)*cosd(alp) -cosd(th)*sind(alp) a*sind(th);
    0         sind(alp)           cosd(alp)          d;
    0         0                   0                  1
];

% 6. Figura y animacion
fig = figure('Name','Secuencia Real xArm 1S (26 pasos)','Position',[100 100 900 700]);
hold on; grid on; view(35,25); axis([-300 300 -300 300 0 500]);
xlabel('X (mm)'); ylabel('Y (mm)'); zlabel('Z (mm)');
title('Reproduccion de secuencia grabada - MORONGA');
brazo_plot = plot3(0,0,0,'-o','LineWidth',4,'MarkerSize',8,'Color','#0072BD');
traj_plot  = plot3(0,0,0,'r--','LineWidth',1.3);
Xh=[]; Yh=[]; Zh=[];

for k = 1:size(Q_anim,1)
    q = Q_anim(k,:);
    A1 = calcDH(q(1), L1, 0, 90); A2 = calcDH(q(2), 0, L2, 0);
    A3 = calcDH(q(3), 0, L3, 0);  A4 = calcDH(q(4), 0, L4, 0);
    T01=A1; T02=T01*A2; T03=T02*A3; T04=T03*A4;

    P0=[0;0;0]; P1=T01(1:3,4); P2=T02(1:3,4); P3=T03(1:3,4); P4=T04(1:3,4);
    X=[P0(1) P1(1) P2(1) P3(1) P4(1)];
    Y=[P0(2) P1(2) P2(2) P3(2) P4(2)];
    Z=[P0(3) P1(3) P2(3) P3(3) P4(3)];

    set(brazo_plot,'XData',X,'YData',Y,'ZData',Z);
    Xh=[Xh P4(1)]; Yh=[Yh P4(2)]; Zh=[Zh P4(3)]; %#ok<AGROW>
    set(traj_plot,'XData',Xh,'YData',Yh,'ZData',Zh);
    drawnow;
    pause(0.01);
end

% 7. Estado de pinza por paso (abierta/cerrada) -- umbral simple
fprintf('\n--- ESTADO DE PINZA POR PASO ---\n');
for i = 1:n_pasos
    if gripper_pos(i) < 300
        estado = 'CERRADA (agarrando)';
    else
        estado = 'ABIERTA';
    end
    fprintf('Paso %2d: ID1=%3d -> %s\n', i, gripper_pos(i), estado);
end

% 8. Jacobiana y cuaternion dual en el ULTIMO paso de la secuencia
q_final = Q(end,:);
A1 = calcDH(q_final(1), L1, 0, 90); A2 = calcDH(q_final(2), 0, L2, 0);
A3 = calcDH(q_final(3), 0, L3, 0);  A4 = calcDH(q_final(4), 0, L4, 0);
T01=A1; T02=T01*A2; T03=T02*A3; T04=T03*A4;
P0=[0;0;0]; P1=T01(1:3,4); P2=T02(1:3,4); P3=T03(1:3,4); P4=T04(1:3,4);

z0=[0;0;1]; z1=T01(1:3,3); z2=T02(1:3,3); z3=T03(1:3,3);
Jv = [cross(z0,P4-P0), cross(z1,P4-P1), cross(z2,P4-P2), cross(z3,P4-P3)];

fprintf('\n--- RESULTADOS DEL ULTIMO PASO (Paso %d) ---\n', n_pasos);
disp('Matriz Homogenea T04:'); disp(T04);
disp('Jacobiana de Velocidad Jv:'); disp(Jv);
fprintf('Rango de la Jacobiana: %d\n', rank(Jv));

R = T04(1:3,1:3); tr = trace(R); S = sqrt(tr+1.0)*2;
qr = [0.25*S, (R(3,2)-R(2,3))/S, (R(1,3)-R(3,1))/S, (R(2,1)-R(1,2))/S];
qt = [0, P4(1), P4(2), P4(3)];
quat_mult = @(q1,q2) [
    q1(1)*q2(1)-q1(2)*q2(2)-q1(3)*q2(3)-q1(4)*q2(4);
    q1(1)*q2(2)+q1(2)*q2(1)+q1(3)*q2(4)-q1(4)*q2(3);
    q1(1)*q2(3)-q1(2)*q2(4)+q1(3)*q2(1)+q1(4)*q2(2);
    q1(1)*q2(4)+q1(2)*q2(3)-q1(3)*q2(2)+q1(4)*q2(1)
]';
qd = 0.5 * quat_mult(qt, qr);
fprintf('Cuaternion Real qr: [%.4f, %.4f, %.4f, %.4f]\n', qr);
fprintf('Cuaternion Dual  qd: [%.4f, %.4f, %.4f, %.4f]\n', qd);
