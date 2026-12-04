// src/components/SOSButton.js
//
// WHY NOT accuracy > 500 check:
//   Desktop browsers have no GPS chip.  They fall back to IP-based geolocation
//   which reports coords that can be thousands of km off — but still reports
//   accuracy: ~100m or less.  The browser lies.  accuracy checks are useless.
//
// THE REAL FIX — detect the device type:
//   MOBILE  → has a real GPS chip → use navigator.geolocation directly
//   DESKTOP → no GPS chip         → skip geolocation entirely, show map picker
//
// Map picker uses Leaflet + OpenStreetMap (free, no API key).
// User clicks their exact spot → pin drops → address geocoded via Nominatim.

import React, { useState, useEffect, useRef } from "react";
import API from "../services/api";

var e = React.createElement;

// ── Device detection ──────────────────────────────────────────────────────────
// Checks userAgent for known mobile/tablet strings.
// Everything else (Windows, Mac, Linux, ChromeOS) is treated as desktop.
// We do NOT use accuracy checks — they lie on desktop.
function isMobile() {
  return /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(
    navigator.userAgent
  );
}

// ── Load Leaflet from CDN once ────────────────────────────────────────────────
function loadLeaflet() {
  return new Promise(function (resolve) {
    if (window.L) { resolve(window.L); return; }

    var link = document.createElement("link");
    link.rel  = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    var script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = function () { resolve(window.L); };
    document.head.appendChild(script);
  });
}

// ── Map Picker Modal (desktop only) ───────────────────────────────────────────
function MapPickerModal(props) {
  var mapRef     = useRef(null);
  var leafletMap = useRef(null);
  var markerRef  = useRef(null);

  var s1 = useState(null);  var picked   = s1[0]; var setPicked   = s1[1];
  var s2 = useState(true);  var loading  = s2[0]; var setLoading  = s2[1];
  var s3 = useState("");    var addrText = s3[0]; var setAddrText = s3[1];

  useEffect(function () {
    var alive = true;

    loadLeaflet().then(function (L) {
      if (!alive || !mapRef.current) return;

      // Default center: India
      var map = L.map(mapRef.current).setView([20.5937, 78.9629], 5);
      leafletMap.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      // Try to roughly center the map on user's city via IP geolocation.
      // This is ONLY for panning the map view — the pin is set by the user's click.
      // IP geolocation is good enough for "roughly center on the right country/city".
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          function (pos) {
            if (!alive) return;
            map.setView([pos.coords.latitude, pos.coords.longitude], 13);
          },
          function () { /* ignore — India default is fine */ },
          { enableHighAccuracy: false, timeout: 5000 }
        );
      }

      setLoading(false);

      // User clicks map → drop/move pin → reverse geocode address
      map.on("click", function (ev) {
        var lat = ev.latlng.lat;
        var lng = ev.latlng.lng;

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], {
            title: "SOS location",
          }).addTo(map);
        }

        setPicked({ lat: lat, lng: lng });
        setAddrText("📍 Getting address…");

        fetch(
          "https://nominatim.openstreetmap.org/reverse?format=json&lat=" +
            lat + "&lon=" + lng,
          { headers: { "Accept-Language": "en" } }
        )
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (alive && data && data.display_name) {
              setAddrText(data.display_name);
            }
          })
          .catch(function () { setAddrText(""); });
      });
    });

    return function () {
      alive = false;
      if (leafletMap.current) {
        leafletMap.current.remove();
        leafletMap.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return e("div", {
    style: {
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.70)",
      zIndex: 9999,
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "16px",
    },
  },
    e("div", {
      style: {
        background: "#fff", borderRadius: "20px",
        width: "100%", maxWidth: "560px",
        boxShadow: "0 24px 64px rgba(0,0,0,0.35)",
        fontFamily: "'DM Sans', sans-serif",
        overflow: "hidden",
        display: "flex", flexDirection: "column",
        maxHeight: "90vh",
      },
    },

      // Header
      e("div", { style: { padding: "18px 20px 14px", borderBottom: "1px solid #f1f5f9" } },
        e("h3", {
          style: { color: "#dc2626", margin: "0 0 4px", fontFamily: "'Sora',sans-serif", fontSize: "17px" },
        }, "🚨 SOS — Pin Your Exact Location"),
        e("p", { style: { color: "#64748b", fontSize: "13px", margin: 0 } },
          "👆 Click on the map to drop a pin at your location, then press Send SOS.")
      ),

      // Map
      e("div", { style: { position: "relative", flex: 1, minHeight: "320px" } },
        loading
          ? e("div", {
              style: {
                position: "absolute", inset: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#94a3b8", fontSize: "14px",
              },
            }, "⏳ Loading map…")
          : null,
        e("div", { ref: mapRef, style: { width: "100%", height: "320px" } })
      ),

      // Address feedback
      picked
        ? e("div", {
            style: {
              padding: "10px 20px", background: "#f0fdf4",
              borderTop: "1px solid #bbf7d0",
              fontSize: "12px", color: "#166534",
            },
          },
            e("strong", null, "📍 Selected: "),
            addrText || ("Lat " + picked.lat.toFixed(5) + ", Lng " + picked.lng.toFixed(5))
          )
        : e("div", {
            style: {
              padding: "10px 20px", background: "#fffbeb",
              borderTop: "1px solid #fde68a",
              fontSize: "12px", color: "#92400e",
            },
          }, "⚠️ No location selected. Click anywhere on the map above."),

      // Buttons
      e("div", {
        style: {
          padding: "14px 20px", display: "flex", gap: "10px",
          borderTop: "1px solid #f1f5f9",
        },
      },
        e("button", {
          onClick:  function () { props.onCoords(picked.lat, picked.lng, addrText); },
          disabled: !picked,
          style: {
            flex: 1, padding: "13px",
            background: picked ? "#dc2626" : "#fca5a5",
            color: "#fff", border: "none", borderRadius: "11px",
            fontWeight: 700, fontSize: "14px",
            cursor: picked ? "pointer" : "not-allowed",
            fontFamily: "'DM Sans', sans-serif",
            transition: "background 0.2s",
          },
        }, "🚨 Send SOS" + (picked ? "" : " (select location first)")),

        e("button", {
          onClick: props.onCancel,
          style: {
            padding: "13px 18px", background: "#f1f5f9",
            color: "#374151", border: "none", borderRadius: "11px",
            fontWeight: 600, fontSize: "14px", cursor: "pointer",
            fontFamily: "'DM Sans', sans-serif",
          },
        }, "Cancel")
      )
    )
  );
}

