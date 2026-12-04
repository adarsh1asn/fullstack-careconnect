/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api.js";
import { AuthContext } from "../context/AuthContext.js";
import { io } from "socket.io-client";

var e = React.createElement;

/* ── Inject scoped CSS once ── */
var _ok = false;
function injectCSS() {
  if (_ok) return; _ok = true;
  var s = document.createElement("style"); s.id = "ad-css";
  s.innerHTML = `
  .ad,.ad *{box-sizing:border-box;margin:0;padding:0;font-family:'Segoe UI',Inter,system-ui,sans-serif}
  .ad{display:flex;flex-direction:column;height:100vh;overflow:hidden;
    background: radial-gradient(circle at 50% 50%, #0f172a 0%, #020617 100%);
    color:#f1f5f9; font-size: 16px;}

  /* TOPBAR - PREMIUM GLASS */
  .ad-top{flex-shrink:0;height:72px;display:flex;align-items:center;justify-content:space-between;
    padding:0 32px;background: rgba(15, 23, 42, 0.7);
    backdrop-filter: blur(20px);
    border-bottom: 2px solid rgba(59, 130, 246, 0.2);
    position:relative;z-index:100; box-shadow: 0 4px 30px rgba(0,0,0,0.5)}
  .ad-title{font-size:18px;font-weight:900;color:#fff;display:flex;align-items:center;gap:10px;letter-spacing:-.5px;
    text-transform: uppercase;}
  .ad-tabs{display:flex;gap:8px;flex-wrap:wrap}
  .ad-tab{padding:10px 18px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:transparent;
    color:rgba(255,255,255,.6);font-size:13px;font-weight:700;cursor:pointer;transition:all .2s;font-family:inherit}
  .ad-tab:hover{background:rgba(255,255,255,.08);color:#fff}
  .ad-tab.on{background:rgba(37, 99, 235, 0.2);border-color:#3b82f6;color:#60a5fa;box-shadow:0 0 15px rgba(37,99,235,0.15)}
  .ad-logout{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);color:#fff;
    padding:8px 18px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;
    font-family:inherit;transition:all .2s}
  .ad-logout:hover{background:rgba(255,255,255,.12)}

  /* BODY */
  .ad-body{flex:1;overflow-y:auto;padding:32px 36px 60px;scrollbar-width:thin;scrollbar-color:#334155 transparent}

  /* STATS GRID - NEON GLASS */
  .ad-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:24px;margin-bottom:40px}
  .ad-sc{background: rgba(30, 41, 59, 0.4); backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.1); border-radius:32px; padding:32px 28px;
    display:flex;flex-direction:column;gap:12px; box-shadow: 0 20px 50px rgba(0,0,0,0.3);
    transition:all .4s cubic-bezier(0.175, 0.885, 0.32, 1.275); position:relative; overflow:hidden}
  .ad-sc::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg, transparent, rgba(59, 130, 246, 0.5), transparent)}
  .ad-sc:hover{transform:translateY(-10px) scale(1.02);border-color:rgba(59, 130, 246, 0.6);background:rgba(30, 41, 59, 0.7)}
  .ad-sc-top{display:flex;align-items:center;justify-content:space-between}
  .ad-sc-ico{font-size:28px; filter: drop-shadow(0 0 8px rgba(255,255,255,0.2))}
  .ad-sc-badge{font-size:9px;font-weight:900;padding:4px 10px;border-radius:20px;text-transform:uppercase;letter-spacing:1px}
  .ad-sc-val{font-size:40px;font-weight:900;line-height:1; letter-spacing: -1px;}
  .ad-sc-lbl{font-size:11px;color:#94a3b8;font-weight:800;text-transform: uppercase; letter-spacing:1px}

  /* REQUEST STATUS ROW */
  .ad-req-row{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:32px}
  .ad-req-card{background: rgba(30, 41, 59, 0.3); border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius:20px;padding:20px 24px;box-shadow: 0 4px 12px rgba(0,0,0,0.1)}
  .ad-req-card-top{display:flex;align-items:center;gap:10px;margin-bottom:12px}
  .ad-req-card-ico{font-size:20px}
  .ad-req-card-lbl{font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:1px}
  .ad-req-card-val{font-size:36px;font-weight:900;color:#f1f5f9}
  .ad-req-card-bar{height:6px;background:rgba(255,255,255,0.05);border-radius:10px;margin-top:14px;overflow:hidden}
  .ad-req-card-fill{height:100%;border-radius:10px;transition:width 1s cubic-bezier(0.22, 1, 0.36, 1)}

  /* SECTION */
  .ad-sec{background: rgba(30, 41, 59, 0.3); border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius:24px;padding:32px;margin-bottom:28px;box-shadow:0 4px 20px rgba(0,0,0,0.1)}
  .ad-sec-hdr{font-size:18px;font-weight:900;color:#f1f5f9;margin-bottom:24px;display:flex;align-items:center;gap:12px;
    padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.05)}
  .ad-sec-badge{margin-left:auto;background:rgba(37, 99, 235, 0.1);color:#60a5fa;font-size:11px;font-weight:800;
    padding:4px 14px;border-radius:20px;border:1px solid rgba(37, 99, 235, 0.3)}

  /* DARK TABLE */
  .ad-table{width:100%;border-collapse:collapse}
  .ad-table th{text-align:left;font-size:10px;font-weight:900;color:#64748b;text-transform:uppercase;
    letter-spacing:1px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.05);background:rgba(0,0,0,0.1)}
  .ad-table td{padding:14px 16px;border-bottom:1px solid rgba(255,255,255,0.03);font-size:13px;color:#cbd5e1;vertical-align:middle}
  .ad-table tr:hover td{background:rgba(255,255,255,0.02)}
  .ad-table tr:last-child td{border-bottom:none}

  /* BADGES */
  .ad-role{padding:4px 12px;border-radius:20px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:1px}
  .ad-role.volunteer{background:rgba(37, 99, 235, 0.15);color:#60a5fa;border:1px solid rgba(37, 99, 235, 0.3)}
  .ad-role.elderly{background:rgba(34, 197, 94, 0.15);color:#4ade80;border:1px solid rgba(34, 197, 94, 0.3)}
  .ad-role.admin{background:rgba(168, 85, 247, 0.15);color:#c084fc;border:1px solid rgba(168, 85, 247, 0.3)}

  .ad-status{padding:4px 12px;border-radius:20px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap}
  .ad-status.open{background:rgba(234, 179, 8, 0.15);color:#facc15;border:1px solid rgba(234, 179, 8, 0.3)}
  .ad-status.in-progress{background:rgba(37, 99, 235, 0.15);color:#60a5fa;border:1px solid rgba(37, 99, 235, 0.3)}
  .ad-status.delivered{background:rgba(168, 85, 247, 0.15);color:#c084fc;border:1px solid rgba(168, 85, 247, 0.3)}
  .ad-status.completed{background:rgba(34, 197, 94, 0.15);color:#4ade80;border:1px solid rgba(34, 197, 94, 0.3)}
  .ad-status.resolved{background:rgba(148, 163, 184, 0.15);color:#94a3b8;border:1px solid rgba(148, 163, 184, 0.3)}

  /* ACTION BUTTONS */
  .ad-btn{padding:6px 14px;border-radius:10px;border:none;font-size:12px;font-weight:800;
    cursor:pointer;font-family:inherit;transition:all .2s;white-space:nowrap}
  .ad-btn:hover{filter: brightness(1.2); transform: translateY(-1px)}
  .ad-btn.grn{background:linear-gradient(135deg, #16a34a, #22c55e);color:#fff}
  .ad-btn.red{background:linear-gradient(135deg, #dc2626, #ef4444);color:#fff}
  .ad-btn.blue{background:linear-gradient(135deg, #1d4ed8, #3b82f6);color:#fff}
  .ad-btn.gray{background:rgba(255,255,255,0.1);color:#94a3b8;border:1px solid rgba(255,255,255,0.05)}

  /* SOS COMMAND SECTION */
  .ad-sos-card{background:rgba(220, 38, 38, 0.08);border:1px solid rgba(220, 38, 38, 0.3);border-radius:18px;
    padding:20px 24px;margin-bottom:16px;display:flex;align-items:flex-start;gap:20px; transition: all .3s}
  .ad-sos-card:hover{background:rgba(220, 38, 38, 0.12); border-color: rgba(220, 38, 38, 0.5)}
  .ad-sos-dot{width:12px;height:12px;background:#ef4444;border-radius:50%;
    flex-shrink:0;margin-top:6px;box-shadow: 0 0 15px #ef4444; animation:adPulse 1.2s infinite}
  @keyframes adPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(1.8)}}
  .ad-sos-card.active-pulse{box-shadow: 0 0 20px rgba(239, 68, 68, 0.3); border-color: rgba(239, 68, 68, 0.6); background: rgba(239, 68, 68, 0.1)}
  .ad-sos-msg{font-size:18px;font-weight:900;color:#f87171;margin-bottom:8px}
  .ad-sos-meta{font-size:14px;color:#cbd5e1;margin-bottom:6px;display:flex;align-items:center;gap:10px}
  
  /* ANALYTICS CHART MOCKUP */
  .ad-chart-container{display:grid;grid-template-columns:2fr 1fr;gap:24px;margin-bottom:32px}
  .ad-chart-box{background:rgba(15, 23, 42, 0.4);border:1px solid rgba(59, 130, 246, 0.2);
    border-radius:24px;padding:28px;height:320px;display:flex;flex-direction:column}
  .ad-chart-header{font-size:16px;font-weight:900;margin-bottom:20px;color:#94a3b8;display:flex;align-items:center;gap:10px}
  .ad-chart-body{flex:1;display:flex;align-items:flex-end;gap:12px;padding-top:10px}
  .ad-chart-bar-wrap{flex:1;display:flex;flex-direction:column;align-items:center;gap:10px;height:100%}
  .ad-chart-bar{width:100%;background:linear-gradient(to top, #1e3a8a, #3b82f6);border-radius:8px 8px 0 0;
    transition:height 1.5s cubic-bezier(0.34, 1.56, 0.64, 1);box-shadow: 0 0 20px rgba(59,130,246,0.3)}
  .ad-chart-label{font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase}
  
  .ad-line-svg{width:100%;height:100%;overflow:visible}
  .ad-line-path{fill:none;stroke:#60a5fa;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;
    filter: drop-shadow(0 0 8px #60a5fa); stroke-dasharray: 1000; stroke-dashoffset: 1000; animation: adDraw 3s forwards}
  @keyframes adDraw { to { stroke-dashoffset: 0 } }

  /* LEADERBOARD HQ */
  .ad-lb-row{display:flex;align-items:center;gap:16px;padding:14px 20px;
    border-radius:16px;background:rgba(255,255,255,0.03);margin-bottom:12px;border:1px solid rgba(255,255,255,0.05);
    transition: all .2s}
  .ad-lb-row:hover{background:rgba(255,255,255,0.06); border-color:rgba(255,255,255,0.1)}
  .ad-lb-rank{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;
    justify-content:center;font-size:16px;font-weight:900;flex-shrink:0; background: rgba(0,0,0,0.2)}
  .ad-lb-name{font-size:15px;font-weight:800;color:#f1f5f9}
  .ad-lb-meta{font-size:12px;color:#64748b;margin-top:4px}

  .ad-empty{text-align:center;padding:60px;color:#475569;font-size:15px; font-weight:700}
  .ad-loading{display:flex;align-items:center;justify-content:center;height:300px;
    color:#60a5fa;font-size:16px;font-weight:800;gap:12px; text-transform: uppercase; letter-spacing: 2px}
  `;
  document.head.appendChild(s);
}

