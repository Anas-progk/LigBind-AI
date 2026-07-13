import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { Grid, Paper, Typography, Button } from "@mui/material";

function VerifyOtp() {
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || localStorage.getItem("pendingEmail");

  useEffect(() => {
    if (!email) {
      navigate("/signup");
    }
  }, [email, navigate]);

  const handleChange = (value, index) => {
    if (!/^[0-9]?$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) inputRefs.current[index + 1].focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handleVerify = (e) => {
    e.preventDefault();
    const finalOtp = otp.join("");

    axios.post("/api/verify-otp", { username: email, otp: finalOtp })
      .then((res) => {
        if (res.data?.ok) {
          localStorage.removeItem("pendingEmail");
          alert("OTP verified successfully.");
          navigate("/login");
        } else {
          alert("Incorrect OTP.");
        }
      })
      .catch((err) => {
        const detail = err?.response?.data?.detail;
        alert(detail || "Error verifying OTP.");
      });
  };

  const handleResend = () => {
    axios.post("/api/resend-otp", { username: email })
      .then(() => alert("OTP resent to your email."))
      .catch((err) => {
        const detail = err?.response?.data?.detail;
        alert(detail || "Failed to resend OTP.");
      });
  };

  const paperStyle = { padding: "2rem", margin: "100px auto", borderRadius: "1rem", boxShadow: "0px 0px 15px black" };
  const heading = { fontSize: "2.5rem", fontWeight: "600", marginBottom: "1rem" };
  const otpBox = {
    width: "50px",
    height: "55px",
    margin: "0.5rem",
    fontSize: "2rem",
    textAlign: "center",
    borderRadius: "8px",
    border: "2px solid gray",
    outline: "none",
  };

  return (
    <Grid align="center">
      <Paper style={paperStyle} sx={{ width: { xs: "90vw", sm: "60vw", md: "40vw", lg: "25vw" } }}>
        <Typography style={heading}>Verify OTP</Typography>

        <p style={{ fontSize: "1.1rem" }}>
          OTP sent to: <b>{email}</b>
        </p>

        <form onSubmit={handleVerify}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            {otp.map((value, index) => (
              <input
                key={index}
                type="text"
                maxLength="1"
                value={value}
                ref={(el) => (inputRefs.current[index] = el)}
                onChange={(e) => handleChange(e.target.value, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                style={otpBox}
              />
            ))}
          </div>

          <Button variant="contained" color="primary" type="submit" style={{ marginTop: "1.5rem" }}>
            Verify OTP
          </Button>
        </form>

        <Button style={{ marginTop: "1rem" }} onClick={handleResend} color="secondary">
          Resend OTP
        </Button>
      </Paper>
    </Grid>
  );
}

export default VerifyOtp;
