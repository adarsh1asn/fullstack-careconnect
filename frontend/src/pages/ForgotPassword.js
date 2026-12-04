import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api.js";

var e = React.createElement;

function ForgotPassword() {
  var navigate = useNavigate();
  var [email,   setEmail]   = useState("");
  var [step,    setStep]    = useState("email"); // "email" | "reset" | "done"
  var [token,   setToken]   = useState("");
  var [newPw,   setNewPw]   = useState("");
  var [confirm, setConfirm] = useState("");
  var [loading, setLoading] = useState(false);
  var [error,   setError]   = useState("");
  var [success, setSuccess] = useState("");

  function sendReset(ev) {
    ev.preventDefault();
    if (!email.trim()) { setError("Please enter your email address."); return; }
    setLoading(true); setError(""); setSuccess("");
    API.post("/auth/forgot-password", { email: email.trim().toLowerCase() })
      .then(function(r) {
        // In demo mode the token is returned in the response
        if (r.data.token) { setToken(r.data.token); setStep("reset"); }
        else              { setSuccess(r.data.msg); }
      })
      .catch(function(er) {
        setError(er.response && er.response.data ? er.response.data.msg : "Request failed.");
      })
      .finally(function() { setLoading(false); });
  }

  function doReset(ev) {
    ev.preventDefault();
    if (newPw.length < 6)         { setError("Password must be at least 6 characters."); return; }
    if (newPw !== confirm)         { setError("Passwords do not match."); return; }
    setLoading(true); setError("");
    API.post("/auth/reset-password", { token: token, new_password: newPw })
      .then(function(r) {
        setSuccess(r.data.msg);
        setStep("done");
        setTimeout(function() { navigate("/login"); }, 2500);
      })
      .catch(function(er) {
        setError(er.response && er.response.data ? er.response.data.msg : "Reset failed.");
      })
      .finally(function() { setLoading(false); });
  }

  var cardStyle = {
    background: "#fff", borderRadius: 20, padding: "40px 36px",
    width: "100%", maxWidth: 440, boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
  };
  var labelStyle = { fontSize: 12, fontWeight: 700, color: "#64748b",
    textTransform: "uppercase", letterSpacing: ".5px", display: "block", marginBottom: 6 };
  var inputStyle = {
    width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0",
    borderRadius: 10, fontSize: 15, fontFamily: "inherit", outline: "none",
    boxSizing: "border-box", transition: "border-color .15s",
  };
  var btnStyle = {
    width: "100%", padding: 13, background: "#1a56db", color: "#fff",
    border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700,
    cursor: "pointer", fontFamily: "inherit", marginTop: 8,
    transition: "opacity .15s",
  };

  return e("div", { style: {
    minHeight: "100vh", background: "linear-gradient(135deg, #0d1f3c 0%, #1a56db 100%)",
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    padding: 20, fontFamily: "'Segoe UI', system-ui, sans-serif",
  }},
    e("div", { style: cardStyle },
      /* Back button */
      e("button", {
        type: "button",
        style: {
          display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
          color: "#64748b", fontSize: 13, fontWeight: 600, cursor: "pointer",
          padding: 0, marginBottom: 20, alignSelf: "flex-start", fontFamily: "inherit"
        },
        onClick: function () { navigate("/login"); }
      },
        e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" },
          e("polyline", { points: "15 18 9 12 15 6" })
        ),
        " Back to Login"
      ),


      // Header
      e("div", { style: { textAlign: "center", marginBottom: 28 } },
        e("div", { style: { fontSize: 44, marginBottom: 10 } },
          step === "done" ? "✅" : "🔐"
        ),
        e("h1", { style: { fontSize: 22, fontWeight: 800, color: "#0d1f3c", margin: 0 } },
          step === "done" ? "Password Reset!" :
          step === "reset" ? "Set New Password" : "Forgot Password"
        ),
        e("p", { style: { fontSize: 14, color: "#64748b", margin: "6px 0 0" } },
          step === "done"  ? "Redirecting to login…" :
          step === "reset" ? "Enter your new password below." :
          "Enter your registered email and we'll send a reset link."
        )
      ),

      // Error / Success
      error   ? e("div", { style: { background: "#fef2f2", border: "1px solid #fca5a5", color: "#dc2626",
                   borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 16 } }, error) : null,
      success ? e("div", { style: { background: "#f0fdf4", border: "1px solid #86efac", color: "#16a34a",
                   borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 16 } }, success) : null,

      // Step 1 — email form
      step === "email"
        ? e("form", { onSubmit: sendReset },
            e("div", { style: { marginBottom: 18 } },
              e("label", { style: labelStyle }, "Email Address"),
              e("input", { id: "fp-email", type: "email", style: inputStyle, value: email,
                placeholder: "your@email.com",
                onChange: function(ev) { setEmail(ev.target.value); setError(""); },
              })
            ),
            e("button", { id: "fp-send-btn", type: "submit", style: btnStyle, disabled: loading },
              loading ? "Sending…" : "Send Reset Link"
            )
          )
        : null,

      // Step 2 — new password form
      step === "reset"
        ? e("form", { onSubmit: doReset },
            e("div", { style: { marginBottom: 14 } },
              e("label", { style: labelStyle }, "New Password"),
              e("input", { id: "fp-newpw", type: "password", style: inputStyle, value: newPw,
                placeholder: "Min. 6 characters",
                onChange: function(ev) { setNewPw(ev.target.value); setError(""); },
              })
            ),
            e("div", { style: { marginBottom: 18 } },
              e("label", { style: labelStyle }, "Confirm Password"),
              e("input", { id: "fp-confirm", type: "password", style: inputStyle, value: confirm,
                placeholder: "Repeat new password",
                onChange: function(ev) { setConfirm(ev.target.value); setError(""); },
              })
            ),
            e("button", { id: "fp-reset-btn", type: "submit", style: btnStyle, disabled: loading },
              loading ? "Resetting…" : "Reset Password"
            )
          )
        : null,

      // Back to login link
      step !== "done"
        ? e("p", { style: { textAlign: "center", marginTop: 20, fontSize: 14, color: "#64748b" } },
            "Remember your password? ",
            e(Link, { to: "/login", style: { color: "#1a56db", fontWeight: 700, textDecoration: "none" } },
              "Sign in"
            )
          )
        : null,

      /* Back to Home link */
      e("p", { style: { textAlign: "center", marginTop: 8, fontSize: 13, color: "#64748b" } },
        e(Link, { to: "/", style: { color: "#64748b", textDecoration: "none", fontWeight: 600 } },
          "🏠 Back to Website"
        )
      )
    )
  );
}

export default ForgotPassword;
