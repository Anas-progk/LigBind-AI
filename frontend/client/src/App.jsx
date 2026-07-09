import { React, useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";

import Login from "./Components/Login";
import SignUp from "./Components/Signup";
import { Navbar } from "./Components/Navbar";
import VerifyOtp from "./Components/VerifyOtp";

// Original pages (preserved)
import LigBind from "./Pages/LigBind";
import About from "./Pages/About";
import MLHomePage from "./Pages/ML/HomePage";
import MLDockingPage from "./Pages/ML/DockingPage";
import MLCombinedPredictionPage from "./Pages/ML/CombinedPredictionPage";

// New App UI pages
import MainLayout from "./Pages/AppUI/MainLayout";
import Dashboard from "./Pages/AppUI/Dashboard";
import AnalysisWorkflow from "./Pages/AppUI/AnalysisWorkflow";
import Results from "./Pages/AppUI/Results";
import History from "./Pages/AppUI/History";

import axios from "axios";

// Smart layout: shows Navbar only on non-/ui routes
function LegacyLayout({ isLoggedIn, setIsLoggedIn }) {
  const location = useLocation();
  // Never show legacy Navbar on new UI routes
  if (location.pathname.startsWith("/ui")) {
    return <Outlet />;
  }
  return (
    <>
      <Navbar isLoggedIn={isLoggedIn} setIsLoggedIn={setIsLoggedIn} />
      <Outlet />
    </>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios
        .get(`http://localhost:3001/me?token=${token}`)
        .then((response) => {
          if (response.data && response.data.username) {
            localStorage.setItem("username", response.data.username);
            setIsLoggedIn(true);
            setVerified(true);
          } else {
            setIsLoggedIn(false);
            setVerified(false);
          }
        })
        .catch(() => {
          setIsLoggedIn(false);
          setVerified(false);
          localStorage.removeItem("token");
        });
    } else {
      setIsLoggedIn(false);
      setVerified(false);
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        {/* All routes go through LegacyLayout which hides Navbar for /ui/* */}
        <Route element={<LegacyLayout isLoggedIn={isLoggedIn} setIsLoggedIn={setIsLoggedIn} />}>
          <Route path="/" element={isLoggedIn ? <Navigate to="/ui/dashboard" /> : <Navigate to="/login" />} />
          <Route path="/login" element={isLoggedIn ? <Navigate to="/ui/dashboard" /> : <Login setIsLoggedIn={setIsLoggedIn} />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/verify-otp" element={isLoggedIn && !verified ? <VerifyOtp /> : <Navigate to="/ui/dashboard" />} />
          <Route path="/home" element={<Navigate to="/ui/dashboard" />} />
          <Route path="/ligbind" element={<LigBind />} />
          <Route path="/about" element={<About />} />

          {/* Old ML Routes preserved */}
          <Route path="/ml/home" element={<MLHomePage />} />
          <Route path="/ml/docking" element={<MLDockingPage />} />
          <Route path="/ml/predict" element={<MLCombinedPredictionPage />} />

          {/* New App UI Routes (MainLayout has its own sidebar - no Navbar) */}
          <Route path="/ui" element={isLoggedIn ? <MainLayout /> : <Navigate to="/login" />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="analysis" element={<AnalysisWorkflow />} />
            <Route path="results" element={<Results />} />
            <Route path="history" element={<History />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

