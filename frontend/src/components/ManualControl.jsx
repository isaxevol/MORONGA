import { useState, useEffect, useRef } from 'react'

const SERVOS = [
  { id: 1, name: 'Pinza', min: 0, max: 1000, default: 500 },
  { id: 2, name: 'Base', min: 0, max: 1000, default: 500 },
  { id: 3, name: 'Hombro', min: 0, max: 1000, default: 500 },
  { id: 4, name: 'Codo', min: 0, max: 1000, default: 500 },
  { id: 5, name: 'Muñeca (Pitch)', min: 0, max: 1000, default: 500 },
  { id: 6, name: 'Muñeca (Roll)', min: 0, max: 1000, default: 500 },
]

export default function ManualControl({ onLog }) {
  const [positions, setPositions] = useState({})
  const [timeMs, setTimeMs] = useState(1000)
  const [liveMode, setLiveMode] = useState(true)
  const debounceRef = useRef({})

  // Fetch initial positions
  useEffect(() => {
    fetch('/api/servo/positions/')
      .then(res => res.json())
      .then(data => {
        if (data.servos) {
          const newPos = {}
          SERVOS.forEach(s => {
            newPos[s.id] = data.servos[s.id]?.position ?? s.default
          })
          setPositions(newPos)
        }
      })
      .catch(() => {
        // Fallback to defaults
        const defaults = {}
        SERVOS.forEach(s => defaults[s.id] = s.default)
        setPositions(defaults)
      })
  }, [])

  const sendMove = async (id, position) => {
    try {
      const res = await fetch('/api/servo/move/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, position, time: liveMode ? 500 : timeMs })
      })
      if (!res.ok) {
        const error = await res.json()
        onLog(`Error S${id}: ${error.error}`, 'error')
      }
    } catch (err) {
      onLog(`Error de red al mover S${id}`, 'error')
    }
  }

  const handleSliderChange = (id, value) => {
    const numValue = parseInt(value)
    setPositions(prev => ({ ...prev, [id]: numValue }))
    
    if (liveMode) {
      // Debounce para no saturar el puerto serial mientras se arrastra
      if (debounceRef.current[id]) clearTimeout(debounceRef.current[id])
      debounceRef.current[id] = setTimeout(() => {
        sendMove(id, numValue)
      }, 100)
    }
  }

  const handleSliderRelease = (id, value) => {
    if (!liveMode) return
    const numValue = parseInt(value)
    sendMove(id, numValue)
  }

  const sendAll = async () => {
    const servosToMove = SERVOS.map(s => ({
      id: s.id,
      position: positions[s.id]
    }))
    
    try {
      const res = await fetch('/api/servo/move-all/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ servos: servosToMove, time: timeMs })
      })
      if (res.ok) {
        onLog(`Movimiento múltiple enviado (${timeMs}ms)`, 'success')
      } else {
        onLog('Error al enviar movimiento múltiple', 'error')
      }
    } catch (err) {
      onLog('Error de red', 'error')
    }
  }

  const handleHome = () => {
    fetch('/api/sequence/run/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'home' })
    }).then(res => {
      if (res.ok) {
        onLog('Ejecutando secuencia HOME', 'info')
        const defaults = {}
        SERVOS.forEach(s => defaults[s.id] = s.default)
        setPositions(defaults)
      }
    })
  }

  return (
    <>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Control Manual</h2>
          <div className="panel-subtitle">Ajuste fino de articulaciones</div>
        </div>
        
        <div className="toggle-container">
          <span>Envío en vivo</span>
          <div 
            className={`toggle ${liveMode ? 'active' : ''}`}
            onClick={() => setLiveMode(!liveMode)}
          ></div>
        </div>
      </div>

      <div className="servo-slider-group" style={{ marginBottom: 'var(--space-xl)' }}>
        {SERVOS.map(servo => (
          <div key={servo.id} className="servo-slider-item">
            <div className="servo-label">
              {servo.name} <span className="servo-id">ID {servo.id}</span>
            </div>
            
            <input 
              type="range" 
              min={servo.min} 
              max={servo.max} 
              value={positions[servo.id] ?? servo.default}
              onChange={(e) => handleSliderChange(servo.id, e.target.value)}
              onMouseUp={(e) => handleSliderRelease(servo.id, e.target.value)}
              onTouchEnd={(e) => handleSliderRelease(servo.id, e.target.value)}
            />
            
            <div className="servo-value">
              {positions[servo.id] ?? servo.default}
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ alignItems: 'flex-end', background: 'var(--bg-deep)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)' }}>
        <div className="input-group">
          <label>Tiempo del movimiento (ms)</label>
          <input 
            type="number" 
            className="input-field" 
            value={timeMs}
            onChange={e => setTimeMs(parseInt(e.target.value) || 0)}
            min="100" max="10000" step="100"
          />
        </div>
        
        <div style={{ display: 'flex', gap: 'var(--space-md)', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={handleHome}>
            HOME
          </button>
          {!liveMode && (
            <button className="btn btn-primary" onClick={sendAll}>
              Enviar Todo
            </button>
          )}
        </div>
      </div>
    </>
  )
}
