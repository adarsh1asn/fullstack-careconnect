import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.js";
import { AuthProvider } from "./context/AuthContext.js";
import reportWebVitals from "./reportWebVitals";

// Suppress 403/401 Axios errors from showing as uncaught runtime error overlays.
// These are handled by api.js interceptor — no need to show them as crashes.
window.addEventListener("unhandledrejection", function(event) {
  var reason = event.reason;
  if (reason && reason.isAxiosError) {
    var status = reason.response && reason.response.status;
    if (status === 403 || status === 401 || status === 404) {
      event.preventDefault(); // stop the red overlay
    }
  }
});

var root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  React.createElement(
    AuthProvider,
    null,
    React.createElement(App, null)
  )
);

reportWebVitals();