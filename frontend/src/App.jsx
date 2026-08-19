import { useState, useEffect } from 'react'
import StatusBar from './components/StatusBar'
import InteractiveArmDiagram from './components/InteractiveArmDiagram'
import ActionTableEditor from './components/ActionTableEditor'
import SequencePanel from './components/SequencePanel'
import ManualControl from './components/ManualControl'

const IconSun = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" />
    <line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" />
    <line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
)

const IconMoon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
)

function App() {
  const [activeTab, setActiveTab] = useState('manual') // 'manual' | 'macros' | 'table' | 'diagnostic' | 'kinematics'
  const [status, setStatus] = useState({
    driver: { connected: false, port: 'COM7', simulation: true },
    sequence: { running: false }
  })
  const [servos, setServos] = useState({ 1: 500, 2: 500, 3: 500, 4: 500, 5: 500, 6: 500 })
  const [logs, setLogs] = useState([])
  const [theme, setTheme] = useState('dark')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark')
  }

  const addLog = (msg, type = 'info') => {
    setLogs(prev => {
      const newLogs = [{ time: new Date().toLocaleTimeString(), msg, type }, ...prev]
      return newLogs.slice(0, 50)
    })
  }

  // Poll status cada 2s
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/status/')
        if (res.ok) {
          const data = await res.json()
          setStatus(data)
          if (data.servos) {
            setServos(prev => ({ ...prev, ...data.servos }))
          }
        }
      } catch (err) {
        // Silent fail
      }
    }

    fetchStatus()
    const interval = setInterval(fetchStatus, 2000)
    return () => clearInterval(interval)
  }, [])

  // Cambio local de sliders
  const handleServoChange = (id, val) => {
    setServos(prev => ({ ...prev, [id]: val }))
  }

  // Enviar comando real al soltar slider o pulsar step
  // IMPORTANTE: El backend Django ServoMoveSerializer espera {"id": X, "position": Y, "time": Z}
  const handleServoCommit = async (id, val) => {
    try {
      const res = await fetch('/api/servo/move/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: parseInt(id, 10), position: parseInt(val, 10), time: 300 })
      })
      if (res.ok) {
        addLog(`Servo ${id} → pos ${val}`, 'info')
      } else {
        const errData = await res.json()
        addLog(`Error en Servo ${id}: ${JSON.stringify(errData)}`, 'error')
      }
    } catch (err) {
      addLog(`Error moviendo Servo ${id}`, 'error')
    }
  }

  const handleStop = async () => {
    try {
      await fetch('/api/stop/', { method: 'POST' })
      addLog('Parada de emergencia ejecutada', 'error')
    } catch (err) {
      addLog('Error en parada de emergencia', 'error')
    }
  }

  return (
    <div className="app-layout">
      {/* Top Header estilo Studio Harmonioso */}
      <header className="app-header">
        <div className="app-logo" title="Modelo Optimizado Robótico para Operaciones y Navegación en Gestión de Almacenes">
          <div className="app-logo-icon">MO</div>
          <div className="app-logo-text">
            <div className="app-logo-title">
              <h1>MORONGA</h1>
              <span className="version-badge">v1.0</span>
            </div>
            <span className="app-logo-sub">Robótica & Gestión de Almacenes</span>
          </div>
        </div>

        <div className="tab-nav">
          <button
            className={`tab-btn ${activeTab === 'manual' ? 'active' : ''}`}
            onClick={() => setActiveTab('manual')}
          >
            Control Manual
          </button>

          <button
            className={`tab-btn ${activeTab === 'macros' ? 'active' : ''}`}
            onClick={() => setActiveTab('macros')}
          >
            Recoger Cajas & Secuencias
          </button>

          <button
            className={`tab-btn ${activeTab === 'table' ? 'active' : ''}`}
            onClick={() => setActiveTab('table')}
          >
            Editor de Tabla
          </button>

        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            className="btn btn-icon btn-secondary" 
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
            style={{ borderRadius: '50%' }}
          >
            {theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
          <StatusBar status={status} onLog={addLog} />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="app-main">
        {/* Pestaña 1: Control Manual con Esquema Interactivo */}
        {activeTab === 'manual' && (
          <div className="clean-tab-layout">
            <InteractiveArmDiagram
              servos={servos}
              onServoChange={handleServoChange}
              onServoCommit={handleServoCommit}
            />

            <div className="panel" style={{ marginTop: 'var(--space-lg)' }}>
              <div className="panel-header" style={{ marginBottom: 'var(--space-xs)' }}>
                <h3 className="panel-title">Registro de Actividad</h3>
              </div>
              <div className="log-container" style={{ height: '160px' }}>
                {logs.length === 0 ? (
                  <div className="log-entry" style={{ textAlign: 'center', opacity: 0.5 }}>
                    Sistema listo. Esperando comandos...
                  </div>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className={`log-entry ${log.type}`}>
                      <span className="log-time">[{log.time}]</span>
                      {log.msg}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Pestaña 2: Recoger Cajas & Macros */}
        {activeTab === 'macros' && (
          <div className="clean-tab-layout">
            <div className="panel">
              <SequencePanel onLog={addLog} status={status} />
            </div>

            <div className="panel" style={{ marginTop: 'var(--space-lg)' }}>
              <div className="panel-header" style={{ marginBottom: 'var(--space-xs)' }}>
                <h3 className="panel-title">Registro de Actividad</h3>
              </div>
              <div className="log-container" style={{ height: '200px' }}>
                {logs.length === 0 ? (
                  <div className="log-entry" style={{ textAlign: 'center', opacity: 0.5 }}>
                    No hay actividad reciente
                  </div>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className={`log-entry ${log.type}`}>
                      <span className="log-time">[{log.time}]</span>
                      {log.msg}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Pestaña 3: Editor de Tabla de Acciones */}
        {activeTab === 'table' && (
          <div className="clean-tab-layout">
            <ActionTableEditor
              currentServos={servos}
              onLog={addLog}
            />
          </div>
        )}

      </main>

      {/* Emergency Stop Floating Button */}
      <button className="emergency-stop" onClick={handleStop} title="Parada de Emergencia">
        STOP
      </button>
    </div>
  )
}

export default App
