import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Globe,
  History,
  AlertTriangle,
  Zap,
  LogOut,
  User
} from "lucide-react";
import confetti from "canvas-confetti";
import "./App.css";

// Components
import LoadingScreen from "./components/LoadingScreen";
import Auth from "./components/Auth";

// New Dynamic Circular Score Meter
const CircularProgress = ({ score }) => {
  const radius = 100;
  const stroke = 8;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let color = "var(--low)"; // High score = secure = Green
  if (score < 50) color = "var(--high)";
  else if (score < 90) color = "var(--medium)";

  return (
    <div className="score-container">
      <svg
        height="100%"
        width="100%"
        viewBox="0 0 200 200"
        className="circular-chart"
      >
        <circle
          className="circle-bg"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx="100"
          cy="100"
        />
        <circle
          className="circle"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference + " " + circumference}
          style={{ strokeDashoffset }}
          r={normalizedRadius}
          cx="100"
          cy="100"
        />
        <text
          x="100" y="115"
          className="percentage"
          style={{ textShadow: `0 0 20px ${color}` }}
        >
          {score}
        </text>
      </svg>
    </div>
  );
};

const CustomCursor = () => {
  const [position, setPosition] = useState({ x: -100, y: -100 });
  const [isPointer, setIsPointer] = useState(false);

  useEffect(() => {
    const moveCursor = (e) => {
      setPosition({ x: e.clientX, y: e.clientY });
      const target = e.target;
      setIsPointer(window.getComputedStyle(target).cursor === "pointer");
    };
    window.addEventListener("mousemove", moveCursor);
    return () => window.removeEventListener("mousemove", moveCursor);
  }, []);

  return (
    <>
      <div
        className="custom-cursor"
        style={{
          transform: `translate(${position.x - 4}px, ${position.y - 4}px) scale(${isPointer ? 2.5 : 1})`,
          opacity: position.x === -100 ? 0 : 1
        }}
      />
      <div
        className="custom-cursor-follower"
        style={{
          transform: `translate(${position.x - 20}px, ${position.y - 20}px) scale(${isPointer ? 1.5 : 1})`,
          opacity: position.x === -100 ? 0 : 1
        }}
      >
        <div className="cursor-inner-ring" />
      </div>
    </>
  );
};

const API_URL = "http://localhost:5000";

