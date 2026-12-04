// src/pages/CreateRequest.js
/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import API from "../services/api";
import "../styles/CreateRequest.css";

var e = React.createElement;

var ALL_CATEGORIES   = ["Grocery", "Medical", "Tutoring", "Transport", "Cleaning", "Other"];
var URGENCY_OPTIONS  = [
  { value: "low",    label: "🟢 Low — Anytime this week"  },
  { value: "medium", label: "🟡 Medium — Within 2 days"   },
  { value: "high",   label: "🔴 High — Urgent, today!"    },
];

function CreateRequest() {
  var navigate = useNavigate();
  var location = useLocation();
  var initCat  = (location.state && location.state.category) || "Grocery";

  var s1  = useState("");        var title       = s1[0];  var setTitle       = s1[1];
  var s2  = useState(initCat);   var category    = s2[0];  var setCategory    = s2[1];
  var s3  = useState("medium");  var urgency     = s3[0];  var setUrgency     = s3[1];
  var s4  = useState("");        var description = s4[0];  var setDescription = s4[1];
  var s5  = useState("");        var error       = s5[0];  var setError       = s5[1];
  var s6  = useState("");        var success     = s6[0];  var setSuccess     = s6[1];
  var s7  = useState(false);     var loading     = s7[0];  var setLoading     = s7[1];
  var s8  = useState(null);      var subCheck    = s8[0];  var setSubCheck    = s8[1];
  var s9  = useState([]);        var allowedCats = s9[0];  var setAllowedCats = s9[1];

  /* GPS state — "idle" | "fetching" | "ok" | "denied" | "unavailable" */
  var s10 = useState("idle");    var gpsStatus   = s10[0]; var setGpsStatus   = s10[1];
  var s11 = useState(null);      var gpsCoords   = s11[0]; var setGpsCoords   = s11[1];
  /* "ok" means we have a pre-fetched coord ready to attach.
     But we ALWAYS re-fetch fresh at submit time too for accuracy. */

  /* ── Load subscription check ── */
  useEffect(function () {
    var startCat = initCat;
    API.get("/subscription/check/request")
      .then(function (r) {
        var cats = r.data.categories || ALL_CATEGORIES;
        setSubCheck(r.data);
        setAllowedCats(cats);
        if (!cats.includes(startCat)) setCategory(cats[0] || "Grocery");
      })
      .catch(function () { setAllowedCats(ALL_CATEGORIES); });
  }, []);

  /* ── Pre-fetch GPS on mount so it's ready ── */
  useEffect(function () {
    if (!navigator.geolocation) { setGpsStatus("unavailable"); return; }
    setGpsStatus("fetching");
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus("ok");
      },
      function () { setGpsStatus("denied"); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }, []);

  /* ── GPS status indicator shown above the form ── */
  function gpsIndicator() {
    if (gpsStatus === "fetching")
      return e("div", { className: "cr-gps cr-gps-fetching" },
        e("span", { className: "cr-gps-spin" }, "⏳"),
        e("span", null, " Detecting your current location…")
      );
    if (gpsStatus === "ok" && gpsCoords)
      return e("div", { className: "cr-gps cr-gps-ok" },
        e("span", null, "📍 Location ready: "),
        e("span", { style: { fontFamily: "monospace", fontWeight: 700 } },
          gpsCoords.lat.toFixed(5) + ", " + gpsCoords.lng.toFixed(5)
        ),
        e("span", { style: { color: "#86efac" } }, " — Volunteers will see your exact location")
      );
    if (gpsStatus === "denied")
      return e("div", { className: "cr-gps cr-gps-warn" },
        e("span", null, "⚠️ Location access denied. Enable location in your browser for accurate results. "),
        e("button", { className: "cr-gps-retry", type: "button",
            onClick: function () {
              setGpsStatus("fetching"); setGpsCoords(null);
              navigator.geolocation.getCurrentPosition(
                function (pos) { setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGpsStatus("ok"); },
                function () { setGpsStatus("denied"); },
                { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
              );
            }
          }, "Retry GPS"
        )
      );
    if (gpsStatus === "unavailable")
      return e("div", { className: "cr-gps cr-gps-warn" },
        e("span", null, "⚠️ Geolocation not supported on this browser. Using your registered address.")
      );
    return null;
  }

  /* ── Submit: always fetch GPS fresh at moment of submit ── */
  function handleSubmit(ev) {
    ev.preventDefault();
    if (!title.trim()) { setError("Please enter a title."); return; }
    if (allowedCats.length > 0 && !allowedCats.includes(category)) {
      setError("🔒 " + category + " is not available on your plan. Please upgrade.");
      return;
    }
    if (subCheck && !subCheck.allowed) {
      setError("🔒 You've used all " + subCheck.limit + " requests this month. Please upgrade.");
      return;
    }

    setLoading(true); setError(""); setSuccess("");

    /* Always get a FRESH GPS fix at submit time.
       maximumAge: 0  → never use cached location
       enableHighAccuracy: true → GPS chip, not WiFi/cell tower
       If it fails or times out, we still submit with null coords
       (backend falls back to registered address for volunteers). */
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          /* Got fresh coordinates — submit with them */
          doSubmit(pos.coords.latitude, pos.coords.longitude);
        },
        function () {
          /* GPS denied or timed out — submit without coords */
          /* Volunteers will see registered address as fallback */
          doSubmit(null, null);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    } else {
      doSubmit(null, null);
    }
  }

  function doSubmit(lat, lng) {
    /* Update displayed GPS coords if we just got fresh ones */
    if (lat !== null && lng !== null) {
      setGpsCoords({ lat: lat, lng: lng });
      setGpsStatus("ok");
    }

    var payload = {
      title:       title.trim(),
      category:    category,
      urgency:     urgency,
      description: description.trim(),
    };

    if (lat !== null && lng !== null) {
      payload.lat = lat;
      payload.lng = lng;
    }

    API.post("/requests/", payload)
      .then(function () {
        var locMsg = (lat !== null && lng !== null)
          ? " Your GPS location (" + lat.toFixed(5) + ", " + lng.toFixed(5) + ") was captured."
          : " Your registered address will be shown to volunteers.";
        setSuccess("✅ Request submitted!" + locMsg);
        setTitle(""); setDescription("");
        setTimeout(function () { navigate("/dashboard"); }, 2000);
      })
      .catch(function (err) {
        var msg = err.response && err.response.data && err.response.data.msg
          ? err.response.data.msg : "Failed to submit. Try again.";
        setError(msg);
      })
      .finally(function () { setLoading(false); });
  }

  var limitReached = subCheck && !subCheck.allowed;

  return e("div", { className: "cr-root" },

    e("div", { className: "cr-topbar" },
      e("button", { className: "cr-back", onClick: function () { navigate("/dashboard"); } }, "← Back"),
      e("span",   { className: "cr-topbar-title" }, "📋 New Request")
    ),

    e("div", { className: "cr-page" },

      /* Subscription quota */
      subCheck
        ? e("div", { className: "cr-quota" + (limitReached ? " cr-quota-full" : "") },
            limitReached
              ? e("span", null,
                  "🔒 Monthly limit reached (" + subCheck.used + "/" + subCheck.limit + "). ",
                  e("span", { className: "cr-upgrade-link",
                      onClick: function () { navigate("/subscription"); } }, "Upgrade →"))
              : e("span", null,
                  "📋 " + subCheck.used + " / " +
                  (subCheck.limit >= 9999 ? "∞" : subCheck.limit) + " requests this month")
          )
        : null,

      /* GPS indicator */
      gpsIndicator(),

      error   ? e("div", { className: "cr-error"   }, error)   : null,
      success ? e("div", { className: "cr-success" }, success) : null,

      e("form", { onSubmit: handleSubmit, className: "cr-form" },

        e("div", { className: "cr-field" },
          e("label", null, "Request Title *"),
          e("input", {
            type: "text", value: title, disabled: limitReached,
            placeholder: "e.g. Need grocery pickup from D-Mart",
            onChange: function (ev) { setTitle(ev.target.value); }
          })
        ),

        e("div", { className: "cr-row" },
          e("div", { className: "cr-field" },
            e("label", null, "Category"),
            e("select", { value: category, disabled: limitReached,
                onChange: function (ev) { setCategory(ev.target.value); } },
              (allowedCats.length > 0 ? allowedCats : ALL_CATEGORIES).map(function (cat) {
                return e("option", { key: cat, value: cat }, cat);
              })
            )
          ),
          e("div", { className: "cr-field" },
            e("label", null, "Urgency"),
            e("select", { value: urgency, disabled: limitReached,
                onChange: function (ev) { setUrgency(ev.target.value); } },
              URGENCY_OPTIONS.map(function (opt) {
                return e("option", { key: opt.value, value: opt.value }, opt.label);
              })
            )
          )
        ),

        e("div", { className: "cr-field" },
          e("label", null, "Description"),
          e("textarea", {
            value: description, rows: 4, disabled: limitReached,
            placeholder: "Describe what you need in detail…",
            onChange: function (ev) { setDescription(ev.target.value); }
          })
        ),

        e("button", {
          type: "submit",
          className: "cr-btn",
          disabled: loading || limitReached
        }, loading ? "📍 Getting location & submitting…" : "📋 Submit Request")
      )
    )
  );
}

export default CreateRequest;