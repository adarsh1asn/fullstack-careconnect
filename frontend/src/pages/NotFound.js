import React from "react";
import { useNavigate } from "react-router-dom";

var e = React.createElement;

function NotFound() {
  var navigate = useNavigate();

  return e("div", { style: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0d1f3c 0%, #1a56db 100%)",
    display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    padding: "20px", fontFamily: "'Segoe UI', system-ui, sans-serif",
    textAlign: "center",
  }},
    e("div", { style: {
      background: "rgba(255,255,255,0.07)", border: "1.5px solid rgba(255,255,255,0.15)",
      borderRadius: 24, padding: "52px 44px", maxWidth: 440, width: "100%",
      backdropFilter: "blur(12px)", boxShadow: "0 24px 64px rgba(0,0,0,0.3)",
    }},
      e("div", { style: { fontSize: 80, marginBottom: 12, lineHeight: 1 } }, "🔍"),
      e("h1", { style: { fontSize: 72, fontWeight: 900, color: "#fff", margin: "0 0 4px", lineHeight: 1 } }, "404"),
      e("h2", { style: { fontSize: 22, fontWeight: 700, color: "rgba(255,255,255,.9)", margin: "0 0 12px" } },
        "Page Not Found"
      ),
      e("p", { style: { fontSize: 15, color: "rgba(255,255,255,.65)", margin: "0 0 32px", lineHeight: 1.6 } },
        "The page you're looking for doesn't exist or has been moved."
      ),
      e("div", { style: { display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" } },
        e("button", {
          id: "not-found-home-btn",
          onClick: function() { navigate("/"); },
          style: {
            background: "#fff", color: "#1a56db", border: "none",
            padding: "12px 28px", borderRadius: 10, fontSize: 15,
            fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
            transition: "opacity .15s",
          },
          onMouseOver: function(ev) { ev.target.style.opacity = ".85"; },
          onMouseOut:  function(ev) { ev.target.style.opacity = "1"; },
        }, "🏠 Go Home"),
        e("button", {
          id: "not-found-back-btn",
          onClick: function() { navigate(-1); },
          style: {
            background: "rgba(255,255,255,.12)", color: "#fff",
            border: "1.5px solid rgba(255,255,255,.3)",
            padding: "12px 28px", borderRadius: 10, fontSize: 15,
            fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
            transition: "opacity .15s",
          },
          onMouseOver: function(ev) { ev.target.style.opacity = ".75"; },
          onMouseOut:  function(ev) { ev.target.style.opacity = "1"; },
        }, "← Go Back")
      )
    )
  );
}

export default NotFound;
