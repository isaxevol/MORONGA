import { useState, useEffect } from 'react'

export default function CoordinateControl({ onLog }) {
  const [coords, setCoords] = useState({ x: 150, y: 0, z: 100 })
  const [gripper, setGripper] = useState(500)
  const [pitch, setPitch] = useState(-90)
  const [timeMs, setTimeMs] = useState(1500)
  
  const [ikResult, setIkResult] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [workspace, setWorkspace] = useState(null)

  useEffect(() => {
    fetch('/api/kinematics/workspace/')
      .then(res => res.json())
      .then(data => setWorkspace(data))
      .catch(() => {})
  }, [])

  const handleMove = async () => {
    setErrorMsg('')
    setIkResult(null)
    
    try {
      const res = await fetch('/api/kinematics/move/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...coords,
          gripper,
          pitch,
          time: timeMs
        })
      })
      
      const data = await res.json()
      
      if (res.ok) {
        setIkResult(data)
        onLog(`Movimiento IK a (${coords.x}, ${coords.y}, ${coords.z}) exitoso`, 'success')
      } else {
        setErrorMsg(data.error)
        onLog(`IK Error: ${data.error}`, 'error')
      }
    } catch (err) {
      setErrorMsg('Error de red al calcular IK')
      onLog('Error de red en IK', 'error')
    }
  }

  const handleCoordChange = (axis, value) => {
    setCoords(prev => ({ ...prev, [axis]: parseFloat(value) || 0 }))
  }

  return (
    <>
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Cinemática Inversa</h2>
          <div className="panel-subtitle">Mover la punta del brazo a una coordenada espacial XYZ (mm)</div>
        </div>
      </div>

      <div className="coord-inputs" style={{ marginBottom: 'var(--space-lg)' }}>
        <div className="input-group">
          <label>X (Adelante/Atrás)</label>
          <input 
            type="number" 
            className="input-field" 
            value={coords.x}
            onChange={(e) => handleCoordChange('x', e.target.value)}
          />
        </div>
        <div className="input-group">
          <label>Y (Izquierda/Derecha)</label>
          <input 
            type="number" 
            className="input-field" 
            value={coords.y}
            onChange={(e) => handleCoordChange('y', e.target.value)}
          />
        </div>
        <div className="input-group">
          <label>Z (Altura)</label>
          <input 
            type="number" 
            className="input-field" 
            value={coords.z}
            onChange={(e) => handleCoordChange('z', e.target.value)}
          />
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="input-group">
          <label>Apertura Pinza (0-1000)</label>
          <input 
            type="range" 
            min="0" max="1000" 
            value={gripper}
            onChange={(e) => setGripper(parseInt(e.target.value))}
            style={{ marginTop: 'var(--space-sm)' }}
          />
          <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--primary-light)' }}>
            {gripper}
          </div>
        </div>
        
        <div className="input-group">
          <label>Pitch Muñeca (grados)</label>
          <input 
            type="number" 
            className="input-field" 
            value={pitch}
            onChange={(e) => setPitch(parseFloat(e.target.value) || 0)}
          />
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>-90° = apuntando hacia abajo</span>
        </div>
      </div>

      {errorMsg && (
        <div style={{ padding: 'var(--space-md)', background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-sm)', marginBottom: 'var(--space-lg)', color: 'var(--danger)', fontSize: '0.9rem' }}>
          Error: {errorMsg}
        </div>
      )}

      {ikResult && (
        <div style={{ padding: 'var(--space-md)', background: 'var(--bg-deep)', borderRadius: 'var(--radius-sm)', marginBottom: 'var(--space-lg)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
          <div style={{ color: 'var(--success)', marginBottom: 'var(--space-sm)' }}>✓ Trayectoria calculada</div>
          <div style={{ color: 'var(--text-secondary)' }}>
            Base (θ₁): <span style={{ color: 'var(--text-primary)' }}>{ikResult.angles_deg[0].toFixed(1)}°</span> | 
            Hombro (θ₂): <span style={{ color: 'var(--text-primary)' }}>{ikResult.angles_deg[1].toFixed(1)}°</span><br/>
            Codo (θ₃): <span style={{ color: 'var(--text-primary)' }}>{ikResult.angles_deg[2].toFixed(1)}°</span> | 
            Muñeca (θ₄): <span style={{ color: 'var(--text-primary)' }}>{ikResult.angles_deg[3].toFixed(1)}°</span>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-deep)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)' }}>
        <div className="input-group" style={{ flexDirection: 'row', alignItems: 'center', gap: 'var(--space-md)' }}>
          <label>Tiempo (ms)</label>
          <input 
            type="number" 
            className="input-field" 
            value={timeMs}
            onChange={e => setTimeMs(parseInt(e.target.value) || 0)}
            min="100" max="10000" step="100"
            style={{ width: '100px' }}
          />
        </div>
        
        <button className="btn btn-primary btn-lg" onClick={handleMove}>
          Mover a Coordenada
        </button>
      </div>
      
      {workspace && (
        <div style={{ marginTop: 'var(--space-lg)', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          Workspace: Alcance máximo {workspace.max_horizontal_reach_mm.toFixed(0)}mm | Altura máxima {workspace.max_height_mm.toFixed(0)}mm
        </div>
      )}
    </>
  )
}
