import React, { useContext } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import PrivateRoute       from "./components/PrivateRoute.js";
import LandingPage        from "./pages/Landingpage.js";
import Login              from "./pages/Login.js";
import Register           from "./pages/Register.js";
import ForgotPassword     from "./pages/ForgotPassword.js";
import Dashboard          from "./pages/Dashboard.js";
import CreateRequest      from "./pages/CreateRequest.js";
import Profile            from "./pages/Profile.js";
import VolunteerDashboard from "./pages/VolunteerDashboard.js";
import Subscription       from "./pages/Subscription.js";
import AdminLogin         from "./pages/Adminlogin.js";
import AdminDashboard     from "./pages/AdminDashboard.js";
import CareCoinWallet     from "./pages/CareCoinWallet.js";
import WellnessCheck      from "./pages/WellnessCheck.js";
import HealthVitals       from "./pages/HealthVitals.js";
import FamilyPortal       from "./pages/FamilyPortal.js";
import NotFound           from "./pages/NotFound.js";

import { AuthContext }    from "./context/AuthContext.js";


var e = React.createElement;

/* PublicRoute: if user is already logged-in, redirect to their dashboard */
function PublicRoute({ children }) {
  var ctx   = useContext(AuthContext);
  var token = localStorage.getItem("token");

  /* Still initialising → don't redirect yet */
  if (!ctx.authReady) return children;

  if (ctx.user && token) {
    var role = ctx.user.role;
    if (role === "volunteer") return e(Navigate, { to: "/volunteer", replace: true });
    if (role === "admin")     return e(Navigate, { to: "/admin",     replace: true });
    return e(Navigate, { to: "/dashboard", replace: true });
  }

  return children;
}

function App() {
  return e(Router, null,
    e(Routes, null,
      /* ── Public routes — redirect to dashboard if already logged in ── */
      e(Route, { path: "/",                element: e(PublicRoute, null, e(LandingPage,    null)) }),
      e(Route, { path: "/login",           element: e(PublicRoute, null, e(Login,          null)) }),
      e(Route, { path: "/register",        element: e(PublicRoute, null, e(Register,       null)) }),
      e(Route, { path: "/admin/login",     element: e(PublicRoute, null, e(AdminLogin,     null)) }),
      e(Route, { path: "/forgot-password", element: e(PublicRoute, null, e(ForgotPassword, null)) }),


      /* ── Protected routes ── */
      e(Route, { path: "/dashboard",      element: e(PrivateRoute, null, e(Dashboard,          null)) }),
      e(Route, { path: "/request",         element: e(PrivateRoute, null, e(CreateRequest,       null)) }),
      e(Route, { path: "/profile",         element: e(PrivateRoute, null, e(Profile,             null)) }),
      e(Route, { path: "/volunteer",       element: e(PrivateRoute, null, e(VolunteerDashboard,  null)) }),
      e(Route, { path: "/subscription",    element: e(PrivateRoute, null, e(Subscription,        null)) }),
      e(Route, { path: "/admin",           element: e(PrivateRoute, null, e(AdminDashboard,      null)) }),
      e(Route, { path: "/carecoinwallet",  element: e(PrivateRoute, null, e(CareCoinWallet,     null)) }),
      e(Route, { path: "/wellnesscheck",   element: e(PrivateRoute, null, e(WellnessCheck,      null)) }),
      e(Route, { path: "/vitals",          element: e(PrivateRoute, null, e(HealthVitals,       null)) }),
      e(Route, { path: "/family",          element: e(PrivateRoute, null, e(FamilyPortal,       null)) }),

      /* ── 404 catch-all ── */
      e(Route, { path: "*", element: e(NotFound, null) })
    )
  );
}

export default App;