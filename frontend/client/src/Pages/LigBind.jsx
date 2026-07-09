import React from "react";
import "../styles/LigBind.css";
import bg from "../assets/figma-bg.png";

export default function LigBind() {
  return (
    <div className="ligbind-root">
      <div
        className="hero"
        style={{
          backgroundImage: `url(${bg})`,
        }}
      >
        <div className="hero-inner">
          <header className="hero-head">
            <h1 className="title">LigBind.AI</h1>
            <p className="subtitle">
              Accelerating ligand–protein discovery using advanced AI models. A
              futuristic platform for drug researchers and biotech innovators.
            </p>
          </header>

          <section className="info-and-controls">
            <div className="info-box">
              <h2>What is LigBind?</h2>
              <p>
                LigBind AI is an intelligent AI-powered tool that predicts
                ligand–protein binding, visualizes 3D molecular interactions,
                and accelerates computational drug design.
              </p>
            </div>

            <div className="feature-buttons">
              <button className="fbtn" onClick={() => window.location.href = '/ml/home'}>Launch App</button>
            </div>
          </section>

          <section className="cards-row">
            <div className="card">
              <h3>AI Prediction</h3>
              <p>Quick, accurate ligand-binding scoring using ML models.</p>
            </div>

            <div className="card">
              <h3>3D Visualization</h3>
              <p>View protein–ligand structures in beautiful neon 3D.</p>
            </div>

            <div className="card">
              <h3>High-Speed Results</h3>
              <p>Optimized for researchers who need fast, reliable outputs.</p>
            </div>
          </section>
        </div>
      </div >
    </div >
  );
}
