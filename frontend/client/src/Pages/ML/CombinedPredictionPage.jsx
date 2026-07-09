import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import "../../styles/ML/global.css";

export default function CombinedPredictionPage() {
  const smiles = localStorage.getItem("smiles");
  const actualLogP = localStorage.getItem("actualLogP");
  const actualPic50 = localStorage.getItem("actualPic50");

  const [searchParams] = useSearchParams();
  const type = searchParams.get("type");

  const [logP, setLogP] = useState(null);
  const [pic50, setPic50] = useState(null);
  const [summary, setSummary] = useState("");

  // Auto-trigger prediction based on URL param (must be before any conditional return)
  useEffect(() => {
    if (!smiles) return;
    if (type === "logp") {
      predictLogP();
    } else if (type === "pic50") {
      predictPic50();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  if (!smiles) {
    return (
      <div className="page-container">
        <h1 className="header">Prediction Panel</h1>
        <div className="card">
          <h3>No SMILES found.</h3>
          <p>Please enter a SMILES string on the Home Page.</p>
        </div>
      </div>
    );
  }
  const predictLogP = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/logp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles }),
      });

      const json = await res.json();
      setLogP(json.logP);
      generateSummary(json.logP, pic50);
    } catch (error) {
      console.error("Error predicting LogP:", error);
    }
  };

  const predictPic50 = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/pic50", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles }),
      });

      const json = await res.json();
      const value = json.pic50 ?? json.pIC50 ?? null;

      if (value === null) {
        alert("API returned no valid pIC50 value.");
        return;
      }

      setPic50(value);
      generateSummary(logP, value);
    } catch (error) {
      console.error("Error predicting pIC50:", error);
    }
  };

  // Auto-trigger prediction based on URL param (must be before any conditional return)
  useEffect(() => {
    if (!smiles) return;
    if (type === "logp") {
      predictLogP();
    } else if (type === "pic50") {
      predictPic50();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  // ----------------------------
  // ADMET SUMMARY LOGIC
  // ----------------------------
  const generateSummary = (logp, ic50) => {
    if (logp === null || ic50 === null) return;

    let safety = "";
    let details = [];

    // LogP interpretation
    if (logp < 0 || logp > 5) {
      details.push("❌ LogP outside safe drug-likeness range (0–5)");
    } else {
      details.push("✔ LogP is in acceptable range (0–5)");
    }

    // pIC50 interpretation
    if (ic50 < 5) {
      details.push("❌ Weak potency (pIC50 < 5)");
    } else if (ic50 < 6) {
      details.push("⚠ Moderate potency (5–6)");
    } else {
      details.push("✔ Strong potency (pIC50 ≥ 6)");
    }

    // Overall judgement
    if (logp >= 0 && logp <= 5 && ic50 >= 6) {
      safety = "✅ This molecule is likely drug-like and safe for further testing.";
    } else if (logp >= 0 && logp <= 5 && ic50 >= 5) {
      safety = "⚠ Potentially acceptable, but potency is borderline.";
    } else {
      safety = "❌ Poor ADMET profile. Not suitable as a drug candidate.";
    }

    setSummary(`${safety}\n\n${details.join("\n")}`);
  };

  return (
    <div className="ml-wrapper">
      <div className="page-container">
        <h1 className="header">Drug Evaluation Panel</h1>

        <div className="card">
          <p>SMILES: <b>{smiles}</b></p>

          <div style={{ display: "flex", gap: "15px", marginTop: "10px" }}>
            <button className="btn-primary" onClick={predictLogP}>
              Predict LogP
            </button>

            <button className="btn-primary" onClick={predictPic50}>
              Predict pIC50
            </button>
          </div>

          {/* Show Results */}
          {logP !== null && (
            <div style={{ marginTop: "20px" }}>
              <h2 style={{ color: "#38bdf8", display: "inline-block", marginRight: "15px" }}>
                Predicted LogP: {typeof logP === 'number' ? logP.toFixed(2) : logP}
              </h2>
              {actualLogP && (
                <h3 style={{ color: "#4ade80", display: "inline-block" }}>
                  (Actual: {actualLogP})
                </h3>
              )}
            </div>
          )}

          {pic50 !== null && (
            <div style={{ marginTop: "10px" }}>
              <h2 style={{ color: "#38bdf8", display: "inline-block", marginRight: "15px" }}>
                Predicted pIC50: {typeof pic50 === 'number' ? pic50.toFixed(2) : pic50}
              </h2>
              {actualPic50 && (
                <h3 style={{ color: "#4ade80", display: "inline-block" }}>
                  (Actual: {actualPic50})
                </h3>
              )}
            </div>
          )}

          {/* Summary Output */}
          {summary && (
            <div
              style={{
                marginTop: "25px",
                padding: "15px",
                background: "#0f172a",
                borderRadius: "10px",
                color: "white",
                whiteSpace: "pre-line",
              }}
            >
              {summary}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
