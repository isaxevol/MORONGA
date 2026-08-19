import { useEffect, useRef, useState } from 'react'

export default function ArmVisualizer() {
  const canvasRef = useRef(null)
  const [angles, setAngles] = useState([0, 0, 0, 0])
  const [workspace, setWorkspace] = useState(null)

  // Fetch initial DH parameters
  useEffect(() => {
    fetch('/api/kinematics/workspace/')
      .then(res => res.json())
      .then(data => setWorkspace(data.link_lengths_mm))
      .catch(() => {})
  }, [])

  // Poll for current angles every 500ms
  useEffect(() => {
    const fetchAngles = async () => {
      try {
        const res = await fetch('/api/kinematics/forward/')
        if (res.ok) {
          const data = await res.json()
          setAngles(data.angles_deg)
        }
      } catch (err) {
        // Silent
      }
    }
    
    fetchAngles()
    const interval = setInterval(fetchAngles, 500)
    return () => clearInterval(interval)
  }, [])

  // Draw the arm on canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !workspace) return
    
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height)
    
    // Origin mapping (center bottom)
    const originX = width / 2
    const originY = height - 40
    
    // Scale factor (pixels per mm)
    const scale = Math.min(width, height) / 450
    
    // DH Parameters
    const { d1_base_height, a2_upper_arm, a3_forearm, a4_wrist_to_gripper } = workspace
    const l1 = d1_base_height * scale
    const l2 = a2_upper_arm * scale
    const l3 = a3_forearm * scale
    const l4 = a4_wrist_to_gripper * scale
    
    // Convert angles to radians and apply DH logic for drawing in 2D vertical plane
    // For 2D side view, we ignore theta1 (base rotation) and project the rest.
    const t2 = -angles[1] * (Math.PI / 180) // Hombro
    const t3 = angles[2] * (Math.PI / 180)  // Codo (invertido para que vaya hacia adelante)
    const t4 = -angles[3] * (Math.PI / 180) // Muñeca
    
    // Joint positions
    const pts = [{ x: originX, y: originY }]
    
    // Base to Shoulder (vertical)
    pts.push({ x: originX, y: originY - l1 })
    
    // Shoulder to Elbow
    const p2x = pts[1].x + l2 * Math.cos(t2)
    const p2y = pts[1].y - l2 * Math.sin(t2)
    pts.push({ x: p2x, y: p2y })
    
    // Elbow to Wrist
    const p3x = pts[2].x + l3 * Math.cos(t2 + t3)
    const p3y = pts[2].y - l3 * Math.sin(t2 + t3)
    pts.push({ x: p3x, y: p3y })
    
    // Wrist to Gripper tip
    const p4x = pts[3].x + l4 * Math.cos(t2 + t3 + t4)
    const p4y = pts[3].y - l4 * Math.sin(t2 + t3 + t4)
    pts.push({ x: p4x, y: p4y })
    
    // Draw Links
    ctx.lineWidth = 12
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    
    // Base
    ctx.beginPath()
    ctx.moveTo(originX - 30, originY)
    ctx.lineTo(originX + 30, originY)
    ctx.strokeStyle = '#333'
    ctx.stroke()
    
    // Arm links
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for(let i=1; i<pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y)
    }
    
    // Gradient stroke for arm
    const gradient = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length-1].x, pts[pts.length-1].y)
    gradient.addColorStop(0, '#4f46e5') // primary
    gradient.addColorStop(1, '#a855f7') // accent
    
    ctx.strokeStyle = gradient
    ctx.stroke()
    
    // Draw Joints
    ctx.fillStyle = '#fff'
    for(let i=1; i<pts.length-1; i++) {
      ctx.beginPath()
      ctx.arc(pts[i].x, pts[i].y, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#1e1b4b'
      ctx.stroke()
    }
    
    // Draw Gripper tip
    ctx.beginPath()
    ctx.arc(pts[pts.length-1].x, pts[pts.length-1].y, 6, 0, Math.PI * 2)
    ctx.fillStyle = '#ef4444' // red
    ctx.fill()
    
  }, [angles, workspace])

  return (
    <div className="panel" style={{ padding: '0' }}>
      <div className="panel-header" style={{ padding: 'var(--space-md) var(--space-xl) 0', marginBottom: 0 }}>
        <h3 className="panel-title">Vista Lateral 2D</h3>
      </div>
      <div className="arm-canvas-container" style={{ height: '300px', border: 'none', background: 'transparent' }}>
        <canvas 
          ref={canvasRef} 
          width={400} 
          height={300} 
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    </div>
  )
}
