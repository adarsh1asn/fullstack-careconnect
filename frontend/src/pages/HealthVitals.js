/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

const HealthVitals = () => {
    const navigate = useNavigate();
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({
        heart_rate: "",
        bp_systolic: "",
        bp_diastolic: "",
        mood: "7",
        activity: "low",
        notes: ""
    });
    const [status, setStatus] = useState({ type: "", msg: "" });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [hRes, sRes] = await Promise.all([
                API.get("/vitals/history"),
                API.get("/vitals/stats")
            ]);
            setHistory(hRes.data);
            setStats(sRes.data);
        } catch (err) {
            console.error("Error fetching vitals:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ type: "loading", msg: "Updating health record..." });
        try {
            const res = await API.post("/vitals/log", {
                ...form,
                heart_rate: parseInt(form.heart_rate),
                bp_systolic: parseInt(form.bp_systolic),
                bp_diastolic: parseInt(form.bp_diastolic),
                mood: parseInt(form.mood)
            });
            setStatus({ type: "success", msg: res.data.msg });
            fetchData();
            if (res.data.alerts && res.data.alerts.length > 0) {
                alert(res.data.alerts.join("\n"));
            }
        } catch (err) {
            setStatus({ type: "error", msg: err.response?.data?.msg || "Update failed" });
        }
    };

    const renderChart = (data, key, color, label, min, max) => {
        if (!data || data.length < 2) return null;
        const width = 800;
        const height = 200;
        const padding = 40;

        const vals = data.map(d => d[key]);
        const vMin = Math.min(...vals, min) - 10;
        const vMax = Math.max(...vals, max) + 10;
        const vRange = vMax - vMin;

        const points = data.map((d, i) => {
            const x = (i / (data.length - 1)) * (width - padding * 2) + padding;
            const y = height - padding - ((d[key] - vMin) / vRange) * (height - padding * 2);
            return `${x},${y}`;
        }).join(" ");

        return (
            <div className="chart-box">
                <h4>{label}</h4>
                <svg viewBox={`0 0 ${width} ${height}`} className="vital-svg">
                    <defs>
                        <linearGradient id={`grad-${key}`} x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.3 }} />
                            <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
                        </linearGradient>
                    </defs>
                    <polyline fill={`url(#grad-${key})`} points={`${padding},${height - padding} ${points} ${width - padding},${height - padding}`} />
                    <polyline fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" points={points} style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
                    {data.map((d, i) => {
                        const x = (i / (data.length - 1)) * (width - padding * 2) + padding;
                        const y = height - padding - ((d[key] - vMin) / vRange) * (height - padding * 2);
                        return (
                            <g key={i} className="chart-point">
                                <circle cx={x} cy={y} r="6" fill={color} />
                                <text x={x} y={y - 12} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">{Math.round(d[key])}</text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        );
    };

    return (
        <div className="hv-container">
            <style>{`
                .hv-container { min-height: 100vh; background: #020617; color: #f1f5f9; padding: 40px; font-family: Inter, system-ui, sans-serif; }
                .hv-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; }
                .hv-title { font-size: 32px; font-weight: 900; letter-spacing: -1px; background: linear-gradient(to right, #60a5fa, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
                .hv-grid { display: grid; grid-template-columns: 1fr 2fr; gap: 40px; }
                .hv-card { background: rgba(30, 41, 59, 0.4); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.1); border-radius: 24px; padding: 32px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); height: fit-content; }
                .hv-subtitle { font-size: 18px; font-weight: 800; margin-bottom: 24px; color: #cbd5e1; text-transform: uppercase; letter-spacing: 1px; }
                
                .form-group { margin-bottom: 20px; }
                label { display: block; font-size: 13px; font-weight: 700; color: #cbd5e1; margin-bottom: 8px; text-transform: uppercase; }
                .hv-container input:not([type="range"]), .hv-container select, .hv-container textarea { width: 100%; background: rgba(15, 23, 42, 0.6) !important; border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; padding: 12px 16px; color: #ffffff !important; font-size: 15px; transition: all 0.2s; }
                .hv-container input:-webkit-autofill, .hv-container input:-webkit-autofill:focus { -webkit-box-shadow: 0 0 0 1000px rgba(15, 23, 42, 0.9) inset !important; -webkit-text-fill-color: #ffffff !important; transition: background-color 5000s ease-in-out 0s; }
                input[type="range"] { -webkit-appearance: none; width: 100%; background: transparent; margin: 10px 0; border: none; padding: 0; outline: none; box-shadow: none; }
                input[type="range"]::-webkit-slider-runnable-track { width: 100%; height: 8px; background: rgba(255,255,255,0.3); border-radius: 4px; }
                input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; height: 26px; width: 26px; border-radius: 50%; background: #60a5fa; cursor: pointer; margin-top: -9px; box-shadow: 0 0 12px rgba(96,165,250,0.6); border: 2px solid #fff; }
                input[type="range"]:focus::-webkit-slider-thumb { background: #3b82f6; box-shadow: 0 0 15px rgba(59,130,246,0.8); }
                option { background: #0f172a; color: #fff; }
                .hv-container input:not([type="range"]):focus, .hv-container select:focus, .hv-container textarea:focus { border-color: #3b82f6 !important; background: rgba(15, 23, 42, 0.95) !important; color: #ffffff !important; outline: none; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1) !important; }
                
                .btn-submit { width: 100%; padding: 16px; border-radius: 12px; border: none; background: linear-gradient(135deg, #2563eb, #7c3aed); color: #fff; font-weight: 800; font-size: 16px; cursor: pointer; transition: all 0.3s; margin-top: 10px; }
                .btn-submit:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(37, 99, 235, 0.3); filter: brightness(1.1); }
                
                .chart-box { margin-bottom: 30px; }
                .vital-svg { width: 100%; height: auto; overflow: visible; }
                .chart-point text { opacity: 0; transition: opacity 0.2s; }
                .chart-point:hover text { opacity: 1; }
                
                .history-list { display: flex; flex-direction: column; gap: 12px; max-height: 400px; overflow-y: auto; scrollbar-width: thin; }
                .history-item { display: flex; justify-content: space-between; align-items: center; padding: 16px; background: rgba(255,255,255,0.03); border-radius: 16px; border: 1px solid rgba(255,255,255,0.05); }
                .val-row { display: flex; gap: 16px; align-items: center; }
                .val-tag { font-size: 14px; font-weight: 800; }
                .mood-tag { padding: 4px 10px; border-radius: 20px; font-size: 11px; }

                .status-msg { padding: 12px; border-radius: 12px; margin-bottom: 20px; font-size: 14px; font-weight: 600; text-align: center; }
                .status-msg.success { background: rgba(34, 197, 94, 0.1); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.2); }
                .status-msg.error { background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.2); }
                .status-msg.loading { color: #60a5fa; }
                
                .btn-back { background: rgba(255,255,255,0.15); color: #fff; border: 1.5px solid rgba(255,255,255,0.4); padding: 12px 24px; border-radius: 12px; font-weight: 800; cursor: pointer; transition: all 0.2s; font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                .btn-back:hover { background: rgba(255,255,255,0.25); border-color: rgba(255,255,255,0.6); transform: translateY(-2px); }
            `}</style>

            <header className="hv-header">
                <div>
                    <h1 className="hv-title">Health Command Center</h1>
                    <p style={{ color: "#cbd5e1", marginTop: 4 }}>Monitor your vitals and daily wellness</p>
                </div>
                <button className="btn-back" onClick={() => navigate("/dashboard")}>← Back to Dashboard</button>
            </header>

            <div className="hv-grid">
                <div className="hv-col">
                    <div className="hv-card">
                        <h2 className="hv-subtitle">Log Vitals</h2>
                        {status.msg && <div className={`status-msg ${status.type}`}>{status.msg}</div>}
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Heart Rate (BPM)</label>
                                <input type="number" placeholder="e.g. 72" value={form.heart_rate} onChange={e => setForm({ ...form, heart_rate: e.target.value })} required min="40" max="220" />
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                                <div className="form-group">
                                    <label>BP Systolic</label>
                                    <input type="number" placeholder="120" value={form.bp_systolic} onChange={e => setForm({ ...form, bp_systolic: e.target.value })} required min="70" max="250" />
                                </div>
                                <div className="form-group">
                                    <label>BP Diastolic</label>
                                    <input type="number" placeholder="80" value={form.bp_diastolic} onChange={e => setForm({ ...form, bp_diastolic: e.target.value })} required min="40" max="150" />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>How is your mood today? (1-10)</label>
                                <input type="range" min="1" max="10" value={form.mood} onChange={e => setForm({ ...form, mood: e.target.value })} />
                                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 14, color: "#f8fafc", fontWeight: 700 }}>
                                    <span>Low (1)</span>
                                    <span>Current: {form.mood}</span>
                                    <span>Great (10)</span>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Activity Level</label>
                                <select value={form.activity} onChange={e => setForm({ ...form, activity: e.target.value })}>
                                    <option value="sedentary">Sedentary (Low)</option>
                                    <option value="light">Light Activity</option>
                                    <option value="moderate">Moderate Exercise</option>
                                    <option value="active">Very Active</option>
                                </select>
                            </div>
                            <button type="submit" className="btn-submit">Submit Daily Record</button>
                        </form>
                    </div>

                    <div className="hv-card" style={{ marginTop: 24 }}>
                        <h2 className="hv-subtitle">Recent History</h2>
                        <div className="history-list">
                            {history.length === 0 ? <p style={{ color: "#94a3b8" }}>No records yet.</p> : history.map(h => (
                                <div key={h.id} className="history-item">
                                    <div>
                                        <div className="val-row">
                                            <span className="val-tag" style={{ color: "#f87171" }}>❤️ {h.heart_rate}</span>
                                            <span className="val-tag" style={{ color: "#60a5fa" }}>🩸 {h.bp_systolic}/{h.bp_diastolic}</span>
                                        </div>
                                        <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>{new Date(h.created_at).toLocaleString()}</div>
                                    </div>
                                    <div className="mood-tag" style={{ background: h.mood > 7 ? "#22c55e22" : h.mood > 4 ? "#f59e0b22" : "#ef444422", color: h.mood > 7 ? "#4ade80" : h.mood > 4 ? "#fbbf24" : "#f87171", border: "1px solid currentColor" }}>
                                        Mood: {h.mood}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="hv-col">
                    <div className="hv-card" style={{ height: "100%", minHeight: "500px", display: "flex", flexDirection: "column" }}>
                        <h2 className="hv-subtitle">Health Trends (Last 14 Logs)</h2>
                        <div style={{ flex: 1 }}>
                            {loading ? (
                                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", color: "#cbd5e1" }}>
                                    <p>Analyzing health history...</p>
                                </div>
                            ) : stats.length >= 2 ? (
                                <>
                                    {renderChart(stats, "avg_sys", "#60a5fa", "Systolic Blood Pressure (mmHg)", 90, 160)}
                                    {renderChart(stats, "avg_hr", "#fb7185", "Heart Rate (BPM)", 60, 100)}
                                    {renderChart(stats, "avg_mood", "#fbbf24", "Wellness Score (Mood)", 1, 10)}
                                </>
                            ) : (
                                <div style={{ textAlign: "center", padding: "80px 40px", color: "#cbd5e1", margin: "auto" }}>
                                    <div style={{ fontSize: 60, marginBottom: 24, filter: "grayscale(1) opacity(0.8)" }}>📈</div>
                                    <h3 style={{ color: "#f8fafc", fontSize: 20, marginBottom: 12 }}>Unlock Health Insights</h3>
                                    <p style={{ lineHeight: "1.6", maxWidth: "400px", margin: "0 auto" }}>
                                        We need at least <strong>2 days of records</strong> to start plotting your health trends.
                                        Keep logging your vitals daily to see patterns and receive automated wellness alerts.
                                    </p>
                                    <div style={{ marginTop: 32, padding: "12px 20px", background: "rgba(59, 130, 246, 0.1)", borderRadius: "12px", border: "1px solid rgba(59, 130, 246, 0.2)", color: "#60a5fa", fontSize: 13, fontWeight: 600, display: "inline-block" }}>
                                        Current Logs: {stats.length} / 2
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HealthVitals;