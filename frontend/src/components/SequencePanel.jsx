import { useState, useEffect } from 'react'

// ── SVG Icons minimalistas para cada secuencia ──

const IconHome = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 16L16 6L27 16" />
    <path d="M8 14V25H13V20H19V25H24V14" />
  </svg>
)

const IconThinBox = () => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {/* Caja delgada */}
    <rect x="12" y="18" width="12" height="8" rx="1.5" />
    <line x1="12" y1="22" x2="24" y2="22" strokeOpacity="0.4" />
    {/* Brazo/pinza bajando */}
    <path d="M18 6V14" strokeDasharray="2 2" />
    <path d="M15 14L18 18L21 14" />
  </svg>
)

const IconWideBox = () => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {/* Caja ancha */}
    <rect x="7" y="19" width="22" height="8" rx="1.5" />
    <line x1="7" y1="23" x2="29" y2="23" strokeOpacity="0.4" />
    {/* Brazo/pinza bajando */}
    <path d="M18 6V14" strokeDasharray="2 2" />
    <path d="M14 14L18 19L22 14" />
  </svg>
)

const IconCustomBox = () => (
  <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="19" width="18" height="8" rx="1.5" strokeDasharray="3 3" />
    <line x1="12" y1="23" x2="24" y2="23" strokeOpacity="0.6" />
    <path d="M18 5V14" strokeDasharray="2 2" />
    <path d="M13 14L18 19L23 14" />
    <path d="M7 23H9" />
    <path d="M27 23H29" />
  </svg>
)

const IconGreeting = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 8C20 8 22 6 23 7C24 8 22 10 22 10" />
    <path d="M17 9C17 9 19 6 20 7C21 8 20 10 18 12" />
    <path d="M14 11C14 11 16 7 17 8C18 9 16 12 16 12" />
    <path d="M12 13C12 13 13 9 14.5 10C16 11 14 14 14 14" />
    <path d="M12 13C10 15 9 18 10 20C11 22 14 24 18 24C22 24 24 22 24 18L22 10" />
    <path d="M6 8L8 9" strokeOpacity="0.5" />
    <path d="M6 12L8 12" strokeOpacity="0.5" />
    <path d="M7 16L9 15" strokeOpacity="0.5" />
  </svg>
)

const IconLightning = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
  </svg>
)

const IconPliers = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 9.5 L2.5 4 L4 2.5 L9.5 8" />
    <path d="M3.25 3.25 L8.5 8.5" />
    <circle cx="10" cy="10" r="2" />
    <path d="M9 12 C 8 15, 9 19, 12 21 C 13.5 22, 15 20.5, 14 19 C 12 17, 11.5 14, 12 11.5" />
    <path d="M12 9 C 15 8, 19 9, 21 12 C 22 13.5, 20.5 15, 19 14 C 17 12, 14 11.5, 11.5 12" />
  </svg>
)

const IconBox = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="m3.3 7 8.7 5 8.7-5" />
    <path d="M12 22V12" />
  </svg>
)

const IconSettings = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const SEQUENCE_ICONS = {
  home: IconHome,
  thin_box: IconThinBox,
  wide_box: IconWideBox,
  custom_box: IconCustomBox,
  greeting: IconGreeting,
}

// ── Componente principal ──

