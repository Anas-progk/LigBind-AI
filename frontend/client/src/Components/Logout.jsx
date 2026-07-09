import React from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@mui/material";

function Logout({ setIsLoggedIn }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    axios
      .post("http://localhost:3001/logout")
      .then((res) => {
        if (res.status === 200) {
          localStorage.removeItem("token");
          setIsLoggedIn(false);
          navigate("/login");
        } else {
          alert("Logout failed.");
        }
      })
      .catch((err) => {
        console.log("LOGOUT ERROR:", err);
        alert("Logout failed. Try again.");
      });
  };

  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <Button
        variant="contained"
        color="error"
        onClick={handleLogout}
        style={{ marginTop: "5px" }}   // your position adjustment stays ✨
      >
        LOGOUT
      </Button>
    </div>
  );
}

export default Logout;
