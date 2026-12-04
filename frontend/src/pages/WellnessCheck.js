// src/pages/WellnessCheck.js
// ─────────────────────────────────────────────────────────────────────────────
// AI Voice Wellness Check Page
// Synopsis: "Proactive AI Monitoring — Uses Twilio and Speech-to-Text to call
// elderly users, analyzing responses for keywords like 'pain' or 'dizzy' to
// auto-generate high-priority help requests."
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "../styles/WellnessCheck.css";

var e = React.createElement;

var SENTIMENT_COLORS = {
  positive: { bg: "#f0fdf4", border: "#86efac", text: "#16a34a", icon: "😊" },
  neutral:  { bg: "#f8fafc", border: "#e2e8f0", text: "#64748b", icon: "😐" },
  distress: { bg: "#fef2f2", border: "#fca5a5", text: "#dc2626", icon: "😰" },
};

function WellnessCheck() {
  var navigate = useNavigate();

  var s1  = useState([]);       var logs      = s1[0]; var setLogs      = s1[1];
  var s2  = useState(null);     var stats     = s2[0]; var setStats     = s2[1];
  var s3  = useState(false);    var loading   = s3[0]; var setLoading   = s3[1];
  var s4  = useState(false);    var simLoading= s4[0]; var setSimLoading= s4[1];
  var s5  = useState("");       var simSpeech = s5[0]; var setSimSpeech = s5[1];
  var s6  = useState(null);     var simResult = s6[0]; var setSimResult = s6[1];
  var s7  = useState("");       var error     = s7[0]; var setError     = s7[1];
  var s8  = useState("");       var success   = s8[0]; var setSuccess   = s8[1];
  var s9  = useState(false);    var calling   = s9[0]; var setCalling   = s9[1];


  const loadData = useCallback(function() {
    setLoading(true);
    Promise.allSettled([
      API.get("/wellness/logs"),
      API.get("/wellness/stats"),
    ]).then(function(res) {
      if (res[0].status === "fulfilled") setLogs(res[0].value.data || []);
      if (res[1].status === "fulfilled") setStats(res[1].value.data || null);
    }).finally(function() { setLoading(false); });
  }, [setLoading, setLogs, setStats]);

  useEffect(function() { loadData(); }, [loadData]);



  function triggerCall() {
    setCalling(true); setError(""); setSuccess("");

    function sendRequest(payload) {
      API.post("/wellness/check", payload)
        .then(function(r) {
          setSuccess("✅ " + r.data.msg + " Check your notifications shortly.");
          loadData();
        })
        .catch(function(err) {
          var msg = err.response && err.response.data && err.response.data.msg
            ? err.response.data.msg : "Failed to initiate call.";
          setError(msg);
        })
        .finally(function() { setCalling(false); });
    }

    if (!navigator.geolocation) {
      sendRequest({});
      return;
    }

    navigator.geolocation.getCurrentPosition(
      function(pos) {
        sendRequest({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          location: "GPS " + pos.coords.latitude.toFixed(6) + ", " + pos.coords.longitude.toFixed(6)
        });
      },
      function(err) {
        // We still continue if geolocation is denied
        sendRequest({});
      },
      { timeout: 12000, enableHighAccuracy: true, maximumAge: 0 }
    );
  }

  function simulateCall() {
    if (!simSpeech.trim()) { setError("Please enter what you would say during the wellness call."); return; }
    setSimLoading(true); setError(""); setSimResult(null);
    API.post("/wellness/simulate", { speech: simSpeech })
      .then(function(r) {
        setSimResult(r.data);
        loadData();
      })
      .catch(function(err) {
        var msg = err.response && err.response.data && err.response.data.msg
          ? err.response.data.msg : "Simulation failed.";
        setError(msg);
      })
      .finally(function() { setSimLoading(false); });
  }

  function fmtTime(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) +
           " " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return e("div", { className: "wc-root" },

    // Topbar
    e("div", { className: "wc-topbar" },
      e("button", { className: "wc-back", onClick: function() { navigate("/dashboard"); } }, "← Back"),
      e("span", { className: "wc-topbar-title" }, "🤖 AI Wellness Check")
    ),

    e("div", { className: "wc-page" },

      // ── Hero banner ───────────────────────────────────────────────────────
      e("div", { className: "wc-hero" },
        e("div", { className: "wc-hero-icon" }, "🤖"),
        e("div", { className: "wc-hero-text" },
          e("h2", null, "AI Voice Wellness Monitoring"),
          e("p",  null,
            "Our AI calls you daily and listens for distress signals. " +
            "If it detects keywords like \"pain\", \"dizzy\", or \"help\", it automatically " +
            "creates a high-priority help request and notifies the nearest volunteers."
          )
        )
      ),

      // ── Stats row ─────────────────────────────────────────────────────────
      stats ? e("div", { className: "wc-stats" },
        e("div", { className: "wc-stat" },
          e("div", { className: "wc-stat-val" }, stats.total || 0),
          e("div", { className: "wc-stat-lbl" }, "Total Checks")
        ),
        e("div", { className: "wc-stat wc-stat-green" },
          e("div", { className: "wc-stat-val" }, stats.positive || 0),
          e("div", { className: "wc-stat-lbl" }, "😊 Positive")
        ),
        e("div", { className: "wc-stat wc-stat-yellow" },
          e("div", { className: "wc-stat-val" }, stats.neutral || 0),
          e("div", { className: "wc-stat-lbl" }, "😐 Neutral")
        ),
        e("div", { className: "wc-stat wc-stat-red" },
          e("div", { className: "wc-stat-val" }, stats.distress || 0),
          e("div", { className: "wc-stat-lbl" }, "😰 Distress")
        ),
        e("div", { className: "wc-stat wc-stat-orange" },
          e("div", { className: "wc-stat-val" }, stats.alerts || 0),
          e("div", { className: "wc-stat-lbl" }, "🚨 Auto Alerts")
        ),
      ) : null,

      error   ? e("div", { className: "wc-error"   }, error)   : null,
      success ? e("div", { className: "wc-success" }, success) : null,

      // ── Two column grid ───────────────────────────────────────────────────
      e("div", { className: "wc-grid" },

        // Left: Real call + Simulate
        e("div", { className: "wc-left" },

          // Trigger real call
          e("div", { className: "wc-card" },
            e("div", { className: "wc-card-title" }, "📞 Trigger Wellness Call"),
            e("p",   { className: "wc-card-desc" },
              "Initiates an AI voice call to your registered phone number. " +
              "Requires Twilio credentials configured on the server."
            ),
            e("button", {
              className: "wc-btn wc-btn-blue",
              onClick:   triggerCall,
              disabled:  calling,
            }, calling ? "⏳ Calling…" : "📞 Call Me Now"),
            e("div", { className: "wc-twilio-note" },
              "💡 No Twilio configured? Use the Simulator below to test the AI."
            )
          ),

          // Simulator
          e("div", { className: "wc-card wc-card-sim" },
            e("div", { className: "wc-card-title" }, "🎭 AI Response Simulator"),
            e("p",   { className: "wc-card-desc" },
              "Type what you would say during a wellness call. " +
              "The AI analyzes it for distress keywords and shows what would happen."
            ),
            e("textarea", {
              className:   "wc-sim-input",
              rows:        3,
              placeholder: "e.g. 'I have chest pain and feel dizzy'\nor: 'I am feeling good today'\nor: 'I fell down and need help urgently'",
              value:       simSpeech,
              onChange:    function(ev) { setSimSpeech(ev.target.value); setSimResult(null); },
            }),
            e("button", {
              className: "wc-btn wc-btn-purple",
              onClick:   simulateCall,
              disabled:  simLoading,
            }, simLoading ? "⏳ Analyzing…" : "🤖 Simulate AI Analysis"),

            // Simulation result
            simResult ? e("div", { className: "wc-sim-result " + (simResult.auto_alert ? "wc-sim-alert" : "wc-sim-ok") },
              e("div", { className: "wc-sim-result-header" },
                e("span", { className: "wc-sim-sentiment-icon" },
                  SENTIMENT_COLORS[simResult.sentiment]
                    ? SENTIMENT_COLORS[simResult.sentiment].icon : "😐"
                ),
                e("span", { className: "wc-sim-sentiment-label" },
                  "Sentiment: " + (simResult.sentiment || "neutral").toUpperCase()
                )
              ),
              simResult.keywords && simResult.keywords.length > 0
                ? e("div", { className: "wc-sim-keywords" },
                    "🔍 Detected keywords: ",
                    e("strong", null, simResult.keywords.join(", "))
                  )
                : null,
              simResult.auto_alert
                ? e("div", { className: "wc-sim-alert-msg" },
                    "🚨 Auto-alert triggered! A high-priority Medical request has been created ",
                    "and the nearest 3 volunteers have been notified."
                  )
                : e("div", { className: "wc-sim-ok-msg" },
                    "✅ No distress detected. No alert needed."
                  )
            ) : null
          )
        ),

        // Right: Check history
        e("div", { className: "wc-right" },
          e("div", { className: "wc-card wc-card-logs" },
            e("div", { className: "wc-card-title" },
              "📋 Wellness Check History",
              e("button", {
                className: "wc-refresh-btn",
                onClick:   loadData,
              }, "↺")
            ),

            loading
              ? e("div", { className: "wc-loading" }, "Loading…")
              : logs.length === 0
              ? e("div", { className: "wc-empty" },
                  e("div", { style: { fontSize: "40px", marginBottom: "8px" } }, "🤖"),
                  e("div", null, "No wellness checks yet."),
                  e("div", { style: { fontSize: "12px", color: "#94a3b8", marginTop: "6px" } },
                    "Trigger a call or use the simulator to get started."
                  )
                )
              : e("div", { className: "wc-logs" },
                  logs.map(function(log) {
                    var s = SENTIMENT_COLORS[log.sentiment] || SENTIMENT_COLORS.neutral;
                    return e("div", {
                      key:       log.id,
                      className: "wc-log-item",
                      style:     { borderLeft: "3px solid " + s.border },
                    },
                      e("div", { className: "wc-log-header" },
                        e("span", { className: "wc-log-icon" }, s.icon),
                        e("span", {
                          className: "wc-log-sentiment",
                          style:     { color: s.text }
                        }, log.sentiment.toUpperCase()),
                        log.auto_alert
                          ? e("span", { className: "wc-log-alert-badge" }, "🚨 AUTO ALERT")
                          : null,
                        e("span", { className: "wc-log-time" }, fmtTime(log.created_at))
                      ),
                      log.raw_speech
                        ? e("div", { className: "wc-log-speech" },
                            "\"" + log.raw_speech + "\""
                          )
                        : null,
                      log.keywords
                        ? e("div", { className: "wc-log-keywords" },
                            "Keywords: " + log.keywords
                          )
                        : null,
                      e("div", { className: "wc-log-status" },
                        e("span", {
                          className: "wc-status-badge wc-status-" + log.status,
                        }, log.status)
                      )
                    );
                  })
                )
          )
        )
      )
    )
  );
}

export default WellnessCheck;