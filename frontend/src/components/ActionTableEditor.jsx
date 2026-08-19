import { useState, useEffect } from 'react'

// ── SVG Icons dibujados para la toolbar ──

const IconPlus = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)

const IconRefresh = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 2v6h-6" />
    <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
    <path d="M3 22v-6h6" />
    <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
  </svg>
)

const IconTrash = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
)

const IconWarning = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)

const IconPlay = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 3 19 12 5 21 5 3" fill="currentColor" />
  </svg>
)

const IconLoader = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
)

export default function ActionTableEditor({ currentServos, onLog }) {
  const [actions, setActions] = useState(() => {
    const saved = localStorage.getItem('moronga_table_actions')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch (err) {}
    }
    return []
  })
  
  useEffect(() => {
    localStorage.setItem('moronga_table_actions', JSON.stringify(actions))
  }, [actions])
  const [selectedRow, setSelectedRow] = useState(0)
  const [stepDuration, setStepDuration] = useState(1000)
  const [isPlaying, setIsPlaying] = useState(false)

  // Agregar la posición actual del brazo como nuevo paso
  const handleAddCurrentPosition = () => {
    const newStep = {
      index: actions.length + 1,
      time_ms: parseInt(stepDuration, 10) || 1000,
      id1: currentServos[1] ?? 500,
      id2: currentServos[2] ?? 500,
      id3: currentServos[3] ?? 500,
      id4: currentServos[4] ?? 500,
      id5: currentServos[5] ?? 500,
      id6: currentServos[6] ?? 500,
    }
    setActions([...actions, newStep])
    setSelectedRow(actions.length)
    onLog(`Paso ${newStep.index} agregado a la tabla de acciones`, 'info')
  }

  // Eliminar paso seleccionado
  const handleDeleteSelected = () => {
    if (actions.length === 0) return
    const updated = actions.filter((_, idx) => idx !== selectedRow)
    const reindexed = updated.map((item, i) => ({ ...item, index: i + 1 }))
    setActions(reindexed)
    setSelectedRow(Math.max(0, selectedRow - 1))
    onLog('Paso eliminado de la secuencia', 'warn')
  }

  // Actualizar el paso seleccionado con la posición actual del brazo
  const handleUpdateSelected = () => {
    if (actions.length === 0 || selectedRow < 0) return
    const updated = [...actions]
    updated[selectedRow] = {
      ...updated[selectedRow],
      time_ms: parseInt(stepDuration, 10) || 1000,
      id1: currentServos[1] ?? 500,
      id2: currentServos[2] ?? 500,
      id3: currentServos[3] ?? 500,
      id4: currentServos[4] ?? 500,
      id5: currentServos[5] ?? 500,
      id6: currentServos[6] ?? 500,
    }
    setActions(updated)
    onLog(`Paso ${selectedRow + 1} actualizado con las posiciones actuales`, 'info')
  }

  // Limpiar toda la tabla
  const handleClearAll = () => {
    setActions([])
    setSelectedRow(-1)
    onLog('Tabla de acciones limpiada', 'warn')
  }

  // Ejecutar la tabla completa secuencialmente
  const handleRunTable = async () => {
    if (actions.length === 0) {
      onLog('La tabla de acciones está vacía', 'warn')
      return
    }

    setIsPlaying(true)
    onLog(`Ejecutando tabla de acciones (${actions.length} pasos)...`, 'info')

    for (let i = 0; i < actions.length; i++) {
      setSelectedRow(i)
      const step = actions[i]
      const servosPayload = [
        { id: 1, position: step.id1 },
        { id: 2, position: step.id2 },
        { id: 3, position: step.id3 },
        { id: 4, position: step.id4 },
        { id: 5, position: step.id5 },
        { id: 6, position: step.id6 },
      ]

      try {
        await fetch('/api/servo/move-all/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            servos: servosPayload,
            time: step.time_ms,
          }),
        })
      } catch (err) {
        onLog(`Error en el paso ${i + 1}`, 'error')
      }

      // Esperar duración + margen
      await new Promise(r => setTimeout(r, step.time_ms + 200))
    }

    setIsPlaying(false)
    onLog('Ejecución de tabla completada', 'info')
  }

  const totalDuration = (actions.reduce((acc, curr) => acc + curr.time_ms, 0) / 1000).toFixed(1)

  return (
    <div className="action-table-card">
      <div className="action-table-header">
        <div>
          <h3 className="panel-title">Editor de Tabla de Acciones</h3>
          <div className="panel-subtitle">Graba, edita y reproduce secuencias dinámicas de servos</div>
        </div>

        <div className="action-meta-stats">
          <span className="stat-pill">Pasos: <strong>{actions.length}</strong></span>
          <span className="stat-pill">Duración total: <strong style={{ color: 'var(--amber)' }}>{totalDuration}s</strong></span>
        </div>
      </div>

      {/* Tabla de Pasos */}
      <div className="table-wrapper">
        <table className="action-grid-table">
          <thead>
            <tr>
              <th>Index</th>
              <th>Tiempo (ms)</th>
              <th>ID:1 (Pinza)</th>
              <th>ID:2 (M.Roll)</th>
              <th>ID:3 (M.Pitch)</th>
              <th>ID:4 (Codo)</th>
              <th>ID:5 (Hombro)</th>
              <th>ID:6 (Base)</th>
            </tr>
          </thead>
          <tbody>
            {actions.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 'var(--space-xl)' }}>
                  No hay pasos en la tabla. Haz clic en "Agregar Paso" para capturar la posición actual.
                </td>
              </tr>
            ) : (
              actions.map((row, idx) => (
                <tr
                  key={idx}
                  className={selectedRow === idx ? 'selected-row' : ''}
                  onClick={() => setSelectedRow(idx)}
                >
                  <td className="col-idx">{row.index}</td>
                  <td>{row.time_ms}</td>
                  <td>{row.id1}</td>
                  <td>{row.id2}</td>
                  <td>{row.id3}</td>
                  <td>{row.id4}</td>
                  <td>{row.id5}</td>
                  <td>{row.id6}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Barra de Controles y Botones */}
      <div className="action-toolbar">
        <div className="toolbar-input-group">
          <label>Duración del Paso (ms):</label>
          <input
            type="number"
            min="100"
            max="10000"
            step="100"
            value={stepDuration}
            onChange={(e) => setStepDuration(e.target.value)}
            className="duration-input"
          />
        </div>

        <div className="toolbar-buttons">
          <button className="btn btn-secondary" onClick={handleAddCurrentPosition} disabled={isPlaying}>
            <IconPlus /> Agregar Paso
          </button>
          
          <button className="btn btn-secondary" onClick={handleUpdateSelected} disabled={isPlaying || actions.length === 0}>
            <IconRefresh /> Actualizar Paso
          </button>

          <button className="btn btn-danger-outline" onClick={handleDeleteSelected} disabled={isPlaying || actions.length === 0}>
            <IconTrash /> Eliminar
          </button>

          <button className="btn btn-danger-outline" onClick={handleClearAll} disabled={isPlaying || actions.length === 0}>
            <IconWarning /> Limpiar Todo
          </button>

          <button className="btn btn-primary btn-play" onClick={handleRunTable} disabled={isPlaying || actions.length === 0}>
            {isPlaying ? <IconLoader /> : <IconPlay />} {isPlaying ? 'Ejecutando...' : 'Ejecutar Tabla'}
          </button>
        </div>
      </div>
    </div>
  )
}