// ── Main SOSButton ─────────────────────────────────────────────────────────────
function SOSButton() {
  var s1 = useState(false); var sending = s1[0]; var setSending = s1[1];
  var s2 = useState(false); var pulse   = s2[0]; var setPulse   = s2[1];
  var s3 = useState(false); var showMap = s3[0]; var setShowMap = s3[1];

  // Pulse animation on the red ring
  useEffect(function () {
    var iv = setInterval(function () {
      setPulse(function (p) { return !p; });
    }, 1200);
    return function () { clearInterval(iv); };
  }, []);

  // POST to backend
  function doSend(lat, lng, label) {
    setSending(true);
    setShowMap(false);

    var message = label
      ? "🚨 Emergency! I need help at: " + label
      : "🚨 Emergency! I need help immediately!";

    API.post("/sos/trigger", { lat: lat, lng: lng, message: message })
      .then(function (res) {
        var link =
          (res.data && res.data.maps_link) ||
          "https://maps.google.com/?q=" + lat + "," + lng + "&z=17";
        alert(
          "🚨 SOS Sent Successfully!\n\n" +
          "All volunteers have been notified.\n" +
          "Your location: " + link
        );
      })
      .catch(function (err) {
        var msg =
          (err.response && err.response.data && err.response.data.msg) ||
          "Server error. Please try again.";
        alert("❌ Failed to send SOS: " + msg);
      })
      .finally(function () { setSending(false); });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CORE LOGIC:
  //
  //   MOBILE  → use real device GPS.  Phone has a GPS chip → accurate coords.
  //             If GPS fails (user denied), fall back to map picker.
  //
  //   DESKTOP → skip geolocation entirely.  Laptops/PCs have no GPS chip.
  //             The browser falls back to IP geolocation which reports
  //             accuracy ~100m but can be off by thousands of km.
  //             Do NOT use accuracy checks — the browser lies on desktop.
  //             Always go straight to the interactive map picker.
  // ─────────────────────────────────────────────────────────────────────────
  function handleClick() {
    if (!window.confirm("🚨 Send Emergency SOS?\nVolunteers nearby will be notified with your location.")) {
      return;
    }

    if (isMobile()) {
      // ── Mobile: real GPS ────────────────────────────────────────────────
      if (!navigator.geolocation) {
        // No geolocation API at all → fall back to map picker
        setShowMap(true);
        return;
      }
      setSending(true);
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          // Success — real GPS coords from phone hardware
          setSending(false);
          doSend(pos.coords.latitude, pos.coords.longitude, null);
        },
        function () {
          // User denied or timeout → fall back to map picker
          setSending(false);
          setShowMap(true);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    } else {
      // ── Desktop/laptop: always map picker ───────────────────────────────
      // Never call geolocation here — IP-based result is useless for emergencies.
      setShowMap(true);
    }
  }

  return e(React.Fragment, null,

    showMap
      ? e(MapPickerModal, {
          onCoords: doSend,
          onCancel: function () { setShowMap(false); setSending(false); },
        })
      : null,

    e("div", { className: "sos-wrapper" },
      e("div", { className: "sos-pulse-ring" + (pulse ? " sos-pulse-active" : "") }),
      e("button", {
        className: "sos-float-btn" + (sending ? " sos-sending" : ""),
        onClick:   handleClick,
        disabled:  sending,
        title:     "Send Emergency SOS Alert",
      },
        sending
          ? e("span", { className: "sos-sending-spinner" }, "⏳")
          : e(React.Fragment, null,
              e("span", { className: "sos-icon" },  "🚨"),
              e("span", { className: "sos-label" }, "SOS")
            )
      )
    )
  );
}

export default SOSButton;