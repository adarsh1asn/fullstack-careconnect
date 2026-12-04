import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api.js";
import { AuthContext } from "../context/AuthContext.js";

var e = React.createElement;

function AdminLogin() {
  var navigate = useNavigate();
  const authCtx  = useContext(AuthContext);

  var [email,    setEmail]    = useState("");
  var [password, setPassword] = useState("");
  var [err,      setErr]      = useState("");
  var [loading,  setLoading]  = useState(false);

  function submit() {
    setErr("");
    if (!email.trim())    { setErr("Please enter your email.");    return; }
    if (!password.trim()) { setErr("Please enter your password."); return; }

    setLoading(true);

    API.post("/admin/login", { email: email.trim().toLowerCase(), password })
      .then(function(res) {
        var data = res.data;
        if (!data || !data.token) {
          setErr("Invalid response from server. Please try again.");
          return;
        }
        if (data.role !== "admin") {
          setErr("Access denied — this portal is for administrators only.");
          return;
        }
        authCtx.login(data);
        navigate("/admin");
      })
      .catch(function(err) {
        if (!err.response) {
          setErr("Unable to reach backend server. Make sure the API is running on port 5000.");
        } else {
          var msg = err.response.data && err.response.data.msg
            ? err.response.data.msg
            : "Invalid credentials. Please try again.";
          setErr(msg);
        }
      })
      .finally(function() { setLoading(false); });
  }


  return e("div", { style: s.page },

    /* ── Left panel ── */
    e("div", { style: s.left },
      /* Back to Home */
      e("button", {
        style:        s.backBtn,
        onClick:      function() { navigate("/"); },
        onMouseEnter: function(ev) { ev.currentTarget.style.background = "rgba(255,255,255,0.18)"; },
        onMouseLeave: function(ev) { ev.currentTarget.style.background = "rgba(255,255,255,0.1)"; },
      }, "← Back to Home"),

      e("div", { style: s.leftContent },
        e("div", { style: s.bigEmoji }, "🛡️"),
        e("h1", { style: s.leftTitle }, "Admin Portal"),
        e("p",  { style: s.leftSub   }, "CareConnect administration panel"),
        e("div", { style: s.featureList },
          ["📊 Dashboard & analytics",
           "👥 User management",
           "🤝 Volunteer oversight",
           "🚨 SOS monitoring",
           "📋 All requests",
          ].map(function(f) {
            return e("div", { key: f, style: s.featureItem },
              e("span", { style: s.featureDot }),
              f
            );
          })
        )
      )
    ),

    /* ── Right panel (form) ── */
    e("div", { style: s.right },
      e("div", { style: s.card },
        e("div", { style: s.cardHeader },
          e("div", { style: s.lockIcon }, "🔐"),
          e("h2", { style: s.cardTitle }, "Admin Sign In"),
          e("p",  { style: s.cardSub   }, "Restricted access — authorized personnel only")
        ),

        e("div", { style: s.label }, "Email Address"),
        e("input", {
          style:       s.input,
          type:        "email",
          required:    true,
          value:       email,
          placeholder: "admin@care.com",
          onChange:    function(ev) { setEmail(ev.target.value); },
          onKeyDown:   function(ev) { if (ev.key === "Enter") submit(); },
        }),

        e("div", { style: s.label }, "Password"),
        e("input", {
          style:       s.input,
          type:        "password",
          required:    true,
          value:       password,
          placeholder: "••••••••",
          onChange:    function(ev) { setPassword(ev.target.value); },
          onKeyDown:   function(ev) { if (ev.key === "Enter") submit(); },
        }),

        err ? e("div", { style: s.err }, err) : null,

        e("button", {
          style:    Object.assign({}, s.submitBtn, loading ? { opacity: 0.7 } : {}),
          disabled: loading || !email.trim() || !password.trim(),
          onClick:  submit,
        }, loading ? "Signing in…" : "Sign In as Admin"),

        e("p", { style: s.hint }, "🔒 This portal is for administrators only")
      )
    )
  );
}

