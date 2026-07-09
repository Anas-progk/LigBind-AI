import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Grid, Link, Button, Paper, TextField, Typography } from "@mui/material";

function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const navigate = useNavigate();

  const handleSignup = (e) => {
    e.preventDefault();

    axios
      .post("http://localhost:3001/signup", {
        username: email, // backend expects username as email
        name,
        email,
        password: "dummy" // backend needs a password field but any is ok
      })
      .then(() => {
        alert("OTP sent to your email");
        setOtp(""); // 🔥 IMPORTANT — clear old value
        setOtpSent(true); // show OTP field
      })
      .catch(() => {
        alert("Email already exists.");
      });
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();

    axios
      .post("http://localhost:3001/verify-otp", {
        username: email,
        otp
      })
      .then(() => {
        alert("OTP verified successfully!");
        navigate("/login");
      })
      .catch(() => {
        alert("Invalid OTP. Please try again.");
      });
  };

  const paperStyle = {
    padding: "2rem",
    margin: "100px auto",
    borderRadius: "1rem",
    boxShadow: "10px 10px 10px",
  };

  const heading = { fontSize: "2.5rem", fontWeight: "600" };
  const row = { display: "flex", marginTop: "2rem" };
  const btnStyle = {
    marginTop: "2rem",
    fontSize: "1.2rem",
    fontWeight: "700",
    backgroundColor: "blue",
    borderRadius: "0.5rem",
  };

  return (
    <Grid align="center" className="wrapper">
      <Paper
        style={paperStyle}
        sx={{
          width: {
            xs: "80vw",
            sm: "50vw",
            md: "40vw",
            lg: "30vw",
            xl: "20vw",
          },
        }}
      >
        <Typography component="h1" variant="h5" style={heading}>
          Signup
        </Typography>

        {!otpSent ? (
          <form onSubmit={handleSignup}>
            <TextField
              style={row}
              fullWidth
              label="Enter Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <TextField
              style={row}
              fullWidth
              label="Enter Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Button style={btnStyle} variant="contained" type="submit">
              SEND OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <TextField
              style={row}
              fullWidth
              label="Enter OTP"
              type="text"
              value={otp} // 🔥 OTP is now clean and controlled
              onChange={(e) => setOtp(e.target.value)}
            />

            <Button style={btnStyle} variant="contained" type="submit">
              VERIFY OTP
            </Button>
          </form>
        )}

        {/* Login text with black/blue styling */}
        <p style={{ marginTop: "1.5rem", color: "black" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "blue", fontWeight: "bold" }}>
            Login
          </Link>
        </p>
      </Paper>
    </Grid>
  );
}

export default SignUp;
