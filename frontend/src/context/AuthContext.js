import React, { createContext, useState } from "react";

export const AuthContext = createContext();

/** Decode JWT payload without a library (base64url → JSON) */
function decodeJwt(token) {
  try {
    var payload = token.split(".")[1];
    var json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch (_) {
    return null;
  }
}

/** Returns true if the token is present AND not yet expired */
function isTokenValid(token) {
  if (!token) return false;
  var decoded = decodeJwt(token);
  if (!decoded || !decoded.exp) return false;
  // exp is in seconds; Date.now() is ms
  return decoded.exp * 1000 > Date.now();
}

export const AuthProvider = function ({ children }) {

  function readSession() {
    try {
      var token  = localStorage.getItem("token");
      var stored = JSON.parse(localStorage.getItem("user") || "null");

      // ✅ Check token is present, valid (not expired), and user data is complete
      if (token && isTokenValid(token) && stored && stored.id && stored.role && stored.email) {
        return stored;
      }
    } catch (_) {}

    // Clear stale / expired session
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return null;
  }

  var [user, setUser] = useState(readSession);

  var login = function (data) {
    if (!data || !data.token || !data.id || !data.role) {
      console.error("AuthContext.login – invalid payload", data);
      return;
    }
    localStorage.setItem("token", data.token);
    localStorage.setItem("user",  JSON.stringify(data));
    setUser(data);
  };

  var logout = function () {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  var clearSession = function () {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  /** Update the cached user object (e.g. after profile edit) */
  var updateUser = function (updatedData) {
    var merged = Object.assign({}, user, updatedData);
    localStorage.setItem("user", JSON.stringify(merged));
    setUser(merged);
  };

  return React.createElement(
    AuthContext.Provider,
    { value: { user: user, login: login, logout: logout,
               clearSession: clearSession, updateUser: updateUser,
               authReady: true } },
    children
  );
};