var s = {
  page: {
    display:   "flex",
    minHeight: "100vh",
  },
  /* Left */
  left: {
    flex:          "1",
    background:    "linear-gradient(135deg,#0d1f3c 0%,#1e3a8a 100%)",
    display:       "flex",
    flexDirection: "column",
    padding:       "28px 40px",
    color:         "#fff",
  },
  backBtn: {
    alignSelf:    "flex-start",
    background:   "rgba(255,255,255,0.1)",
    border:       "1.5px solid rgba(255,255,255,0.25)",
    color:        "#fff",
    padding:      "8px 16px",
    borderRadius: "8px",
    fontSize:     "13px",
    fontWeight:   "700",
    cursor:       "pointer",
    fontFamily:   "inherit",
    transition:   "background 0.15s",
  },
  leftContent: {
    flex:           "1",
    display:        "flex",
    flexDirection:  "column",
    justifyContent: "center",
    paddingBottom:  "40px",
  },
  bigEmoji: {
    fontSize:     "52px",
    marginBottom: "16px",
  },
  leftTitle: {
    fontSize:   "32px",
    fontWeight: "800",
    margin:     "0 0 8px",
    lineHeight: 1.2,
  },
  leftSub: {
    fontSize:     "15px",
    color:        "rgba(255,255,255,0.7)",
    margin:       "0 0 32px",
  },
  featureList: {
    display:       "flex",
    flexDirection: "column",
    gap:           "12px",
  },
  featureItem: {
    display:    "flex",
    alignItems: "center",
    gap:        "10px",
    fontSize:   "14px",
    color:      "rgba(255,255,255,0.85)",
  },
  featureDot: {
    width:        "6px",
    height:       "6px",
    background:   "#60a5fa",
    borderRadius: "50%",
    flexShrink:   0,
  },
  /* Right */
  right: {
    flex:           "1",
    background:     "#f1f5f9",
    display:        "flex",
    alignItems:     "center",
    justifyContent: "center",
    padding:        "40px 24px",
  },
  card: {
    background:   "#fff",
    borderRadius: "20px",
    padding:      "36px 32px",
    width:        "100%",
    maxWidth:     "420px",
    boxShadow:    "0 8px 32px rgba(0,0,0,0.1)",
  },
  cardHeader: {
    textAlign:    "center",
    marginBottom: "28px",
  },
  lockIcon: {
    fontSize:     "36px",
    marginBottom: "10px",
  },
  cardTitle: {
    fontSize:   "22px",
    fontWeight: "800",
    color:      "#0d1f3c",
    margin:     "0 0 6px",
  },
  cardSub: {
    fontSize: "13px",
    color:    "#64748b",
    margin:   0,
  },
  label: {
    fontSize:      "12px",
    fontWeight:    "700",
    color:         "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    margin:        "18px 0 8px",
  },
  input: {
    width:        "100%",
    padding:      "12px 14px",
    borderRadius: "10px",
    border:       "1.5px solid #e2e8f0",
    fontSize:     "14px",
    fontFamily:   "inherit",
    outline:      "none",
    boxSizing:    "border-box",
    background:   "#f8fafc",
  },
  err: {
    background:   "#fef2f2",
    border:       "1px solid #fecaca",
    borderRadius: "8px",
    padding:      "10px 14px",
    fontSize:     "13px",
    color:        "#dc2626",
    marginTop:    "14px",
  },
  submitBtn: {
    width:        "100%",
    padding:      "13px",
    borderRadius: "10px",
    border:       "none",
    background:   "linear-gradient(90deg,#1e3a8a,#1d4ed8)",
    color:        "#fff",
    fontSize:     "15px",
    fontWeight:   "700",
    cursor:       "pointer",
    fontFamily:   "inherit",
    marginTop:    "22px",
  },
  hint: {
    textAlign:  "center",
    fontSize:   "12px",
    color:      "#94a3b8",
    marginTop:  "16px",
  },
};

export default AdminLogin;