/* ── Avatar helper ── */
function av(name, size) {
  var COLS = ["#4f46e5","#7c3aed","#059669","#dc2626","#d97706","#0891b2","#db2777"];
  var nm   = name || "?";
  var bg   = COLS[nm.charCodeAt(0) % COLS.length];
  var ini  = nm.trim().split(" ").slice(0,2).map(function(w){return(w[0]||"").toUpperCase();}).join("")||"?";
  return e("div",{style:{width:size,height:size,borderRadius:"50%",background:bg,color:"#fff",
    display:"flex",alignItems:"center",justifyContent:"center",
    fontSize:Math.round(size*.38),fontWeight:700,flexShrink:0,userSelect:"none"}}, ini);
}

/* ════════════════════════════════════════════════════════════ */
function AdminDashboard() {
  injectCSS();
  var authCtx  = useContext(AuthContext);
  var navigate = useNavigate();

  var [tab,     setTab]     = useState("overview");
  var [stats,   setStats]   = useState(null);
  var [users,   setUsers]   = useState([]);
  var [vols,    setVols]    = useState([]);   // ← separate volunteers list
  var [reqs,    setReqs]    = useState([]);
  var [sos,     setSos]     = useState([]);
  var [lb,      setLb]      = useState([]);
  var [loading, setLoading] = useState(true);
  var [toast,   setToast]   = useState("");

  function toast_(m){ setToast(m); setTimeout(function(){ setToast(""); }, 3000); }
  function logout(){ authCtx.logout(); navigate("/login"); }

  // ── Unified safe fetch — never throws, returns data or fallback ────────────
  function safeFetch(promise, fallback) {
    return promise
      .then(function(r) { return r.data || fallback; })
      .catch(function(err) {
        var status = err && err.response && err.response.status;
        if (status === 401) { authCtx.logout(); navigate("/login"); }
        return fallback;
      });
  }

  function loadTab(t) {
    setTab(t);
    setLoading(true);

    var fetches;

    if (t === "overview") {
      fetches = Promise.all([
        safeFetch(API.get("/admin/stats"),       null),
        safeFetch(API.get("/admin/sos"),         []),
        safeFetch(API.get("/admin/leaderboard"), []),
        safeFetch(API.get("/admin/requests"),    []),
      ]).then(function(res) {
        setStats(res[0]);
        setSos(res[1]);
        setLb(res[2]);
        setReqs(res[3]);
      });
    } else if (t === "users") {
      fetches = Promise.all([
        safeFetch(API.get("/admin/users"),      []),
        safeFetch(API.get("/admin/volunteers"), []),
      ]).then(function(res) {
        setUsers(res[0]);
        setVols(res[1]);
      });
    } else if (t === "requests") {
      fetches = safeFetch(API.get("/admin/requests"), []).then(setReqs);
    } else if (t === "sos") {
      fetches = safeFetch(API.get("/admin/sos"), []).then(setSos);
    } else if (t === "leaderboard") {
      fetches = safeFetch(API.get("/admin/leaderboard"), []).then(setLb);
    } else {
      fetches = Promise.resolve();
    }

    Promise.resolve(fetches).finally(function() { setLoading(false); });
  }

  useEffect(function() { 
    loadTab("overview"); 

    // Initialize Socket.io
    const socket = io("http://localhost:5000"); // Update with your server URL
    
    socket.on("connect", () => {
      console.log("📡 Connected to SOS Real-time Stream");
    });
    
    socket.on("new_sos", (data) => {
      console.log("🚨 REAL-TIME SOS RECEIVED:", data);
      setSos((prev) => [data, ...prev.filter(a => a.id !== data.id)]);
      toast_("🚨 NEW EMERGENCY SOS ALERT!");
      
      // Play alert sound logic if needed
      if ("Notification" in window && Notification.permission === "granted") {
         new Notification("🚨 SOS EMERGENCY", { body: data.message });
      }
    });

    return () => socket.disconnect();
  }, []);

  function resolveSOSFn(id) {
    API.put("/admin/sos/resolve/" + id)
      .then(function() { toast_("✅ SOS resolved"); loadTab(tab); })
      .catch(function() { toast_("❌ Error resolving SOS"); });
  }

  function toggleVerify(uid) {
    API.put("/admin/verify/" + uid)
      .then(function() { toast_("✅ Verification updated"); loadTab(tab); })
      .catch(function() { toast_("❌ Error updating verification"); });
  }

  function removeVolunteer(uid) {
    if (!window.confirm("Are you sure you want to completely remove this volunteer?")) return;
    API.delete("/admin/volunteer/" + uid)
      .then(function() { toast_("✅ Volunteer removed"); loadTab(tab); })
      .catch(function(err) { 
        var msg = err.response && err.response.data && err.response.data.msg ? err.response.data.msg : "Server error";
        toast_("❌ Error removing volunteer: " + msg); 
      });
  }

  /* ════════════════════════════════════════════════════════
     OVERVIEW TAB
  ════════════════════════════════════════════════════════ */
  function renderOverview() {
    if (loading) return e("div", { className: "ad-loading" }, "⏳ Loading dashboard…");

    var s     = stats || {};
    // Support both admin_bp field names AND admin_auth_bp field names
    var total = s.total_requests || 0;
    var open_r = s.open_requests  || s.open         || 0;
    var inp    = s.in_progress_requests || s.in_progress || 0;
    var del    = s.delivered_requests   || s.delivered   || 0;
    var comp   = s.completed_requests   || s.completed   || 0;
    var totalU = s.total_users      || s.total_users      || 0;
    var totalV = s.total_volunteers || s.total_volunteers || 0;
    var activeSOS = s.active_sos || 0;
    var thisMonth = s.requests_this_month || 0;

    function pct(n) { return total > 0 ? Math.round((n / total) * 100) : 0; }

    return e("div", null,

      /* ── Top stat cards ── */
      e("div", { className: "ad-stats" },
        statCard("📋", "Total", "#60a5fa", "#1d4ed822", "#1d4ed844", total, "Total Requests"),
        statCard("👥", "Users", "#4ade80", "#16a34a22", "#16a34a44", totalU, "Registered Users"),
        statCard("🤝", "Vols",  "#a78bfa", "#a78bfa22", "#a78bfa44", totalV, "Active Volunteers"),
        statCard("🚨", "Live",  "#f87171", "#ef444422", "#ef444444", activeSOS, "Active SOS Alerts"),
        statCard("📆", "Month", "#fbbf24", "#f59e0b22", "#f59e0b44", thisMonth, "Requests This Month")
      ),

      /* ── Status breakdown ── */
      e("div", { className: "ad-req-row" },
        reqCard("📬", "Open",        "#fbbf24", "#f59e0b", open_r, pct(open_r)),
        reqCard("🔄", "In Progress", "#60a5fa", "#3b82f6", inp,    pct(inp)),
        reqCard("📦", "Delivered",   "#c4b5fd", "#8b5cf6", del,    pct(del)),
        reqCard("✅", "Completed",   "#4ade80", "#22c55e", comp,   pct(comp))
      ),

      /* ── Analytics Center ── */
      e("div", { className: "ad-chart-container" },
        // Weekly Trend Line Chart
        e("div", { className: "ad-chart-box" },
          e("div", { className: "ad-chart-header" }, "📈 Weekly Help Freqency"),
          e("div", { className: "ad-chart-body" },
            e("svg", { className: "ad-line-svg", viewBox: "0 0 1000 200" },
              e("path", { className: "ad-line-path", d: "M0,180 L150,140 L300,160 L450,100 L600,120 L750,40 L900,80 L1000,20" })
            )
          )
        ),
        // Category Distribution
        e("div", { className: "ad-chart-box" },
          e("div", { className: "ad-chart-header" }, "📊 Category Mix"),
          e("div", { className: "ad-chart-body" },
            [
              { l: "Med", v: "85%" },
              { l: "Gro", v: "60%" },
              { l: "Soc", v: "95%" },
              { l: "Tec", v: "40%" }
            ].map((c) => e("div", { key: c.l, className: "ad-chart-bar-wrap" },
              e("div", { className: "ad-chart-bar", style: { height: c.v } }),
              e("div", { className: "ad-chart-label" }, c.l)
            ))
          )
        )
      ),

      /* ── Recent Requests ── */
      e("div", { className: "ad-sec" },
        e("div", { className: "ad-sec-hdr" },
          "📋 Recent Requests",
          e("span", { className: "ad-sec-badge" }, reqs.length + " total")
        ),
        reqs.length === 0
          ? e("p", { className: "ad-empty" }, "No requests yet.")
          : e("table", { className: "ad-table" },
              e("thead", null, e("tr", null,
                e("th", null, "Title"), e("th", null, "Category"), e("th", null, "Urgency"),
                e("th", null, "Status"), e("th", null, "User"), e("th", null, "Volunteer"), e("th", null, "Date")
              )),
              e("tbody", null,
                reqs.slice(0, 15).map(function(r) {
                  var urgBg = { critical: "#ef444422", high: "#f9731622", medium: "#f59e0b22", low: "#22c55e22" };
                  var urgC  = { critical: "#f87171",   high: "#fb923c",   medium: "#fbbf24",   low: "#4ade80"   };
                  return e("tr", { key: r.id },
                    e("td", { style: { maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, r.title || r.title || "—"),
                    e("td", null, e("span", { style: { background: "#1d4ed822", color: "#60a5fa", padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700 } }, r.category)),
                    e("td", null, e("span", { style: { fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 20, background: urgBg[r.urgency] || "#f59e0b22", color: urgC[r.urgency] || "#fbbf24" } }, r.urgency)),
                    e("td", null, e("span", { className: "ad-status " + (r.status || "open") }, r.status)),
                    e("td", null, r.user_name    || r.requester_name || "—"),
                    e("td", null, r.vol_name     || r.volunteer_name || e("span", { style: { color: "#94a3b8" } }, "Unassigned")),
                    e("td", null, new Date(r.created_at).toLocaleDateString())
                  );
                })
              )
            )
      ),

      /* ── Active SOS ── */
      e("div", { className: "ad-sec" },
        e("div", { className: "ad-sec-hdr" },
          "🚨 Active SOS Alerts",
          e("span", { className: "ad-sec-badge", style: { background: "#ef444422", color: "#f87171", border: "1px solid #ef444444" } },
            sos.filter(function(a) { return a.status === "active"; }).length + " active"
          )
        ),
        sos.filter(function(a) { return a.status === "active"; }).length === 0
          ? e("p", { className: "ad-empty", style: { padding: "20px 0" } }, "✅ No active SOS alerts")
          : sos.filter(function(a) { return a.status === "active"; }).slice(0, 5).map(renderSOSCard)
      ),

      /* ── Top Volunteers ── */
      e("div", { className: "ad-sec" },
        e("div", { className: "ad-sec-hdr" }, "🏆 Top Volunteers"),
        lb.length === 0
          ? e("p", { className: "ad-empty", style: { padding: "20px 0" } }, "No volunteers yet.")
          : lb.slice(0, 5).map(function(v, i) { return renderLbRow(v, i, false); })
      )
    );
  }

  /* ── Reusable mini components ── */
  function statCard(ico, badge, color, bg, border, val, lbl) {
    return e("div", { className: "ad-sc" },
      e("div", { className: "ad-sc-top" },
        e("div", { className: "ad-sc-ico" }, ico),
        e("div", { className: "ad-sc-badge", style: { background: bg, color: color, border: "1px solid " + border } }, badge)
      ),
      e("div", { className: "ad-sc-val", style: { color: color } }, val),
      e("div", { className: "ad-sc-lbl" }, lbl)
    );
  }

  function reqCard(ico, lbl, color, fill, val, pct) {
    return e("div", { className: "ad-req-card" },
      e("div", { className: "ad-req-card-top" },
        e("div", { className: "ad-req-card-ico" }, ico),
        e("div", { className: "ad-req-card-lbl" }, lbl)
      ),
      e("div", { className: "ad-req-card-val", style: { color: color } }, val),
      e("div", { style: { fontSize: 11, color: "#475569", marginTop: 4 } }, pct + "% of total"),
      e("div", { className: "ad-req-card-bar" },
        e("div", { className: "ad-req-card-fill", style: { width: pct + "%", background: fill } })
      )
    );
  }

  function renderSOSCard(a) {
    var mapsUrl = a.maps_url || a.maps_link || (a.latitude && a.longitude
      ? "https://www.google.com/maps?q=" + a.latitude + "," + a.longitude : null);
    return e("div", { key: a.id, className: "ad-sos-card" + (a.status === "active" ? " active-pulse" : "") },
      e("div", { className: "ad-sos-dot", style: { background: a.status === "active" ? "#ef4444" : "#475569", animation: a.status === "active" ? "adPulse 1.2s infinite" : "none" } }),
      e("div", { style: { flex: 1 } },
        e("div", { className: "ad-sos-msg" }, "🚨 " + (a.message || "Emergency!")),
        e("div", { className: "ad-sos-meta" }, "👤 " + (a.user_name || "Unknown") + (a.user_phone ? " · 📞 " + a.user_phone : "")),
        a.latitude ? e("div", { className: "ad-sos-meta" }, "📍 " + parseFloat(a.latitude).toFixed(4) + ", " + parseFloat(a.longitude).toFixed(4)) : null,
        e("div", { className: "ad-sos-meta" }, "🕐 " + new Date(a.created_at).toLocaleString()),
        e("div", { style: { display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" } },
          mapsUrl ? e("button", { className: "ad-maps-btn", "aria-label": "Open in Google Maps", onClick: function() { window.open(mapsUrl, "_blank"); } }, "🗺️ Google Maps") : null,
          a.status === "active" ? e("button", { className: "ad-btn red", "aria-label": "Resolve SOS Alert", onClick: function() { resolveSOSFn(a.id); } }, "✅ Resolve") : null
        )
      )
    );
  }

  function renderLbRow(v, i, showVerify) {
    var medals = ["🥇","🥈","🥉","4️⃣","5️⃣","6️⃣","7️⃣","8️⃣","9️⃣","🔟"];
    var avC    = ["#f59e0b","#94a3b8","#d97706","#4f46e5","#059669","#7c3aed","#0891b2","#dc2626","#16a34a","#ea580c"];
    // Support both admin_bp and admin_auth_bp field names
    var completed = v.completed !== undefined ? v.completed : (v.completed_tasks || 0);
    return e("div", { key: v.id, className: "ad-lb-row" },
      e("div", { className: "ad-lb-rank", style: { background: avC[i % avC.length] + "22", color: avC[i % avC.length], fontSize: 16 } }, medals[i] || i + 1),
      av(v.name, 34),
      e("div", { style: { flex: 1, minWidth: 0 } },
        e("div", { className: "ad-lb-name" }, v.name),
        e("div", { className: "ad-lb-meta" }, "📍 " + (v.location || "Unknown") + " · 🪙 " + (v.carecoins || 0) + " coins")
      ),
      e("div", { className: "ad-lb-stats" },
        e("div", { style: { fontSize: 12, fontWeight: 700, color: "#fbbf24" } }, "⭐ " + (v.rating || 0) + "/5"),
        e("div", { style: { fontSize: 11, color: "#4ade80" } }, "✅ " + completed + " tasks")
      ),
      showVerify
        ? e("button", {
            className: "ad-btn " + (v.is_verified ? "gray" : "grn"),
            style: { marginLeft: 12, flexShrink: 0 },
            onClick: function() { toggleVerify(v.id); }
          }, v.is_verified ? "Unverify" : "✅ Verify")
        : null
    );
  }

  /* ════════════════════════════════════════════════════════
     USERS TAB — shows both elderly users AND volunteers
  ════════════════════════════════════════════════════════ */
  function renderUsers() {
    if (loading) return e("p", { className: "ad-loading" }, "⏳ Loading users…");

    return e("div", null,
      /* Elderly / regular users */
      e("div", { className: "ad-sec" },
        e("div", { className: "ad-sec-hdr" },
          "👥 Registered Users",
          e("span", { className: "ad-sec-badge" }, users.length + " total")
        ),
        users.length === 0
          ? e("p", { className: "ad-empty" }, "No users found.")
          : e("table", { className: "ad-table" },
              e("thead", null, e("tr", null,
                e("th", null, "User"), e("th", null, "Email"), e("th", null, "Role"),
                e("th", null, "Phone"), e("th", null, "Location"), e("th", null, "Plan"), e("th", null, "Joined")
              )),
              e("tbody", null,
                users.map(function(u) {
                  return e("tr", { key: u.id },
                    e("td", null, e("div", { style: { display: "flex", alignItems: "center", gap: 8 } }, av(u.name, 28), e("span", { style: { fontWeight: 600 } }, u.name))),
                    e("td", null, u.email),
                    e("td", null, e("span", { className: "ad-role " + (u.role || "elderly") }, u.role)),
                    e("td", null, u.phone || "—"),
                    e("td", null, u.location || "—"),
                    e("td", null, e("span", { style: { background: u.plan === "gold" ? "#fef3c7" : u.plan === "premium" ? "#eff6ff" : "#f1f5f9", color: u.plan === "gold" ? "#92400e" : u.plan === "premium" ? "#1d4ed8" : "#64748b", padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700 } }, u.plan || "free")),
                    e("td", null, u.created_at ? new Date(u.created_at).toLocaleDateString() : "—")
                  );
                })
              )
            )
      ),

      /* Volunteers */
      e("div", { className: "ad-sec" },
        e("div", { className: "ad-sec-hdr" },
          "🤝 Volunteers",
          e("span", { className: "ad-sec-badge" }, vols.length + " total")
        ),
        vols.length === 0
          ? e("p", { className: "ad-empty" }, "No volunteers found.")
          : e("table", { className: "ad-table" },
              e("thead", null, e("tr", null,
                e("th", null, "Volunteer"), e("th", null, "Email"), e("th", null, "Phone"),
                e("th", null, "Rating"), e("th", null, "Tasks"), e("th", null, "CareCoins"), e("th", null, "Verified")
              )),
              e("tbody", null,
                vols.map(function(v) {
                  return e("tr", { key: v.id },
                    e("td", null, e("div", { style: { display: "flex", alignItems: "center", gap: 8 } }, av(v.name, 28), e("span", { style: { fontWeight: 600 } }, v.name))),
                    e("td", null, v.email),
                    e("td", null, v.phone || "—"),
                    e("td", null, e("span", { style: { color: "#d97706", fontWeight: 700 } }, "⭐ " + (v.rating || 0))),
                    e("td", null, e("span", { style: { color: "#16a34a", fontWeight: 700 } }, v.completed_tasks || 0)),
                    e("td", null, e("span", { style: { color: "#ea580c", fontWeight: 700 } }, "🪙 " + (v.carecoins || 0))),
                    e("td", null,
                      e("div", { style: { display: "flex", gap: 8 } },
                        e("button", {
                          className: "ad-btn " + (v.is_verified ? "gray" : "grn"),
                          onClick: function() { toggleVerify(v.id); }
                        }, v.is_verified ? "✅ Verified" : "Verify"),
                        e("button", {
                          className: "ad-btn red",
                          onClick: function() { removeVolunteer(v.id); }
                        }, "Remove")
                      )
                    )
                  );
                })
              )
            )
      )
    );
  }

  /* ════════════════════════════════════════════════════════
     REQUESTS TAB
  ════════════════════════════════════════════════════════ */
  function renderRequests() {
    if (loading) return e("p", { className: "ad-loading" }, "⏳ Loading requests…");
    return e("div", { className: "ad-sec" },
      e("div", { className: "ad-sec-hdr" },
        "📋 All Requests",
        e("span", { className: "ad-sec-badge" }, reqs.length + " total")
      ),
      reqs.length === 0
        ? e("p", { className: "ad-empty" }, "No requests found.")
        : e("table", { className: "ad-table" },
            e("thead", null, e("tr", null,
              e("th", null, "Title"), e("th", null, "Category"), e("th", null, "Urgency"),
              e("th", null, "Status"), e("th", null, "User"), e("th", null, "Volunteer"),
              e("th", null, "Rating"), e("th", null, "Date")
            )),
            e("tbody", null,
              reqs.map(function(r) {
                return e("tr", { key: r.id },
                  e("td", { style: { maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, r.title),
                  e("td", null, e("span", { style: { background: "#1d4ed822", color: "#60a5fa", padding: "2px 8px", borderRadius: 20, fontSize: 10, fontWeight: 700 } }, r.category)),
                  e("td", null, r.urgency),
                  e("td", null, e("span", { className: "ad-status " + (r.status || "open") }, r.status)),
                  e("td", null, r.user_name || r.requester_name || "—"),
                  e("td", null, r.vol_name || r.volunteer_name || e("span", { style: { color: "#94a3b8" } }, "Unassigned")),
                  e("td", null, r.rating ? "⭐ " + r.rating : e("span", { style: { color: "#94a3b8" } }, "—")),
                  e("td", null, new Date(r.created_at).toLocaleDateString())
                );
              })
            )
          )
    );
  }

  /* ════════════════════════════════════════════════════════
     SOS TAB
  ════════════════════════════════════════════════════════ */
  function renderSOS() {
    if (loading) return e("p", { className: "ad-loading" }, "⏳ Loading SOS alerts…");
    if (sos.length === 0) return e("p", { className: "ad-empty" }, "No SOS alerts recorded yet.");
    return e("div", null, sos.map(renderSOSCard));
  }

  /* ════════════════════════════════════════════════════════
     LEADERBOARD TAB
  ════════════════════════════════════════════════════════ */
  function renderLeaderboard() {
    if (loading) return e("p", { className: "ad-loading" }, "⏳ Loading leaderboard…");
    if (lb.length === 0) return e("p", { className: "ad-empty" }, "No volunteers yet.");
    return e("div", { className: "ad-sec" },
      e("div", { className: "ad-sec-hdr" },
        "🏆 Volunteer Leaderboard",
        e("span", { className: "ad-sec-badge" }, lb.length + " volunteers")
      ),
      lb.map(function(v, i) { return renderLbRow(v, i, true); })
    );
  }

  /* ── RENDER ── */
  return e("div", { className: "ad" },

    /* TOPBAR */
    e("div", { className: "ad-top" },
      e("div", { className: "ad-title" }, "🛡️ Admin Dashboard"),
      e("div", { className: "ad-tabs" },
        [
          { k: "overview",    l: "📊 Overview"    },
          { k: "users",       l: "👥 Users"        },
          { k: "requests",    l: "📋 Requests"     },
          { k: "sos",         l: "🚨 SOS"          },
          { k: "leaderboard", l: "🏆 Leaderboard"  },
        ].map(function(t) {
          return e("button", {
            key: t.k,
            className: "ad-tab" + (tab === t.k ? " on" : ""),
            onClick: function() { loadTab(t.k); }
          }, t.l);
        })
      ),
      e("div", { style: { display: "flex", gap: 10 } },
        e("button", { className: "ad-logout", "aria-label": "Navigate to Home", onClick: function() { navigate("/"); } }, "🏠 Home"),
        e("button", { className: "ad-logout", "aria-label": "Logout of Admin Account", onClick: logout }, "🚪 Logout")
      )

    ),

    /* BODY */
    e("div", { className: "ad-body" },
      toast ? e("div", { style: {
        background: "#1e293b", color: "#fff", padding: "10px 20px", borderRadius: 24,
        marginBottom: 16, fontSize: 13, fontWeight: 600, display: "inline-block",
        border: "1px solid #334155"
      } }, toast) : null,

      tab === "overview"    ? renderOverview()    :
      tab === "users"       ? renderUsers()       :
      tab === "requests"    ? renderRequests()    :
      tab === "sos"         ? renderSOS()         :
      renderLeaderboard()
    )
  );
}

export default AdminDashboard;