function App() {
  // Application State
  const [isInitializing, setIsInitializing] = useState(true);
  const [user, setUser] = useState(null);
  const [url, setUrl] = useState("");
  const [results, setResults] = useState([]);
  const [score, setScore] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState("");

  // 3D Tilt State and Background Orb State
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitializing(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  const handleMouse = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    setRotate({
      y: (event.clientX - centerX) / 40,
      x: (centerY - event.clientY) / 40
    });
    setMousePos({ x: event.clientX, y: event.clientY });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
  };

  const scanWebsite = async () => {
    if (!url) return;
    setIsLoading(true);
    setScore(null);
    setResults([]);
    setError("");
    try {
      const res = await fetch(`${API_URL}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });
      const data = await res.json();

      if (res.ok) {
        setResults(data.vulnerabilities || []);
        setScore(data.score);

        if (data.score >= 90) {
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#00f2fe', '#4facfe', '#f093fb']
          });
        }
      } else {
        setError(data.error || "Registry communication failed");
      }
    } catch (err) {
      console.error(err);
      setError("Nexus Engine unreachable. Check status.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/results`);
      const data = await res.json();
      setHistory(data);
      setShowHistory(!showHistory);
    } catch (err) {
      console.error(err);
    }
  };

  const logout = () => {
    setUser(null);
    setScore(null);
    setResults([]);
  };

  if (isInitializing) {
    return <LoadingScreen />;
  }

  // Calculate subtle background shifts based on mouse pos
  const shiftX = mousePos.x / 50;
  const shiftY = mousePos.y / 50;

  return (
    <div className="app-container" onMouseMove={handleMouse}>
      <CustomCursor />

      {/* Interactive Mesh Background Orbs */}
      <div className="mesh-bg">
        <motion.div
          className="mesh-blob blob-1"
          animate={{ x: shiftX, y: shiftY }}
          transition={{ type: "spring", stiffness: 50, damping: 20 }}
        />
        <motion.div
          className="mesh-blob blob-2"
          animate={{ x: -shiftX * 1.5, y: -shiftY * 1.5 }}
          transition={{ type: "spring", stiffness: 40, damping: 15 }}
        />
        <motion.div
          className="mesh-blob blob-3"
          animate={{ x: shiftX, y: -shiftY }}
          transition={{ type: "spring", stiffness: 60, damping: 25 }}
        />
      </div>

      <AnimatePresence mode="wait">
        {!user ? (
          <Auth onLogin={setUser} key="auth" />
        ) : (
          <motion.main
            key="dashboard"
            className="app-viewport"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            {/* New Holographic Border Wrapper */}
            <motion.div
              className="holographic-wrapper"
              onMouseLeave={handleMouseLeave}
              style={{
                transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`
              }}
            >
              <div className="glass-canvas">
                {/* Profile Bar */}
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "3rem",
                  padding: "0 0.5rem"
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <div style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "12px",
                      background: "rgba(255,255,255,0.05)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid var(--glass-border)"
                    }}>
                      <User size={20} color="var(--primary)" />
                    </div>
                    <div>
                      <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Operator</p>
                      <p style={{ fontWeight: 600 }}>{user.username}</p>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    style={{
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.2)",
                      color: "var(--high)",
                      padding: "0.5rem 1rem",
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      fontSize: "0.9rem",
                      cursor: "pointer",
                      transition: "all 0.3s ease"
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = "rgba(239, 68, 68, 0.2)";
                      e.currentTarget.style.transform = "scale(1.05)";
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)";
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <h1 className="hero-title glitch-text" data-text="Nexus Shield">Nexus Shield</h1>
                  <p className="hero-subtitle">Advanced Security Protocol & Audit Engine</p>
                </motion.div>

                <div className="input-group">
                  <Globe className="text-secondary" size={24} style={{ margin: 'auto 0 auto 1rem' }} />
                  <input
                    type="text"
                    placeholder="Deploy scan URL (e.g., example.com)"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && scanWebsite()}
                  />
                  <button
                    className="glow-button"
                    onClick={scanWebsite}
                    disabled={isLoading}
                  >
                    {isLoading ? <Zap className="animate-spin" /> : "Execute Mission"}
                  </button>
                  {/* Dynamic Laser sweeping across input when loading */}
                  {isLoading && <div className="laser-scan"></div>}
                </div>

                {error && (
                  <div style={{ color: "var(--high)", textAlign: "center", marginBottom: "1rem" }}>
                    {error}
                  </div>
                )}

                <AnimatePresence>
                  {score !== null && !isLoading && (
                    <motion.div
                      key="score-meter"
                      initial={{ opacity: 0, scale: 0.3, rotate: -45 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      transition={{ type: "spring", stiffness: 60 }}
                    >
                      <CircularProgress score={score} />
                      <p style={{ textAlign: "center", color: 'var(--text-muted)', textTransform: "uppercase", letterSpacing: "2px", fontWeight: "600", fontSize: "0.9rem" }}>Core Integrity</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="results-container">
                  {results.length > 0 && (
                    <h2 className="section-label">
                      <AlertTriangle size={24} color="var(--medium)" />
                      Detected Anomalies ({results.length})
                    </h2>
                  )}

                  <motion.div className="results-grid">
                    <AnimatePresence>
                      {results.map((r, i) => (
                        <motion.div
                          key={i}
                          className="vuln-card"
                          initial={{ opacity: 0, rotateY: 90, z: -100 }}
                          animate={{ opacity: 1, rotateY: 0, z: 0 }}
                          transition={{ delay: i * 0.15, type: "spring", stiffness: 70 }}
                        >
                          <div className={`vuln-severity ${r[1].toLowerCase() === "high" ? "high-sev" : r[1].toLowerCase() === "medium" ? "medium-sev" : "low-sev"}`}>
                            {r[1]} Threat
                          </div>
                          <h3 className="card-title">{r[0]}</h3>
                          <div className="vuln-icon-bg">
                            {r[1].toLowerCase() === "high" ? <ShieldX size={80} color="var(--high)" /> : r[1].toLowerCase() === "medium" ? <ShieldAlert size={80} color="var(--medium)" /> : <ShieldCheck size={80} color="var(--low)" />}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </div>

                <button className="glow-button history-btn-premium" onClick={loadHistory}>
                  <History size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                  {showHistory ? "Seal Archival Logs" : "Access Threat Archive"}
                </button>

                <AnimatePresence>
                  {showHistory && (
                    <motion.div
                      className="history-list"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                    >
                      {history.map((h, i) => (
                        <motion.div
                          key={h.id}
                          className="history-card"
                          initial={{ x: -20, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: i * 0.05 }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                            <Globe size={16} className="text-secondary" />
                            <span style={{ fontWeight: 500 }}>{h.url}</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                            <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>{h.vulnerability}</span>
                            <span className={`vuln-severity ${h.severity.toLowerCase() === "high" ? "high-sev" : h.severity.toLowerCase() === "medium" ? "medium-sev" : "low-sev"}`} style={{ margin: 0 }}>
                              {h.severity}
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
