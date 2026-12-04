import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
  timeout: 15000,
});

// Attach JWT token to every request
API.interceptors.request.use(function(req) {
  var token = localStorage.getItem("token");
  if (token) {
    req.headers["Authorization"] = "Bearer " + token;
  }
  return req;
});

// Global response error handler
// ONLY 401 = token expired/invalid → clear session and go to login
// 403 = wrong role for this endpoint → let the component handle it (do NOT redirect)
API.interceptors.response.use(
  function(res) { return res; },
  function(error) {
    var status = error.response && error.response.status;
    if (status === 401) {
      if (!window.location.pathname.includes("/login")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default API;