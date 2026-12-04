import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.js";

function PrivateRoute({ children }) {
  var ctx   = useContext(AuthContext);
  var token = localStorage.getItem("token");

  /* User object in context AND token in storage = authenticated */
  if (ctx.user && token) return children;

  /* Not authenticated → go to login */
  return React.createElement(Navigate, { to: "/login", replace: true });
}

export default PrivateRoute;