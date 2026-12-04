import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api.js";

var e = React.createElement;

function Register() {
  var [name,     setName]     = useState("");
  var [email,    setEmail]    = useState("");
  var [password, setPassword] = useState("");
  var [showPass, setShowPass] = useState(false);
  var [role,     setRole]     = useState("elderly");
  var [phone,    setPhone]    = useState("");
  var [location, setLocation] = useState("");
  var [volunteerDocType, setVolunteerDocType] = useState("Aadhaar");
  var [volunteerDocNumber, setVolunteerDocNumber] = useState("");
  var [aadhaarNumber, setAadhaarNumber] = useState("");
  var [panNumber, setPanNumber] = useState("");
  var [error,    setError]    = useState("");
  var [loading,  setLoading]  = useState(false);

  var navigate = useNavigate();

  function handleRegister(ev) {
    ev.preventDefault();
    setError("");

    if (/\d/.test(name)) {
      setError("Full Name cannot contain numbers.");
      return;
    }

    // Client-side email format check
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address (e.g. you@example.com).");
      return;
    }

    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }

    if (role === "volunteer") {
      var idNumber = (volunteerDocNumber || aadhaarNumber || panNumber || "").trim();
      if (!idNumber) {
        setError("Volunteer identity proof is required. Please enter Aadhaar or PAN details.");
        return;
      }
      if (volunteerDocType === "Aadhaar" && aadhaarNumber && aadhaarNumber.replace(/\D/g, "").length !== 12) {
        setError("Aadhaar number must be exactly 12 digits.");
        return;
      }
    }

    setLoading(true);
    API.post("/auth/register", {
      name: name,
      email: email,
      password: password,
      role: role,
      phone: phone,
      location: location,
      document_type: role === "volunteer" ? volunteerDocType : "",
      document_number: role === "volunteer" ? (volunteerDocNumber || aadhaarNumber || panNumber) : "",
      aadhaar_number: role === "volunteer" ? aadhaarNumber : "",
      pan_number: role === "volunteer" ? panNumber : ""
    })
      .then(function() {
        navigate("/login");
      })
      .catch(function(err) {
        setError((err.response && err.response.data && err.response.data.msg) || "Registration failed.");
      })
      .finally(function() { setLoading(false); });
  }


  return e("div", { className:"auth-page" },
    e("div", { className:"auth-card", style:{maxWidth:440} },

      /* Back buttons */
      e("div", { style: { display: "flex", gap: 15, marginBottom: 20 } },
        e("button", {
          type: "button",
          style: {
            display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
            color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer",
            padding: 0, fontFamily: "inherit"
          },
          onClick: function () { navigate("/"); }
        },
          e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" },
            e("polyline", { points: "15 18 9 12 15 6" })
          ),
          " Back to Home"
        ),
        e("button", {
          type: "button",
          style: {
            display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
            color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer",
            padding: 0, fontFamily: "inherit"
          },
          onClick: function () { navigate("/login"); }
        },
          e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" },
            e("circle", { cx: "12", cy: "12", r: "10" }),
            e("polyline", { points: "12 8 8 12 12 16" }),
            e("line", { x1: "16", y1: "12", x2: "8", y2: "12" })
          ),
          " Back to Login"
        )
      ),

      e("div", { className:"auth-logo" }, "🤝"),
      e("h2",  { className:"auth-title" }, "Create Account"),
      e("p",   { className:"auth-sub"   }, "Join CareConnect today"),

      e("form", { onSubmit:handleRegister, noValidate:true },

        e("div",{className:"auth-field"},
          e("label",{className:"auth-label"},"Full Name *"),
          e("input",{className:"auth-input",required:true,value:name,
            onChange:function(ev){setName(ev.target.value);},placeholder:"Your full name",disabled:loading})
        ),

        e("div",{className:"auth-field"},
          e("label",{className:"auth-label"},"Email *"),
          e("input",{className:"auth-input",type:"email",required:true,value:email,
            onChange:function(ev){setEmail(ev.target.value);},placeholder:"you@example.com",disabled:loading})
        ),

        e("div", { className: "auth-field" },
          e("label", { className: "auth-label" }, "Password *"),
          e("div", { className: "auth-pass-wrap" },
            e("input", {
              className: "auth-input auth-pass-input",
              type: showPass ? "text" : "password",
              required: true,
              minLength: 6,
              value: password,
              onChange: function (ev) { setPassword(ev.target.value); },
              placeholder: "Min. 6 characters",
              disabled: loading
            }),
            e("button", {
              type: "button",
              className: "auth-eye-btn",
              tabIndex: -1,
              onClick: function () { setShowPass(function (p) { return !p; }); },
              title: showPass ? "Hide password" : "Show password"
            },
              showPass
                ? e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
                    e("path", { d: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" }),
                    e("path", { d: "M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" }),
                    e("line", { x1: 1, y1: 1, x2: 23, y2: 23 })
                  )
                : e("svg", { xmlns: "http://www.w3.org/2000/svg", width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
                    e("path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }),
                    e("circle", { cx: 12, cy: 12, r: 3 })
                  )
            )
          )
        ),

        e("div",{className:"auth-field"},
          e("label",{className:"auth-label"},"Phone"),
          e("input",{className:"auth-input",type:"tel",maxLength:10,value:phone,
            onChange:function(ev){
              var val = ev.target.value.replace(/\\D/g, "");
              setPhone(val);
            },placeholder:"9876543210",disabled:loading})
        ),

        e("div",{className:"auth-field"},
          e("label",{className:"auth-label"},"Address / Location"),
          e("input",{className:"auth-input",value:location,
            onChange:function(ev){setLocation(ev.target.value);},placeholder:"e.g. Andheri West, Mumbai",disabled:loading})
        ),

        e("div", { className: "auth-field" },
          e("label", { className: "auth-label" }, "Register As"),
          e("div", { className: "auth-role-grid" },
            [
              { id: "elderly",  ico: "👵", name: "User (Elderly)" },
              { id: "parent",   ico: "👨‍👩‍👧", name: "Parent" },
              { id: "volunteer", ico: "💛", name: "Volunteer" }
            ].map(function(r) {
              return e("div", {
                key: r.id,
                className: "auth-role-card" + (role === r.id ? " auth-role-card-active" : ""),
                onClick: function() { setRole(r.id); }
              },
                e("span", { className: "auth-role-icon" }, r.ico),
                e("span", { className: "auth-role-name" }, r.name)
              );
            })
          )
        ),

        role === "volunteer" ? e("div", { className: "auth-volunteer-proof", style: { marginTop: 8, display: "grid", gap: 12 } },
          e("div", { className: "auth-field" },
            e("label", { className: "auth-label" }, "Volunteer Verification ID"),
            e("select", {
              className: "auth-input",
              value: volunteerDocType,
              onChange: function (ev) { setVolunteerDocType(ev.target.value); },
              disabled: loading,
              style: { cursor: "pointer" }
            },
              e("option", { value: "Aadhaar" }, "Aadhaar"),
              e("option", { value: "PAN" }, "PAN Card"),
              e("option", { value: "Driving License" }, "Driving License"),
              e("option", { value: "Passport" }, "Passport")
            )
          ),
          e("div", { className: "auth-field" },
            e("label", { className: "auth-label" }, volunteerDocType === "Aadhaar" ? "Aadhaar Number *" : volunteerDocType === "PAN" ? "PAN Number *" : "ID Number *"),
            e("input", {
              className: "auth-input",
              value: volunteerDocNumber,
              onChange: function (ev) {
                var val = ev.target.value;
                if (volunteerDocType === "Aadhaar") val = val.replace(/\D/g, "").slice(0, 12);
                setVolunteerDocNumber(val);
              },
              placeholder: volunteerDocType === "Aadhaar" ? "12-digit Aadhaar number" : volunteerDocType === "PAN" ? "ABCDE1234F" : "Enter your government ID number",
              disabled: loading
            })
          ),
          e("div", { className: "auth-field" },
            e("label", { className: "auth-label" }, "Aadhaar Number"),
            e("input", {
              className: "auth-input",
              value: aadhaarNumber,
              onChange: function (ev) { setAadhaarNumber(ev.target.value.replace(/\D/g, "").slice(0, 12)); },
              placeholder: "Optional if using PAN",
              disabled: loading
            })
          ),
          e("div", { className: "auth-field" },
            e("label", { className: "auth-label" }, "PAN Number"),
            e("input", {
              className: "auth-input",
              value: panNumber,
              onChange: function (ev) { setPanNumber(ev.target.value.toUpperCase().slice(0, 10)); },
              placeholder: "Optional if using Aadhaar",
              disabled: loading
            })
          )
        ) : null,

        error ? e("div",{className:"auth-error"},e("span",null,"⚠️ "),error) : null,

        e("button",{
          type:"submit",
          className:"auth-btn"+(loading?" auth-btn-loading":""),
          disabled:loading||!name.trim()||!email.trim()||!password.trim()
        },
          loading ? e("span",null,e("span",{className:"auth-spinner"})," Creating account…") : "Create Account"
        ),

        e("p",{className:"auth-footer"},
          "Already have an account? ",
          e(Link,{to:"/login",className:"auth-link"},"Sign in")
        )
      )
    )
  );
}

export default Register;