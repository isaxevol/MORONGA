import { useState } from 'react'

export default function StatusBar({ status, onLog }) {
  const [connecting, setConnecting] = useState(false)

  const handleConnect = async () => {
    setConnecting(true)
    try {
      const res = await fetch('/api/connect/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          port: 'COM7',
          baudrate: 9600,
          simulation: false
        })
      })
      const data = await res.json()
      if (res.ok) {
        onLog(`Conexión exitosa: ${data.message}`, 'success')
      } else {
        onLog(`Error conexión: ${data.error}`, 'error')
      }
    } catch (err) {
      onLog('Error de red al conectar', 'error')
    }
    setConnecting(false)
  }

  return (
    <div className="status-bar">
      <div className="status-item">
        <span className={`status-dot ${status.driver.connected ? 'connected' : 'disconnected'}`}></span>
        {status.driver.connected ? (
          <span>Conectado a <strong className="status-value">{status.driver.port}</strong></span>
        ) : (
          <span>Desconectado</span>
        )}
      </div>

      {status.driver.simulation && (
        <span className="status-badge warning">Simulación</span>
      )}

      {status.driver.voltage_mv && (
        <div className="status-item" title="Voltaje de la batería">
          BAT <strong className="status-value">{(status.driver.voltage_mv / 1000).toFixed(1)}V</strong>
        </div>
      )}

      <button 
        className="status-btn" 
        onClick={handleConnect}
        disabled={connecting}
      >
        {connecting ? 'Conectando...' : (status.driver.connected ? 'Reconectar' : 'Conectar')}
      </button>
    </div>
  )
}
