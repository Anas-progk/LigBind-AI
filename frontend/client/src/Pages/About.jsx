import React from "react";
import "./About.css";
import aboutBg from "../assets/figma-bg.png";   // your light image
import { useNavigate } from "react-router-dom";

export default function About() {
  const navigate = useNavigate(); // only if you want buttons to navigate

  return (
    <div
      className="about-container"
      style={{ backgroundImage: `url(${aboutBg})` }}
    >
      <div className="about-content">

        {/* Title */}
        <h1 className="about-title">LigBind AI</h1>

        {/* Subtitle */}
        <p className="about-subtitle">
          Accelerating ligand–protein discovery using advanced AI models.
          A futuristic platform for drug researchers and biotech innovators.
        </p>

        {/* What is LigBind */}
        <div className="about-info-card">
          <h2>What is LigBind?</h2>
          <p>
            LigBind AI is an intelligent AI-powered tool that predicts
            ligand–protein binding, visualizes 3D molecular interactions,
            and accelerates computational drug design.
          </p>
        </div>

        {/* Buttons */}
        <div className="about-buttons">
          <button onClick={() => navigate("/login")}>Ribbon Protein</button>
          <button>3D Ligand</button>
          <button onClick={() => navigate("/home")}>Docking Pose</button>
          <button className="btn-primary" onClick={() => navigate("/ml/home")}>Predict</button>
        </div>

        {/* Feature Cards */}
        <div className="about-features">
          <div className="feature-card">
            <h3>AI Prediction</h3>
            <p>
              Quick, accurate ligand-binding scoring using ML models.
            </p>
          </div>

          <div className="feature-card">
            <h3>3D Visualization</h3>
            <p>
              Visualize protein–ligand structures in neon-rendered 3D.
            </p>
          </div>

          <div className="feature-card">
            <h3>High-Speed Results</h3>
            <p>
              Optimized for researchers who need fast, reliable outputs.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
