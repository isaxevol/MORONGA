import { useState, useRef } from 'react'

const SERVO_META = [
  { id: 1, name: 'Pinza (Gripper)', minLbl: 'Abrir (0)', maxLbl: 'Cerrar (1000)', color: '#ef4444' },
  { id: 2, name: 'Muñeca Roll', minLbl: 'Izquierda', maxLbl: 'Derecha', color: '#f59e0b' },
  { id: 3, name: 'Muñeca Pitch', minLbl: 'Abajo / Adelante', maxLbl: 'Arriba / Atrás', color: '#38bdf8' },
  { id: 4, name: 'Codo (Elbow)', minLbl: 'Extender', maxLbl: 'Flexionar', color: '#818cf8' },
  { id: 5, name: 'Hombro (Shoulder)', minLbl: 'Adelante / Abajo', maxLbl: 'Atrás / Arriba', color: '#a855f7' },
  { id: 6, name: 'Base Rotación', minLbl: 'Derecha', maxLbl: 'Izquierda', color: '#10b981' },
]

export default function InteractiveArmDiagram({ servos, onServoChange, onServoCommit }) {
  const [activeJoint, setActiveJoint] = useState(null)
  const debounceTimers = useRef({})

  const handleSliderChange = (id, valStr) => {
    const val = parseInt(valStr, 10)
    onServoChange(id, val)

    // Debounce para envío en vivo al arrastrar
    if (debounceTimers.current[id]) clearTimeout(debounceTimers.current[id])
    debounceTimers.current[id] = setTimeout(() => {
      if (onServoCommit) onServoCommit(id, val)
    }, 80)
  }

  const handleStep = (id, delta) => {
    const current = servos[id] ?? 500
    const nextVal = Math.max(0, Math.min(1000, current + delta))
    onServoChange(id, nextVal)
    if (onServoCommit) onServoCommit(id, nextVal)
  }

  return (
    <div className="arm-diagram-card">
      <div className="arm-diagram-header">
        <div>
          <h3 className="panel-title">Control Manual de Articulaciones</h3>
          <div className="panel-subtitle">Mueve los sliders para controlar los servos en tiempo real</div>
        </div>
      </div>

      <div className="diagram-layout-grid">
        {/* Gráfico 2D Ilustración del Brazo Robótico (Lado Izquierdo) */}
        <div className="arm-svg-container">
          <svg className="arm-svg-view" viewBox="0 0 500 450" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="armMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="armAccent" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>

            {/* Base Mesa */}
            <rect x="150" y="390" width="200" height="20" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <line x1="170" y1="400" x2="330" y2="400" stroke="#64748b" strokeWidth="2" strokeDasharray="4 4" />

            {/* Servo 6: Base Rotación */}
            <g className={`svg-joint ${activeJoint === 6 ? 'active' : ''}`}>
              <rect x="210" y="330" width="80" height="60" rx="6" fill="url(#armMetal)" stroke={activeJoint === 6 ? '#10b981' : '#475569'} strokeWidth={activeJoint === 6 ? '3' : '2'} />
              <circle cx="250" cy="360" r="14" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="2" />
              <text x="250" y="364" textAnchor="middle" fill="#10b981" fontSize="12" fontWeight="bold">S6</text>
            </g>

            {/* Link 1 & Servo 5: Hombro */}
            <path d="M 250 330 L 250 270" stroke="url(#armAccent)" strokeWidth="20" strokeLinecap="round" />
            <g className={`svg-joint ${activeJoint === 5 ? 'active' : ''}`}>
              <circle cx="250" cy="270" r="24" fill="url(#armMetal)" stroke={activeJoint === 5 ? '#a855f7' : '#475569'} strokeWidth={activeJoint === 5 ? '3' : '2'} />
              <circle cx="250" cy="270" r="12" fill="#a855f7" fillOpacity="0.2" stroke="#a855f7" strokeWidth="2" />
              <text x="250" y="274" textAnchor="middle" fill="#a855f7" fontSize="11" fontWeight="bold">S5</text>
            </g>

            {/* Link 2 & Servo 4: Codo */}
            <path d="M 250 270 L 360 170" stroke="url(#armMetal)" strokeWidth="18" strokeLinecap="round" stroke="url(#armAccent)" />
            <g className={`svg-joint ${activeJoint === 4 ? 'active' : ''}`}>
              <circle cx="360" cy="170" r="22" fill="url(#armMetal)" stroke={activeJoint === 4 ? '#818cf8' : '#475569'} strokeWidth={activeJoint === 4 ? '3' : '2'} />
              <circle cx="360" cy="170" r="10" fill="#818cf8" fillOpacity="0.2" stroke="#818cf8" strokeWidth="2" />
              <text x="360" y="174" textAnchor="middle" fill="#818cf8" fontSize="11" fontWeight="bold">S4</text>
            </g>

            {/* Link 3 & Servo 3: Muñeca Pitch */}
            <path d="M 360 170 L 320 90" stroke="url(#armMetal)" strokeWidth="14" strokeLinecap="round" />
            <g className={`svg-joint ${activeJoint === 3 ? 'active' : ''}`}>
              <circle cx="320" cy="90" r="18" fill="url(#armMetal)" stroke={activeJoint === 3 ? '#38bdf8' : '#475569'} strokeWidth={activeJoint === 3 ? '3' : '2'} />
              <circle cx="320" cy="90" r="8" fill="#38bdf8" fillOpacity="0.2" stroke="#38bdf8" strokeWidth="2" />
              <text x="320" y="93" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">S3</text>
            </g>

            {/* Link 4 & Servo 2: Muñeca Roll */}
            <path d="M 320 90 L 210 70" stroke="url(#armAccent)" strokeWidth="10" strokeLinecap="round" />
            <g className={`svg-joint ${activeJoint === 2 ? 'active' : ''}`}>
              <rect x="190" y="55" width="40" height="30" rx="4" fill="url(#armMetal)" stroke={activeJoint === 2 ? '#f59e0b' : '#475569'} strokeWidth={activeJoint === 2 ? '3' : '2'} />
              <text x="210" y="74" textAnchor="middle" fill="#f59e0b" fontSize="10" fontWeight="bold">S2</text>
            </g>

            {/* Link 5 & Servo 1: Pinza Gripper */}
            <path d="M 190 70 L 120 70" stroke="#64748b" strokeWidth="8" strokeLinecap="round" />
            <g className={`svg-joint ${activeJoint === 1 ? 'active' : ''}`}>
              <path d="M 120 70 L 80 40 M 120 70 L 80 100" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
              <circle cx="120" cy="70" r="12" fill="#0f172a" stroke="#ef4444" strokeWidth="2" />
              <text x="120" y="74" textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="bold">S1</text>
            </g>
          </svg>
        </div>

        {/* Tarjetas de Control Claras e Independientes (Lado Derecho) */}
        <div className="joint-controls-list">
          {SERVO_META.map(meta => {
            const val = servos[meta.id] ?? 500
            const isActive = activeJoint === meta.id

            return (
              <div
                key={meta.id}
                className={`joint-card-item ${isActive ? 'active' : ''}`}
                onMouseEnter={() => setActiveJoint(meta.id)}
                onMouseLeave={() => setActiveJoint(null)}
              >
                <div className="joint-card-header">
                  <div className="joint-card-title">
                    <span className="joint-id-tag" style={{ background: meta.color }}>ID: {meta.id}</span>
                    <span className="joint-card-name">{meta.name}</span>
                  </div>
                  <span className="joint-card-val" style={{ color: meta.color }}>{val}</span>
                </div>

                <div className="joint-card-sub">
                  <span>{meta.minLbl}</span>
                  <span>{meta.maxLbl}</span>
                </div>

                <div className="joint-card-controls">
                  <button 
                    className="btn-step-large"
                    onClick={() => handleStep(meta.id, -10)}
                    title="-10"
                  >-</button>

                  <input
                    type="range"
                    min="0"
                    max="1000"
                    value={val}
                    onChange={(e) => handleSliderChange(meta.id, e.target.value)}
                    onMouseUp={(e) => onServoCommit && onServoCommit(meta.id, parseInt(e.target.value, 10))}
                    onTouchEnd={(e) => onServoCommit && onServoCommit(meta.id, val)}
                    className="joint-card-slider"
                    style={{ accentColor: meta.color }}
                  />

                  <button 
                    className="btn-step-large"
                    onClick={() => handleStep(meta.id, 10)}
                    title="+10"
                  >+</button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
