import React, { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api.js";
import { AuthContext } from "../context/AuthContext.js";

var e = React.createElement;

function Login() {
  var [email,       setEmail]       = useState("");
  var [password,    setPassword]    = useState("");
  var [showPass,    setShowPass]    = useState(false);
  var [error,       setError]       = useState("");
  var [loading,     setLoading]     = useState(false);
  var [unverified,  setUnverified]  = useState(false);

  var authCtx  = useContext(AuthContext);
  var navigate = useNavigate();

  function handleLogin(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    setError("");

    var trimEmail = email.trim();
    var trimPass  = password.trim();

    if (!trimEmail) { setError("Please enter your email address."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimEmail)) { setError("Please enter a valid email address."); return; }
    if (!trimPass)  { setError("Please enter your password."); return; }
    if (trimPass.length < 4) { setError("Password must be at least 4 characters."); return; }

    setLoading(true);

    API.post("/auth/login", { email: trimEmail, password: trimPass })
      .then(function (res) {
        var data = res.data;
        if (!data || !data.token || !data.role) {
          setError("Invalid response from server. Please try again.");
          setLoading(false);
          return;
        }
        authCtx.login(data);
        if (data.role === "volunteer")  navigate("/volunteer");
        else if (data.role === "admin") navigate("/admin");
        else                            navigate("/dashboard");
      })
      .catch(function (err) {
        var data = err.response && err.response.data;
        if (data && data.unverified) {
          setUnverified(true);
          setError("");
        } else {
          setUnverified(false);
          setError(data && data.msg ? data.msg : "Login failed — check your email and password.");
        }
      })
      .finally(function () { setLoading(false); });
  }

  return e("div", { className: "auth-page" },
    e("div", { className: "auth-card" },
      /* Back button */
      e("button", {
        type: "button",
        style: {
          display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
          color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer",
          padding: 0, marginBottom: 20, alignSelf: "flex-start", fontFamily: "inherit"
        },
        onClick: function () { navigate("/"); }
      },
        e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" },
          e("polyline", { points: "15 18 9 12 15 6" })
        ),
        " Back to Home"
      ),

      e("div", { className: "auth-logo" }, "🤝"),
      e("h2",  { className: "auth-title" }, "Welcome back"),
      e("p",   { className: "auth-sub"   }, "Sign in to CareConnect"),

      e("form", { onSubmit: handleLogin, noValidate: true },

        /* Email */
        e("div", { className: "auth-field" },
          e("label", { className: "auth-label" }, "Email address"),
          e("input", {
            className:    "auth-input",
            type:         "email",
            autoComplete: "email",
            required:     true,
            value:        email,
            onChange:     function (ev) { setEmail(ev.target.value); setError(""); },
            placeholder:  "you@example.com",
            disabled:     loading,
          })
        ),

        /* Password with eye toggle */
        e("div", { className: "auth-field" },
          e("label", { className: "auth-label" }, "Password"),
          e("div", { className: "auth-pass-wrap" },
            e("input", {
              className:    "auth-input auth-pass-input",
              type:         showPass ? "text" : "password",
              autoComplete: "current-password",
              required:     true,
              value:        password,
              onChange:     function (ev) { setPassword(ev.target.value); setError(""); },
              placeholder:  "Enter your password",
              disabled:     loading,
            }),
            e("button", {
              type:      "button",
              className: "auth-eye-btn",
              tabIndex:  -1,
              onClick:   function () { setShowPass(function (p) { return !p; }); },
              title:     showPass ? "Hide password" : "Show password",
            },
              showPass
                /* eye-off SVG */
                ? e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
                    e("path", { d: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" }),
                    e("path", { d: "M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" }),
                    e("line", { x1: 1, y1: 1, x2: 23, y2: 23 })
                  )
                /* eye SVG */
                : e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
                    e("path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }),
                    e("circle", { cx: 12, cy: 12, r: 3 })
                  )
            )
          )
        ),

        /* Error / Unverified warning */
        unverified
          ? e("div", {
              style: {
                background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.4)",
                borderRadius: 8, padding: "12px 14px", marginBottom: 12,
                color: "#fbbf24", fontSize: 13, lineHeight: 1.6
              }
            },
              e("strong", null, "📧 Email not verified."),
              " Please click the link we sent to your inbox. ",
              e("span", {
                style: { textDecoration: "underline", cursor: "pointer" },
                onClick: function() { navigate("/register"); }
              }, "Register again if needed.")
            )
          : (error ? e("div", { className: "auth-error" }, e("span", null, "⚠️ "), error) : null),

        /* Submit */
        e("button", {
            type:      "submit",
            className: "auth-btn" + (loading ? " auth-btn-loading" : ""),
            disabled:  loading || !email.trim() || !password.trim(),
          },
          loading
            ? e("span", null, e("span", { className: "auth-spinner" }), " Signing in…")
            : "Sign In"
        ),

        e("p", { className: "auth-footer" },
          "New to CareConnect? ",
          e(Link, { to: "/register", className: "auth-link" }, "Create an account")
        ),

        e("p", { style: { textAlign: "center", fontSize: 13, marginTop: 4, marginBottom: 0 } },
          e(Link, { to: "/forgot-password",
            style: { color: "#64748b", textDecoration: "none", fontWeight: 600 } },
            "Forgot your password?"
          )
        ),

        /* Admin & Role Portal quick-fill */
        e("div", { className: "auth-demo" },
          e("p", { className: "auth-demo-title" }, "Quick Login / Role Portal"),
          e("div", { className: "auth-demo-grid" },
            [
              { id: "volunteer", ico: "💛", name: "Volunteer", email: "amit@gmail.com",  pass: "1234" },
              { id: "user",      ico: "👵", name: "User",      email: "rahul@gmail.com", pass: "1234" }
            ].map(function(d) {
              return e("button", {
                key: d.id,
                type: "button",
                className: "auth-demo-btn",
                onClick: function() { 
                  setEmail(d.email); 
                  setPassword(d.pass); 
                  setError(""); 
                  setLoading(true);
                  API.post("/auth/login", { email: d.email, password: d.pass })
                    .then(function (res) {
                      var data = res.data;
                      if (!data || !data.token || !data.role) {
                        setError("Invalid response from server. Please try again.");
                        setLoading(false); return;
                      }
                      authCtx.login(data);
                      if (data.role === "volunteer")  navigate("/volunteer");
                      else if (data.role === "admin") navigate("/admin");
                      else                            navigate("/dashboard");
                    })
                    .catch(function (err) {
                      var msg = err.response && err.response.data && err.response.data.msg
                        ? err.response.data.msg
                        : "Login failed — check your email and password.";
                      setError(msg);
                      setLoading(false);
                    });
                }
              }, d.ico + " " + d.name);
            })
          ),
          
          /* Landing page button */
          e("button", {
            type: "button",
            className: "auth-demo-btn auth-demo-btn-full",
            style: { marginTop: 12 },
            onClick: function () { navigate("/"); }
          }, "🏠 Back to Landing Page")
        )
      )
    )
  );
}

export default Login;