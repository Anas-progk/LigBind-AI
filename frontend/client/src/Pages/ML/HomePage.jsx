import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../../styles/ML/global.css";

export default function HomePage() {
  const [smiles, setSmiles] = useState("");
  const [protein, setProtein] = useState("thrombin");
  const [generatedLigandFile, setGeneratedLigandFile] = useState(null);
  const [selectedSample, setSelectedSample] = useState(null);
  const [predictions, setPredictions] = useState({ logP: null, pic50: null });
  const [loadingPred, setLoadingPred] = useState(false);
  const [showLogP, setShowLogP] = useState(false);
  const [showPic50, setShowPic50] = useState(false);
  const [showProteinDownload, setShowProteinDownload] = useState(false);
  const navigate = useNavigate();

  // REFERENCE DATA FROM test_dataset_full.csv
  const REFERENCE_DATA = {
    thrombin: {
      name: "Sample A",
      smiles: "CCC1CCCCC1n1c(=O)[nH]c2cnc3[nH]ccc3c21",
      actualPic50: 8.44,
      actualLogP: 3.35
    },
    kinase: {
      name: "Sample B",
      smiles: "CS(=O)(=O)c1ccc(Nc2nn(C3CCC(O)CC3C#N)cc2C(N)=O)cc1",
      actualPic50: 8.52,
      actualLogP: 1.35
    },
    protease: {
      name: "Sample C",
      smiles: "CC1OC(OC2CCC3(C)C(CCC4C3CCC3(C)C(C5=CC(=O)OC5)C(O)CC43O)C2)CC(O)C1O",
      actualPic50: 0.0,
      actualLogP: 2.46
    },
    sampleD: {
      name: "Sample D",
      smiles: "C=CCC1(CC(=C)Br)C(=O)NC(=O)NC1=O",
      actualPic50: 0.0,
      actualLogP: 1.16
    }
  };

  const fetchPredictions = async (smilesInput) => {
    if (!smilesInput) return;
    setLoadingPred(true);
    try {
      // Fetch LogP
      const resLogP = await fetch("http://localhost:8000/api/logp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles: smilesInput }),
      });
      const dataLogP = await resLogP.json();

      // Fetch pIC50
      const resPic50 = await fetch("http://localhost:8000/api/pic50", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles: smilesInput }),
      });
      const dataPic50 = await resPic50.json();

      setPredictions({
        logP: dataLogP.logP?.toFixed(2),
        pic50: dataPic50.pIC50?.toFixed(2)
      });
    } catch (err) {
      console.error("Prediction error:", err);
    } finally {
      setLoadingPred(false);
    }
  };

  const handleSampleClick = (key) => {
    const sample = REFERENCE_DATA[key];
    setSmiles(sample.smiles);
    setSelectedSample(sample);
    setGeneratedLigandFile(null);
    // Show visibility when a new sample is picked
    setShowLogP(true);
    setShowPic50(true);
    // Auto-fetch predictions for the sample
    fetchPredictions(sample.smiles);
  };

  const goDocking = () => {
    if (!smiles) return alert("Enter SMILES first!");
    localStorage.setItem("smiles", smiles);
    localStorage.setItem("protein", protein);
    navigate("/ml/docking");
  };

  const goPredictLogP = () => {
    if (!smiles) return alert("Enter SMILES first!");

    localStorage.setItem("smiles", smiles);

    // Clear previous actual values
    localStorage.removeItem("actualLogP");
    localStorage.removeItem("actualPic50");

    // If it's a selected sample, store its actual values
    if (selectedSample && smiles === selectedSample.smiles) {
      if (selectedSample.actualLogP !== undefined && selectedSample.actualLogP !== null) {
        localStorage.setItem("actualLogP", selectedSample.actualLogP);
      }
      if (selectedSample.actualPic50 !== undefined && selectedSample.actualPic50 !== null) {
        localStorage.setItem("actualPic50", selectedSample.actualPic50);
      }
    }

    navigate("/ml/predict?type=logp");
  };

  const goPredictPic50 = () => {
    if (!smiles) return alert("Enter SMILES first!");

    localStorage.setItem("smiles", smiles);

    // Clear previous actual values
    localStorage.removeItem("actualLogP");
    localStorage.removeItem("actualPic50");

    // If it's a selected sample, store its actual values
    if (selectedSample && smiles === selectedSample.smiles) {
      if (selectedSample.actualLogP !== undefined && selectedSample.actualLogP !== null) {
        localStorage.setItem("actualLogP", selectedSample.actualLogP);
      }
      if (selectedSample.actualPic50 !== undefined && selectedSample.actualPic50 !== null) {
        localStorage.setItem("actualPic50", selectedSample.actualPic50);
      }
    }

    navigate("/ml/predict?type=pic50");
  };

  const generateLigandPDB = async () => {
    if (!smiles) return alert("Enter SMILES first!");

    try {
      const res = await fetch("http://localhost:8000/api/save_ligand_pdb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles }),
      });

      const json = await res.json();

      if (json.file) {
        setGeneratedLigandFile(json.file);
        alert(`Ligand PDB generated: ${json.file}`);
      } else {
        alert("Failed to save PDB.");
      }
    } catch (error) {
      console.error("Error saving PDB:", error);
      alert("Failed to connect to server.");
    }
  };

  const downloadLigandPDB = () => {
    if (!generatedLigandFile) return alert("Generate PDB first!");
    window.open(`http://localhost:8000/api/download_ligand/${generatedLigandFile}`, "_blank");
  };

  const downloadProteinPDB = () => {
    window.open(`http://localhost:8000/api/download_protein/${protein}`, "_blank");
  };

  return (
    <div className="ml-wrapper">
      <div className="page-container">
        <h1 className="header">Welcome to LigBind</h1>

        <div className="card" style={{
          width: "40%",
          minWidth: "600px",
          margin: "0 auto",
          borderRadius: "24px",
          border: "1px solid rgba(56, 189, 248, 0.5)",
          boxShadow: "0 0 20px rgba(56, 189, 248, 0.4), 0 0 60px rgba(37, 99, 235, 0.3)"
        }}>

          {/* SMILES Input Section */}
          <h3 style={{ color: "#38bdf8", marginTop: "10px" }}>
            Enter SMILES
          </h3>

          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <input
              type="text"
              className="input-box"
              placeholder={`Select a SMILES for ${protein.toUpperCase()}`}
              value={smiles}
              onChange={(e) => setSmiles(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn-secondary" style={{ padding: "8px 12px", fontSize: "12px" }} onClick={generateLigandPDB}>
              Generate PDB
            </button>
          </div>

          {/* Generated Ligand Download */}
          {generatedLigandFile && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "5px", background: "#1e293b", padding: "8px", borderRadius: "4px" }}>
              <span style={{ color: "#94a3b8", fontSize: "13px" }}>📄 {generatedLigandFile}</span>
              <button className="btn-primary" style={{ padding: "4px 10px", fontSize: "11px" }} onClick={downloadLigandPDB}>
                Download
              </button>
            </div>
          )}

          {/* Protein Selection Section */}
          <label style={{ color: "#93c5fd", marginTop: "20px", display: "block", marginBottom: "5px" }}>
            Select Protein (for docking)
          </label>

          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <select
              className="dropdown"
              value={protein}
              onChange={(e) => {
                setProtein(e.target.value);
                setShowProteinDownload(false);
              }}
              style={{ flex: 1 }}
            >
              <option value="thrombin">Thrombin</option>
              <option value="kinase">Kinase</option>
              <option value="protease">Protease</option>
            </select>
            <button className="btn-secondary" style={{ padding: "8px 12px", fontSize: "12px" }} onClick={() => setShowProteinDownload(true)}>
              Generate PDB
            </button>
          </div>

          {/* Protein Download (Always available for selected protein) */}
          {showProteinDownload && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "5px", background: "#1e293b", padding: "8px", borderRadius: "4px" }}>
              <span style={{ color: "#94a3b8", fontSize: "13px" }}>📄 {protein}_generated.pdb</span>
              <button className="btn-primary" style={{ padding: "4px 10px", fontSize: "11px" }} onClick={downloadProteinPDB}>
                Download
              </button>
            </div>
          )}


          {/* Sample Buttons & Actual/Predicted Display */}
          <div style={{ marginTop: '20px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <span className="badge-label" style={{ alignSelf: 'center' }}>Try Sample:</span>
              {Object.keys(REFERENCE_DATA).map((key) => (
                <button
                  key={key}
                  className="chip-btn"
                  style={{ fontSize: '11px', padding: '4px 10px' }}
                  onClick={() => handleSampleClick(key)}
                >
                  {REFERENCE_DATA[key].name}
                </button>
              ))}
            </div>

            {selectedSample && smiles === selectedSample.smiles && (showLogP || showPic50) && (
              <div style={{ background: "rgba(56, 189, 248, 0.1)", padding: "15px", borderRadius: "8px", border: "1px solid #38bdf8" }}>
                <h4 style={{ margin: "0 0 10px 0", color: "#e2e8f0", fontSize: "14px", borderBottom: "1px solid #334155", paddingBottom: "5px" }}>
                  Actual vs Predicted
                </h4>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "13px", color: "#cbd5e1" }}>
                  {/* pIC50 Row */}
                  {showPic50 && (
                    <>
                      <div>Actual pIC50: <strong style={{ color: "#4ade80" }}>{selectedSample.actualPic50}</strong></div>
                      <div>Predicted pIC50: <strong style={{ color: "#facc15" }}>{loadingPred ? "..." : (predictions.pic50 || "--")}</strong></div>
                    </>
                  )}

                  {/* LogP Row */}
                  {showLogP && (
                    <>
                      <div>Actual LogP: <strong style={{ color: "#4ade80" }}>{selectedSample.actualLogP}</strong></div>
                      <div>Predicted LogP: <strong style={{ color: "#facc15" }}>{loadingPred ? "..." : (predictions.logP || "--")}</strong></div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ marginTop: "20px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button className="btn-primary" onClick={goDocking}>
              Run Docking
            </button>

            <button className="btn-secondary" onClick={goPredictLogP}>
              LogP
            </button>

            <button className="btn-secondary" onClick={goPredictPic50}>
              pIC50
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
