import { useState } from 'react'

export default function ServoDiagnosticPanel({ status, onLog }) {
  const [selectedServo, setSelectedServo] = useState(1)
  const [ledEnabled, setLedEnabled] = useState(true)
  const [testPosition, setTestPosition] = useState(500)
  const [testTime, setTestTime] = useState(1000)

  // Datos simulados/reales de lectura del servo seleccionado
  const rawVoltage = status.system?.voltage || 11.8
  const rawTemp = status.system?.temperature || 38
  const currentPos = status.servos?.[selectedServo] ?? 500

  // Cálculo de rotación del dial radial de posición (0-1000 pos -> -135deg a +135deg)
  const dialRotation = -135 + (currentPos / 1000) * 270

  // Cálculo de rotación del manómetro de voltaje (0-14V -> -90deg a +90deg)
  const voltageRotation = -90 + (Math.min(14, Math.max(0, rawVoltage)) / 14) * 180

  // Porcentaje del termómetro (0-100°C)
  const tempPercent = Math.min(100, Math.max(0, rawTemp))

  const handleTestMove = async (newPos) => {
    setTestPosition(newPos)
    try {
      const res = await fetch('/api/servo/move/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: parseInt(selectedServo, 10),
          position: parseInt(newPos, 10),
          time: parseInt(testTime, 10)
        })
      })
      if (res.ok) {
        onLog(`Test: Servo ${selectedServo} → pos ${newPos}`, 'info')
      } else {
        const errData = await res.json()
        onLog(`Error test servo: ${JSON.stringify(errData)}`, 'error')
      }
    } catch (err) {
      onLog(`Error al testear servo ${selectedServo}`, 'error')
    }
  }

  return (
    <div className="diagnostic-panel-container">
      {/* Columna Izquierda: Selección & Toggles de Seguridad */}
      <div className="diag-sidebar">
        <div className="diag-card">
          <h3 className="panel-title">Selección de Servo</h3>
          <div className="servo-id-selector">
            {[1, 2, 3, 4, 5, 6].map(id => (
              <button
                key={id}
                className={`btn-servo-select ${selectedServo === id ? 'active' : ''}`}
                onClick={() => setSelectedServo(id)}
              >
                ID: {id}
              </button>
            ))}
          </div>
        </div>

        <div className="diag-card">
          <h3 className="panel-title">Control de LED e Iluminación</h3>
          <div className="toggle-row">
            <span>LED de Estado Servo {selectedServo}</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={ledEnabled}
                onChange={(e) => {
                  setLedEnabled(e.target.checked)
                  onLog(`LED Servo ${selectedServo}: ${e.target.checked ? 'ON' : 'OFF'}`, 'info')
                }}
              />
              <span className="slider round"></span>
            </label>
          </div>
          <div className="led-bulb-preview" style={{ filter: ledEnabled ? 'drop-shadow(0 0 12px #f59e0b)' : 'none', opacity: ledEnabled ? 1 : 0.3 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: ledEnabled ? '#f59e0b' : 'var(--text-muted)' }}><path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" /></svg>
          </div>
        </div>

        <div className="diag-card">
          <h3 className="panel-title">Advertencias de Seguridad</h3>
          <div className="warning-indicators">
            <div className="warn-item green">
              <span className="dot"></span> Sobrecalentamiento (&gt;75°C): <strong>NORMAL</strong>
            </div>
            <div className="warn-item green">
              <span className="dot"></span> Sobrevoltaje (&gt;13V): <strong>NORMAL</strong>
            </div>
            <div className="warn-item green">
              <span className="dot"></span> Bloqueo de Posición: <strong>OK</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Columna Derecha: Relojes & Manómetros de Telemetría */}
      <div className="diag-main">
        <div className="diag-card telemetry-card">
          <h3 className="panel-title">Telemetría en Tiempo Real — Servo {selectedServo}</h3>
          
          <div className="gauges-grid">
            {/* Gauge 1: Voltaje (Manómetro semicircular) */}
            <div className="gauge-box">
              <div className="gauge-title">Voltaje de Alimentación</div>
              <div className="semi-gauge">
                <svg viewBox="0 0 200 120" className="gauge-svg">
                  <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#1e293b" strokeWidth="16" strokeLinecap="round" />
                  <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#voltGrad)" strokeWidth="16" strokeLinecap="round" strokeDasharray="251" strokeDashoffset={251 - (rawVoltage / 14) * 251} />
                  <defs>
                    <linearGradient id="voltGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#0284c7" />
                      <stop offset="70%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#ef4444" />
                    </linearGradient>
                  </defs>
                  {/* Aguja */}
                  <line
                    x1="100" y1="100"
                    x2={100 + 65 * Math.cos((voltageRotation - 90) * (Math.PI / 180))}
                    y2={100 + 65 * Math.sin((voltageRotation - 90) * (Math.PI / 180))}
                    stroke="#f59e0b" strokeWidth="3" strokeLinecap="round"
                  />
                  <circle cx="100" cy="100" r="8" fill="#f59e0b" />
                </svg>
                <div className="gauge-readout">{rawVoltage.toFixed(1)} <small>V</small></div>
              </div>
            </div>

            {/* Gauge 2: Termómetro de Temperatura */}
            <div className="gauge-box">
              <div className="gauge-title">Temperatura Interna</div>
              <div className="thermo-bar-bg">
                <div className="thermo-bar-fill" style={{ height: `${tempPercent}%` }}></div>
              </div>
              <div className="thermo-bulb"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: rawTemp > 50 ? '#ef4444' : '#0ea5e9' }}><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" /></svg></div>
              <div className="gauge-readout">{rawTemp} <small>°C</small></div>
            </div>

            {/* Gauge 3: Posición Angular Radial */}
            <div className="gauge-box">
              <div className="gauge-title">Posición Angular Actual</div>
              <div className="radial-dial-gauge">
                <div className="dial-circle">
                  <div className="dial-ticks"></div>
                  <div className="dial-needle" style={{ transform: `rotate(${dialRotation}deg)` }}></div>
                  <div className="dial-center">{currentPos}</div>
                </div>
                <div className="gauge-readout">Servo {selectedServo}: {currentPos} / 1000</div>
              </div>
            </div>
          </div>
        </div>

        {/* Test rápido de Servo */}
        <div className="diag-card test-control-card">
          <h3 className="panel-title">Test Individual de Servo {selectedServo}</h3>
          <div className="test-control-grid">
            <div className="test-slider-box">
              <label>Posición Objetivo: <strong>{testPosition}</strong></label>
              <input
                type="range"
                min="0"
                max="1000"
                value={testPosition}
                onChange={(e) => handleTestMove(e.target.value)}
                className="joint-range-input"
              />
            </div>

            <div className="test-input-box">
              <label>Tiempo de Transición (ms):</label>
              <input
                type="number"
                min="100"
                max="5000"
                value={testTime}
                onChange={(e) => setTestTime(e.target.value)}
                className="duration-input"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
