import React, { useState, useEffect, createContext, useContext, useRef } from 'react'
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, NavLink } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend,
  ArcElement
} from 'chart.js'
import { Line, Doughnut } from 'react-chartjs-2'
import { 
  Settings, 
  Activity, 
  Gamepad2, 
  FileText, 
  ShieldCheck, 
  LogOut, 
  Home as HomeIcon,
  Cpu,
  Zap,
  Navigation,
  AlertCircle
} from 'lucide-react'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

const expected = import.meta.env.VITE_APP_PASSWORD || 'itec'

const NotificationContext = createContext()

function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([])

  const addNotification = (message) => {
    const id = Date.now()
    setNotifications(prev => [...prev, { id, message }])
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id))
    }, 3000)
  }

  return (
    <NotificationContext.Provider value={addNotification}>
      {children}
      <div className="notification-container">
        <AnimatePresence>
          {notifications.map(n => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.3 } }}
              className="notification"
            >
              <div className="notification-content">{n.message}</div>
              <motion.div 
                className="notification-progress"
                initial={{ width: '100%' }}
                animate={{ width: 0 }}
                transition={{ duration: 3, ease: 'linear' }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  )
}

function Header({ onLogout }) {
  const navigate = useNavigate()
  const addNotification = useContext(NotificationContext)
  
  const handleClick = () => {
    onLogout()
    addNotification('Déconnexion réussie')
    navigate('/')
  }
  return (
    <header className="header">
      <div className="logo-group">
        <img src="/img/logo.jpg" alt="Logo" className="header-logo" onError={(e) => e.target.style.display='none'} />
        <h1>ITEC VAG</h1>
      </div>
      <nav className="nav">
        <NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title="Accueil" to="/"><HomeIcon size={18} /> <span>Accueil</span></NavLink>
        <NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title="Pannel" to="/VAG_PANNEL"><Settings size={18} /> <span>Pannel</span></NavLink>
        <NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title="Specs" to="/VAG_SPECS"><Cpu size={18} /> <span>Fiches</span></NavLink>
        <NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title="Présentation" to="/VAG_PRESENTATION"><FileText size={18} /> <span>Présentation</span></NavLink>
        <NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} title="Journal" to="/VAG_LOGS"><ShieldCheck size={18} /> <span>Journal</span></NavLink>
      </nav>
      <button className="link logout-btn" onClick={handleClick} title="Déconnexion">
        <LogOut size={18} /> <span>Quitter</span>
      </button>
    </header>
  )
}

function PageWrapper({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      style={{ width: '100%' }}
    >
      {children}
    </motion.div>
  )
}

function Home() {
  return (
    <PageWrapper>
      <div className="cta-row">
        <Link className="cta-card" to="/VAG_PRESENTATION">
          <img
            src="/img/vag-presentation.jpg"
            alt="Présentation VAG"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
          <span className="cta-text">Accéder à la présentation de notre VAG</span>
        </Link>
        <Link className="cta-card" to="/VAG_PANNEL">
          <img
            src="/img/vag-pannel.jpg"
            alt="Pannel VAG"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
          <span className="cta-text">Accéder au pannel de notre VAG</span>
        </Link>
      </div>
    </PageWrapper>
  )
}

function Presentation() {
  return (
    <PageWrapper>
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <h2>Présentation VAG</h2>
        <p style={{ fontSize: '1.2rem', color: '#9ca3af', marginTop: '20px' }}>Work in progress</p>
      </div>
    </PageWrapper>
  )
}

const WS_TOKEN_KEY = 'ws_token'
const WS_CLOSE_UNAUTHORIZED = 4401

function Pannel() {
  const [token, setToken] = useState(() => sessionStorage.getItem(WS_TOKEN_KEY) || '')

  const saveToken = (value) => {
    sessionStorage.setItem(WS_TOKEN_KEY, value)
    setToken(value)
  }

  const clearToken = () => {
    sessionStorage.removeItem(WS_TOKEN_KEY)
    setToken('')
  }

  if (!token) return <TokenForm onSubmit={saveToken} />
  return <ControlPannel token={token} onUnauthorized={clearToken} />
}

function TokenForm({ onSubmit }) {
  const [value, setValue] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (value.trim()) onSubmit(value.trim())
  }

  return (
    <PageWrapper>
      <div className="gate">
        <h1>Entrer le jeton de pilotage</h1>
        <form onSubmit={handleSubmit} className="form">
          <input
            type="password"
            placeholder="Jeton (WS_TOKEN)"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="input"
            autoComplete="off"
            autoFocus
          />
          <button type="submit" className="button">Connecter</button>
        </form>
      </div>
    </PageWrapper>
  )
}