export default function SequencePanel({ onLog, status }) {
  const [sequences, setSequences] = useState([])
  const [loading, setLoading] = useState(true)
  const [customWidthMm, setCustomWidthMm] = useState(25)

  useEffect(() => {
    fetch('/api/sequences/')
      .then(res => res.json())
      .then(data => {
        setSequences(data.sequences || [])
        setLoading(false)
      })
      .catch(err => {
        onLog('Error cargando secuencias', 'error')
        setLoading(false)
      })
  }, [])

  const runSequence = async (name, params = {}) => {
    try {
      const res = await fetch('/api/sequence/run/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, ...params })
      })
      const data = await res.json()

      if (res.ok) {
        onLog(`Iniciando secuencia: ${name}${params.box_width_mm ? ` (${params.box_width_mm} mm)` : ''}`, 'info')
      } else {
        onLog(`Error al iniciar secuencia: ${data.error}`, 'error')
      }
    } catch (err) {
      onLog('Error de red al ejecutar secuencia', 'error')
    }
  }

  // Estimación visual en frontend de la posición del servo 1
  const calcServo1Positions = (mm) => {
    const minMm = 5, maxMm = 60
    const w = Math.max(minMm, Math.min(maxMm, Number(mm) || 25))
    const fraction = (w - minMm) / (maxMm - minMm)
    const closePos = Math.round(750 - fraction * (750 - 250))
    const openPos = Math.max(180, Math.min(500, closePos - 180))
    return { closePos, openPos, w }
  }

  const { closePos, openPos } = calcServo1Positions(customWidthMm)

  const isRunning = status.sequence.running
  const runningSeq = status.sequence.sequence
  const currentStep = status.sequence.current_step || 0
  const totalSteps = status.sequence.total_steps || 1
  const progressPercent = isRunning ? Math.round((currentStep / totalSteps) * 100) : 0

  // Separar secuencias en categorías
  const boxSequences = sequences.filter(s => s.name === 'pick_thin_box' || s.name === 'pick_wide_box')
  const utilitySequences = sequences.filter(s => s.name !== 'pick_thin_box' && s.name !== 'pick_wide_box' && s.name !== 'pick_custom_box' && s.name !== 'demo')

  const renderIcon = (iconKey) => {
    const IconComponent = SEQUENCE_ICONS[iconKey]
    if (IconComponent) return <IconComponent />
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconSettings /></div>
  }

  const DISPLAY_NAMES = {
    home: 'HOME',
    pick_thin_box: 'Caja Delgada (~15mm)',
    pick_wide_box: 'Caja Ancha (~35mm)',
    pick_custom_box: 'Caja Personalizada (mm)',
    greeting: 'Saludo',
  }

  const DISPLAY_DESCRIPTIONS = {
    pick_thin_box: 'Levantamiento preciso de cajas delgadas con agarre de 15 mm',
    pick_wide_box: 'Levantamiento de cajas anchas con agarre de 35 mm',
  }

  return (
    <>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Macros y Secuencias</h2>
          <div className="panel-subtitle">Ejecuta tareas automatizadas y ajuste adaptativo de garra</div>
        </div>
      </div>

      {/* ── Progress Bar cuando está ejecutando ── */}
      {isRunning && (
        <div className="seq-progress-container">
          <div className="seq-progress-header">
            <div className="seq-progress-info">
              <div className="seq-progress-label">
                {renderIcon(sequences.find(s => s.name === runningSeq)?.icon || 'custom_box')}
                <span>Ejecutando: <strong>{DISPLAY_NAMES[runningSeq] || runningSeq}</strong></span>
              </div>
              <div className="seq-progress-step">
                Paso {currentStep} de {totalSteps}
              </div>
            </div>
            <div className="spinner"></div>
          </div>
          <div className="seq-progress-bar">
            <div
              className="seq-progress-fill"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-muted)' }}>
          Cargando secuencias...
        </div>
      ) : (
        <>
          {/* ── Sección: Ajuste de Garra por Medida (mm) ── */}
          <div className="seq-section">
            <div className="seq-section-header">
              <div className="seq-section-icon"><IconPliers /></div>
              <div>
                <h3 className="seq-section-title">Adaptación de Garra por Medida (mm)</h3>
                <p className="seq-section-desc">Ingresa las dimensiones exactas del objeto para calibrar la apertura del Servo 1 con límites de seguridad</p>
              </div>
            </div>

            <div
              className="panel"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-lg)',
                marginBottom: 'var(--space-lg)'
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-xl)', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                      Ancho del objeto / caja:
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="number"
                        min="5"
                        max="60"
                        value={customWidthMm}
                        onChange={(e) => setCustomWidthMm(Math.max(5, Math.min(60, Number(e.target.value) || 5)))}
                        style={{
                          width: '75px',
                          padding: '4px 8px',
                          background: 'var(--bg-deep)',
                          border: '1px solid var(--primary)',
                          borderRadius: 'var(--radius-sm)',
                          color: 'var(--primary-light)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '1rem',
                          fontWeight: '700',
                          textAlign: 'center',
                          outline: 'none'
                        }}
                      />
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-secondary)' }}>mm</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="5"
                    max="60"
                    step="1"
                    value={customWidthMm}
                    onChange={(e) => setCustomWidthMm(Number(e.target.value))}
                    style={{ width: '100%', cursor: isRunning ? 'not-allowed' : 'pointer' }}
                    disabled={isRunning}
                  />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <span>Min: 5 mm (Pequeña)</span>
                    <span>Max: 60 mm (Gran apertura)</span>
                  </div>
                </div>

                {/* Info de calibración estimada y botón */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', background: 'var(--bg-deep)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Posición de Agarre Servo 1:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--primary-light)' }}>{closePos} PWM</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Posición de Apertura previa:</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--success)' }}>{openPos} PWM</span>
                  </div>

                  <button
                    className="btn btn-primary"
                    disabled={isRunning}
                    onClick={() => runSequence('pick_custom_box', { box_width_mm: Number(customWidthMm) })}
                    style={{
                      width: '100%',
                      justifyContent: 'center',
                      padding: 'var(--space-md)',
                      fontSize: '0.9rem',
                      fontWeight: '700'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <IconBox />
                      Levantar Caja Personalizada ({customWidthMm} mm)
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Sección: Tipo de Caja Predefinida ── */}
          {boxSequences.length > 0 && (
            <div className="seq-section">
              <div className="seq-section-header">
                <div className="seq-section-icon"><IconBox /></div>
                <div>
                  <h3 className="seq-section-title">Cajas Predefinidas</h3>
                  <p className="seq-section-desc">Acceso rápido a perfiles calibrados para cajas estándar</p>
                </div>
              </div>

              <div className="box-selector-grid">
                {boxSequences.map(seq => {
                  const isThisRunning = runningSeq === seq.name
                  return (
                    <div
                      key={seq.name}
                      className={`box-selector-card ${isThisRunning ? 'running' : ''} ${seq.name === 'pick_thin_box' ? 'thin' : 'wide'}`}
                      onClick={() => !isRunning && runSequence(seq.name)}
                      style={{
                        opacity: isRunning && !isThisRunning ? 0.4 : 1,
                        pointerEvents: isRunning ? 'none' : 'auto',
                      }}
                    >
                      <div className="box-selector-icon">
                        {renderIcon(seq.icon)}
                      </div>
                      <div className="box-selector-content">
                        <div className="box-selector-name">
                          {DISPLAY_NAMES[seq.name] || seq.name}
                        </div>
                        <div className="box-selector-desc">
                          {DISPLAY_DESCRIPTIONS[seq.name] || seq.description}
                        </div>
                        <div className="box-selector-steps">
                          {seq.steps_count} pasos · {seq.name === 'pick_thin_box' ? 'Pinza 675 PWM' : 'Pinza 495 PWM'}
                        </div>
                      </div>
                      {isThisRunning && (
                        <div className="box-selector-running-badge">
                          EN EJECUCIÓN
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ── Sección: Acciones ── */}
          {utilitySequences.length > 0 && (
            <div className="seq-section">
              <div className="seq-section-header">
                <div className="seq-section-icon"><IconLightning /></div>
                <div>
                  <h3 className="seq-section-title">Acciones Rápidas</h3>
                  <p className="seq-section-desc">Posiciones predefinidas y demostraciones</p>
                </div>
              </div>

              <div className="sequence-grid">
                {utilitySequences.map(seq => (
                  <div
                    key={seq.name}
                    className={`sequence-card ${runningSeq === seq.name ? 'running' : ''}`}
                    onClick={() => !isRunning && runSequence(seq.name)}
                    style={{
                      opacity: isRunning && runningSeq !== seq.name ? 0.4 : 1,
                      pointerEvents: isRunning ? 'none' : 'auto'
                    }}
                  >
                    <div className="sequence-icon">{renderIcon(seq.icon)}</div>
                    <div className="sequence-name">{DISPLAY_NAMES[seq.name] || seq.name.toUpperCase()}</div>
                    <div className="sequence-desc">{seq.description}</div>
                    <div className="sequence-steps-badge">{seq.steps_count} pasos</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
