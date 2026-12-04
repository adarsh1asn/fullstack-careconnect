/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

const FamilyPortal = () => {
    const navigate = useNavigate();
    const [linkedUser, setLinkedUser] = useState(null);
    const [vitals, setVitals] = useState([]);
    const [requests, setRequests] = useState([]);
    const [linkEmail, setLinkEmail] = useState("");
    const [status, setStatus] = useState({ type: "", msg: "" });

    useEffect(() => {
        fetchLinkedData();
    }, []);

    const fetchLinkedData = async () => {
        try {
            const res = await API.get("/auth/linked-user"); // Need to implement this endpoint
            if (res.data.user) {
                setLinkedUser(res.data.user);
                // Fetch their data
                const [vRes, rRes] = await Promise.all([
                    API.get(`/vitals/history/${res.data.user.id}`), // Need to support this or unified
                    API.get(`/requests/user/${res.data.user.id}`)
                ]);
                setVitals(vRes.data);
                setRequests(rRes.data);
            }
        } catch (err) {
            console.error("Error fetching family data:", err);
        }
    };

    const handleLink = async (e) => {
        e.preventDefault();
        setStatus({ type: "loading", msg: "Linking account..." });
        try {
            await API.post("/auth/link-elderly", { email: linkEmail });
            setStatus({ type: "success", msg: "Account linked successfully!" });
            fetchLinkedData();
        } catch (err) {
            setStatus({ type: "error", msg: err.response?.data?.msg || "Linking failed" });
        }
    };

    return (
        <div className="fp-container">
            <style>{`
                .fp-container { min-height: 100vh; background: #020617; color: #f1f5f9; padding: 40px; font-family: Inter, sans-serif; }
                .fp-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; }
                .fp-title { font-size: 32px; font-weight: 900; background: linear-gradient(to right, #60a5fa, #34d399); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
                .fp-card { background: rgba(30, 41, 59, 0.4); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.1); border-radius: 24px; padding: 32px; }
                .fp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 32px; }
                
                .link-form { max-width: 500px; margin: 0 auto; text-align: center; }
                input { background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 14px 20px; color: #fff; width: 100%; margin-bottom: 16px; font-size: 16px; }
                .btn-primary { background: #3b82f6; color: #fff; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 700; cursor: pointer; width: 100%; transition: 0.2s; }
                .btn-primary:hover { background: #2563eb; transform: translateY(-1px); }
                
                .vital-pill { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 16px; padding: 20px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }
                .req-item { border-left: 4px solid #3b82f6; background: rgba(59, 130, 246, 0.05); padding: 16px; border-radius: 0 12px 12px 0; margin-bottom: 12px; }
                
                .status-badge { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; text-transform: uppercase; }
                .status-open { background: #f59e0b22; color: #fbbf24; }
                .status-completed { background: #22c55e22; color: #4ade80; }
                
                .btn-back { background: transparent; border: 1px solid rgba(255,255,255,0.2); color: #fff; padding: 8px 16px; border-radius: 10px; cursor: pointer; }
            `}</style>

            <header className="fp-header">
                <h1 className="fp-title">Family Care Portal</h1>
                <button className="btn-back" onClick={() => navigate("/dashboard")}>← Back</button>
            </header>

            {!linkedUser ? (
                <div className="fp-card link-form">
                    <div style={{ fontSize: 60, marginBottom: 20 }}>🤝</div>
                    <h2>Link a Family Member</h2>
                    <p style={{ color: "#94a3b8", marginBottom: 24 }}>Enter the email address of the elderly user you wish to monitor.</p>
                    {status.msg && <p style={{ color: status.type === "error" ? "#f87171" : "#4ade80", marginBottom: 16 }}>{status.msg}</p>}
                    <form onSubmit={handleLink}>
                        <input type="email" placeholder="elderly@example.com" value={linkEmail} onChange={e => setLinkEmail(e.target.value)} required />
                        <button type="submit" className="btn-primary">Connect Account</button>
                    </form>
                </div>
            ) : (
                <>
                    <div className="fp-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                            <p style={{ fontSize: 13, textTransform: "uppercase", color: "#64748b", fontWeight: 800 }}>Monitoring Account</p>
                            <h2 style={{ fontSize: 24, fontWeight: 900 }}>{linkedUser.name}</h2>
                            <p style={{ color: "#94a3b8" }}>{linkedUser.email} • {linkedUser.location || "Location not set"}</p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, color: "#4ade80", fontWeight: 700 }}>● Live Connection Active</div>
                            <button className="btn-back" style={{ marginTop: 12, fontSize: 12 }} onClick={() => setLinkedUser(null)}>Link Different Account</button>
                        </div>
                    </div>

                    <div className="fp-grid">
                        <section>
                            <h3 style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>📊 Recent Health Vitals</h3>
                            {vitals.length === 0 ? <p className="fp-card">No health data available yet.</p> : vitals.slice(0, 5).map(v => (
                                <div key={v.id} className="vital-pill">
                                    <div>
                                        <div style={{ display: "flex", gap: 12 }}>
                                            <span style={{ fontWeight: 800 }}>❤️ {v.heart_rate} bpm</span>
                                            <span style={{ fontWeight: 800, color: "#60a5fa" }}>🩸 {v.bp_systolic}/{v.bp_diastolic}</span>
                                        </div>
                                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{new Date(v.created_at).toLocaleString()}</div>
                                    </div>
                                    <div style={{ fontSize: 12, fontWeight: 700, padding: "4px 12px", borderRadius: 20, background: v.mood > 5 ? "#22c55e11" : "#ef444411", color: v.mood > 5 ? "#4ade80" : "#f87171" }}>
                                        Mood: {v.mood}/10
                                    </div>
                                </div>
                            ))}
                        </section>

                        <section>
                            <h3 style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>📋 Help Requests Activity</h3>
                            {requests.length === 0 ? <p className="fp-card">No recent requests.</p> : requests.slice(0, 5).map(r => (
                                <div key={r.id} className="req-item">
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                        <strong style={{ fontSize: 15 }}>{r.title}</strong>
                                        <span className={`status-badge status-${r.status}`}>{r.status}</span>
                                    </div>
                                    <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>{r.category} • Urgency: {r.urgency}</p>
                                    <p style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Requested: {new Date(r.created_at).toLocaleDateString()}</p>
                                </div>
                            ))}
                        </section>
                    </div>
                </>
            )}
        </div>
    );
};

export default FamilyPortal;