function ControlPannel({ token, onUnauthorized }) {
  const [ligne, setLigne] = useState('Ligne Noire ⚫️')
  const [visuelVideo, setVisuelVideo] = useState(false)
  const [running, setRunning] = useState(false)
  const [showStream, setShowStream] = useState(false)
  const [mode, setMode] = useState('AUTO')
  const [logs, setLogs] = useState([])
  const [telemetry, setTelemetry] = useState({
    distance: 0,
    battery: 67
  })
  const addNotification = useContext(NotificationContext)
  const logEndRef = useRef(null)

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs])

  const wsRef = useRef(null)

  useEffect(() => {
    const WS_URL = window.location.hostname === 'localhost' 
      ? 'ws://localhost:3002' 
      : `ws://${window.location.hostname}:3002`

    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'auth', token }))
    }

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'auth_ok') {
        console.log('✅ Connecté au serveur WebSocket')
        addNotification('Connexion Arduino établie')
      } else if (data.type === 'arduino') {
        console.log('📥 Arduino:', data.message)
        addLog(data.message)
      } else if (data.type === 'telemetry') {
        console.log('📊 Télémétrie:', data.data)
        setTelemetry(prev => ({
          ...prev,
          distance: data.data.distance
        }))
      } else if (data.type === 'success') {
        console.log('✅ Commande envoyée:', data)
      } else if (data.type === 'error') {
        console.error('❌ Erreur:', data.message)
        addNotification(`Erreur: ${data.message}`)
      }
    }

    ws.onclose = (event) => {
      if (event.code === WS_CLOSE_UNAUTHORIZED) {
        addNotification('Jeton de pilotage refusé')
        onUnauthorized()
        return
      }
      console.log('⚠️ Déconnecté du WebSocket')
      addNotification('Connexion Arduino perdue - Reconnexion...')
      setTimeout(() => {
        window.location.reload()
      }, 3000)
    }

    ws.onerror = (err) => {
      console.error('❌ Erreur WebSocket:', err)
    }

    return () => {
      ws.close()
    }
  }, [])

  const sendCommandToArduino = (command) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'command',
        command: command
      }))
    } else {
      console.error('❌ WebSocket non connecté')
      addNotification('Erreur: Arduino non connecté')
    }
  }

  const addLog = (msg) => {
    const time = new Date().toLocaleTimeString()
    setLogs(prev => [...prev, `[${time}] ${msg}`].slice(-50))
  }

  const startAuto = () => {
    addNotification('Lancement automatique sans configuration')
    addLog('Démarrage AUTO (sans config)')
    setRunning(true)
    setShowStream(visuelVideo)
    setMode('AUTO')
    sendCommandToArduino('START_AUTO_SIMPLE')
  }

  const startWithConfig = () => {
    addNotification(`Lancement avec configuration: ${ligne}`)
    addLog(`Démarrage AUTO: ${ligne}, Vidéo: ${visuelVideo ? 'ON' : 'OFF'}`)
    setRunning(true)
    setShowStream(visuelVideo)
    setMode('AUTO')
    sendCommandToArduino(`START_AUTO:${ligne}`)
  }

  const startManual = () => {
    addNotification('Mode Manuel activé')
    addLog('Mode MANUEL activé - Attente commandes')
    setRunning(true)
    setShowStream(visuelVideo)
    setMode('MANUAL')
  }

  const stop = () => {
    addNotification('Arrêté')
    addLog('SYSTÈME ARRÊTÉ')
    setRunning(false)
    setShowStream(false)
    sendCommandToArduino('STOP')
  }

  const handleManualAction = (action, isPressed = true) => {
    if (mode === 'MANUAL' && running) {
      const command = isPressed ? action : 'STOP'
      addLog(`MANUEL: ${command}`)
      sendCommandToArduino(`MANUEL:${command}`)
    }
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (mode !== 'MANUAL' || !running) return
      
      switch(e.key) {
        case 'ArrowUp':
          e.preventDefault()
          handleManualAction('AVANCER', true)
          break
        case 'ArrowDown':
          e.preventDefault()
          handleManualAction('RECULER', true)
          break
        case 'ArrowLeft':
          e.preventDefault()
          handleManualAction('GAUCHE', true)
          break
        case 'ArrowRight':
          e.preventDefault()
          handleManualAction('DROITE', true)
          break
        case ' ':
          e.preventDefault()
          handleManualAction('STOP', false)
          break
        default: break
      }
    }

    const handleKeyUp = (e) => {
      if (mode !== 'MANUAL' || !running) return
      
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        handleManualAction('STOP', false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [mode, running])

  const batteryData = {
    datasets: [{
      data: [telemetry.battery, 100 - telemetry.battery],
      backgroundColor: ['#10b981', '#1f2937'],
      borderWidth: 0,
      circumference: 180,
      rotation: 270,
    }]
  }

  return (
    <PageWrapper>
      <section className="panel">
        <div className="panel-header">
          <h2><Settings size={24} /> Control Pannel</h2>
          <div className={`status-badge ${running ? 'active' : ''}`}>
            {running ? `SYSTEM ONLINE (${mode})` : 'SYSTEM OFFLINE'}
          </div>
        </div>

        <div className={`panel-layout ${showStream ? 'with-stream' : ''}`}>
          {showStream && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="card stream-card"
            >
              <div className="card-header"><Activity size={18} /> Flux Vidéo</div>
              <div className="stream-area">
                <div className="stream-placeholder">Flux vidéo temps réel</div>
              </div>
            </motion.div>
          )}

          <div className="panel-main">
            <div className="panel-top-row">
              <form className="card form-card">
                <div className="card-header"><Settings size={18} /> Configuration</div>
                <div className="field">
                  <label>Choisir la ligne</label>
                  <select className="select" value={ligne} onChange={(e) => setLigne(e.target.value)}>
                    <option value="Ligne Noire ⚫️">Ligne Noire⚫️</option>
                    <option value="Ligne Rouge 🟥">Ligne Rouge🟥</option>
                    <option value="Ligne Bleue 🔵">Ligne Bleue🔵</option>
                  </select>
                </div>
                <div className="field checkbox-row">
                  <input
                    id="visuelVideo"
                    type="checkbox"
                    checked={visuelVideo}
                    onChange={(e) => setVisuelVideo(e.target.checked)}
                  />
                  <label htmlFor="visuelVideo">Visuel Vidéo</label>
                </div>
                <div className="actions vertical">
              <button type="button" className="button btn-ghost" onClick={startAuto}>Lancer AUTO (Simple)</button>
              <button type="button" className="button" onClick={startWithConfig}>Lancer AUTO (Config)</button>
              <button type="button" className="button btn-manual" onClick={startManual}><Gamepad2 size={18} /> AVANCER MANUEL</button>
              <button type="button" className="button btn-danger" onClick={stop}>STOP</button>
            </div>
              </form>

              <div className="card telemetry-card">
                <div className="card-header"><Activity size={18} /> Télémétrie</div>
                <div className="telemetry-grid">
                  <div className="tel-item">
                    <span className="tel-label">Distance</span>
                    <div className="tel-val">{telemetry.distance.toFixed(1)} cm</div>
                  </div>
                  <div className="tel-item" onClick={() => window.open('https://www.youtube.com/shorts/aeIPA5G0epw', '_blank')} style={{ cursor: 'pointer' }}>
                    <span className="tel-label">Batterie</span>
                    <div className="chart-battery">
                      <Doughnut data={batteryData} options={{ 
                        responsive: true, 
                        maintainAspectRatio: false,
                        plugins: { tooltip: { enabled: false } }
                      }} />
                      <span className="battery-val">{telemetry.battery}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel-bottom-row">
              <div className="card logs-card">
                <div className="card-header"><FileText size={18} /> Console de Logs</div>
                <div className="logs-container">
                  {logs.length === 0 && <div className="no-logs">Attente de données...</div>}
                  {logs.map((log, i) => (
                    <div key={i} className="log-entry">{log}</div>
                  ))}
                  <div ref={logEndRef} />
                </div>
              </div>

              {mode === 'MANUAL' && running && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card manual-controls"
                >
                  <div className="card-header"><Gamepad2 size={18} /> Contrôles Manuels</div>
                  <div className="joystick-grid">
                    <div />
                    <button 
                      className="joy-btn" 
                      onMouseDown={() => handleManualAction('AVANCER', true)}
                      onMouseUp={() => handleManualAction('AVANCER', false)}
                      onMouseLeave={() => handleManualAction('AVANCER', false)}
                      onTouchStart={(e) => { e.preventDefault(); handleManualAction('AVANCER', true); }}
                      onTouchEnd={(e) => { e.preventDefault(); handleManualAction('AVANCER', false); }}
                    >
                      <Navigation size={24} />
                    </button>
                    <div />
                    <button 
                      className="joy-btn rotate-left" 
                      onMouseDown={() => handleManualAction('GAUCHE', true)}
                      onMouseUp={() => handleManualAction('GAUCHE', false)}
                      onMouseLeave={() => handleManualAction('GAUCHE', false)}
                      onTouchStart={(e) => { e.preventDefault(); handleManualAction('GAUCHE', true); }}
                      onTouchEnd={(e) => { e.preventDefault(); handleManualAction('GAUCHE', false); }}
                    >
                      <Navigation size={24} />
                    </button>
                    <button 
                      className="joy-btn stop-btn" 
                      onClick={() => handleManualAction('STOP', false)}
                    >
                      <AlertCircle size={24} />
                    </button>
                    <button 
                      className="joy-btn rotate-right" 
                      onMouseDown={() => handleManualAction('DROITE', true)}
                      onMouseUp={() => handleManualAction('DROITE', false)}
                      onMouseLeave={() => handleManualAction('DROITE', false)}
                      onTouchStart={(e) => { e.preventDefault(); handleManualAction('DROITE', true); }}
                      onTouchEnd={(e) => { e.preventDefault(); handleManualAction('DROITE', false); }}
                    >
                      <Navigation size={24} />
                    </button>
                    <div />
                    <button 
                      className="joy-btn rotate-down" 
                      onMouseDown={() => handleManualAction('RECULER', true)}
                      onMouseUp={() => handleManualAction('RECULER', false)}
                      onMouseLeave={() => handleManualAction('RECULER', false)}
                      onTouchStart={(e) => { e.preventDefault(); handleManualAction('RECULER', true); }}
                      onTouchEnd={(e) => { e.preventDefault(); handleManualAction('RECULER', false); }}
                    >
                      <Navigation size={24} />
                    </button>
                    <div />
                  </div>
                  <p className="manual-hint">Maintiens les boutons ou les flèches du clavier</p>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>
    </PageWrapper>
  )
}

