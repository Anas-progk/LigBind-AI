import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Grid, Link, Button, Paper, TextField, Typography } from "@mui/material";

function Login({ setIsLoggedIn }) {
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();

    axios
      .post("http://localhost:3001/login", {
        username: emailOrUsername,
        password: password // any password allowed
      })
      .then((res) => {
        if (res.data.ok) {
          localStorage.setItem("token", res.data.token);
          localStorage.setItem("username", emailOrUsername);
          setIsLoggedIn(true);
          navigate("/home");
        } else {
          alert("Invalid login details.");
        }
      })
      .catch((err) => {
        if (err.response) {
          // ❗ backend says user not found
          if (err.response.status === 401) {
            alert("User not found. Please sign up first.");
          } else {
            alert("Login failed. Server error.");
          }
        } else {
          alert("Network error. Please check your connection.");
        }
      });
  };

  const paperStyle = {
    padding: "2rem",
    margin: "100px auto",
    borderRadius: "1rem",
    boxShadow: "10px 10px 10px",
  };

  return (
    <Grid align="center">
      <Paper style={paperStyle}>
        <Typography component="h1" variant="h5" style={{ fontSize: "2.5rem", fontWeight: "600" }}>
          Login
        </Typography>

        <form onSubmit={handleLogin}>
          <TextField
            label="Email or Username"
            fullWidth
            variant="outlined"
            placeholder="Enter Email or Username"
            onChange={(e) => setEmailOrUsername(e.target.value)}
            style={{ marginTop: "2rem" }}
            required
          />

          <TextField
            label="Password"
            fullWidth
            variant="outlined"
            type="password"
            placeholder="Enter any password"
            onChange={(e) => setPassword(e.target.value)}
            style={{ marginTop: "1.5rem" }}
            required
          />

          <Button
            style={{
              marginTop: "2rem",
              fontSize: "1.2rem",
              fontWeight: "700",
              backgroundColor: "blue",
              borderRadius: "0.5rem",
            }}
            variant="contained"
            type="submit"
          >
            Login
          </Button>
        </form>

        <p style={{ marginTop: "1.5rem", color: "black" }}>
          Don't have an account? <Link href="/signup">Sign Up</Link>
        </p>

      </Paper>
    </Grid>
  );
}

export default Login;