function Specs() {
  return (
    <PageWrapper>
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <h2><Cpu size={24} /> Fiches Techniques</h2>
        <p style={{ fontSize: '1.2rem', color: '#9ca3af', marginTop: '20px' }}>Work in progress</p>
      </div>
    </PageWrapper>
  )
}

function AccessLogs() {
  const [logs, setLogs] = useState([])

  useEffect(() => {
    const history = JSON.parse(localStorage.getItem('access_history') || '[]')
    setLogs(history)
  }, [])

  return (
    <PageWrapper>
      <div className="logs-page">
        <h2><ShieldCheck size={24} /> Journal des Accès</h2>
        <div className="card access-card">
          <table className="access-table">
            <thead>
              <tr>
                <th>Date & Heure</th>
                <th>Action</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px' }}>Aucun historique disponible</td></tr>
              ) : (
                logs.map((log, i) => (
                  <tr key={i}>
                    <td>{log.date}</td>
                    <td>Connexion Panel</td>
                    <td className="status-ok">RÉUSSIE</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageWrapper>
  )
}

function AnimatedRoutes({ onLogout }) {
  const location = useLocation()
  
  return (
    <div className="index">
      <Header onLogout={onLogout} />
      <main className="content">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/VAG_PRESENTATION" element={<Presentation />} />
            <Route path="/VAG_PANNEL" element={<Pannel />} />
            <Route path="/VAG_SPECS" element={<Specs />} />
            <Route path="/VAG_LOGS" element={<AccessLogs />} />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  )
}

export default function App() {
  const [authorized, setAuthorized] = useState(false)
  const [password, setPassword] = useState('')

  useEffect(() => {
    const ok = localStorage.getItem('authorized') === 'true'
    if (ok) setAuthorized(true)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (password === expected) {
      const now = new Date().toLocaleString()
      const history = JSON.parse(localStorage.getItem('access_history') || '[]')
      localStorage.setItem('access_history', JSON.stringify([{ date: now }, ...history].slice(0, 10)))
      
      localStorage.setItem('authorized', 'true')
      setAuthorized(true)
    } else {
      setPassword('')
    }
  }

  if (!authorized) {
    return (
      <div className="gate">
        <h1>Entrer le mot de passe</h1>
        <form onSubmit={handleSubmit} className="form">
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
            autoFocus
          />
          <button type="submit" className="button">Entrer</button>
        </form>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <NotificationProvider>
        <AnimatedRoutes 
          onLogout={() => { localStorage.removeItem('authorized'); sessionStorage.removeItem(WS_TOKEN_KEY); setAuthorized(false) }} 
        />
      </NotificationProvider>
    </BrowserRouter>
  )
}
