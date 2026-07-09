import { useState, useRef, useEffect } from "react";
import * as NGL from "ngl";
import "../../styles/ML/global.css";

export default function DockingPage() {
  const [results, setResults] = useState(null);
  const [activeProtein, setActiveProtein] = useState("thrombin");
  const [spinning, setSpinning] = useState(false);
  const [loading, setLoading] = useState(false);

  // State for SMILES input
  const [smiles, setSmiles] = useState(localStorage.getItem("smiles") || "");

  const stageRef = useRef(null);
  const surfaceReprRef = useRef(null);

  // REFERENCE DATA FOR COMPARISON
  const REFERENCE_DATA = {
    thrombin: {
      name: "Sample A",
      smiles: "CCC1CCCCC1n1c(=O)[nH]c2cnc3[nH]ccc3c21",
      logP: 3.35,
      affinity: "N/A",
      pIC50: 8.44,
      desc: "Fast docking test sample."
    },
    kinase: {
      name: "Sample B",
      smiles: "CS(=O)(=O)c1ccc(Nc2nn(C3CCC(O)CC3C#N)cc2C(N)=O)cc1",
      logP: 1.35,
      affinity: "N/A",
      pIC50: 8.52,
      desc: "Fast docking test sample."
    },
    protease: {
      name: "Sample C",
      smiles: "CC1OC(OC2CCC3(C)C(CCC4C3CCC3(C)C(C5=CC(=O)OC5)C(O)CC43O)C2)CC(O)C1O",
      logP: 2.46,
      affinity: "N/A",
      pIC50: 0.0,
      desc: "Fast docking test sample."
    },
    sampleD: {
      name: "Sample D",
      smiles: "C=CCC1(CC(=C)Br)C(=O)NC(=O)NC1=O",
      logP: 1.16,
      affinity: "N/A",
      pIC50: 0.0,
      desc: "Fast docking test sample."
    }
  };

  // Find matched sample for display
  const matchedSampleKey = Object.keys(REFERENCE_DATA).find(key => REFERENCE_DATA[key].smiles === smiles);
  // matchedSample available via: matchedSampleKey ? REFERENCE_DATA[matchedSampleKey] : null

  // Suppress specific NGL/Three.js warnings
  useEffect(() => {
    const originalWarn = console.warn;
    console.warn = (...args) => {
      if (args[0] && typeof args[0] === 'string' && args[0].includes('useLegacyLights')) return;
      originalWarn(...args);
    };
    return () => {
      console.warn = originalWarn;
    };
  }, []);

  // Load saved docking state
  useEffect(() => {
    const saved = localStorage.getItem("docking_results");
    const active = localStorage.getItem("docking_active_protein") || "thrombin";

    if (saved) {
      const parsed = JSON.parse(saved);
      setResults(parsed);
      setActiveProtein(active);
      // Delay loading 3D until user scrolls or it's visible, but we load it here for readiness
      setTimeout(() => load3D(parsed[active]), 500);
    }
  }, []);

  // Update localStorage when smiles changes
  useEffect(() => {
    localStorage.setItem("smiles", smiles);
  }, [smiles]);

  const handleSampleClick = (sampleSmiles) => {
    setSmiles(sampleSmiles);
  };

  const runDocking = async () => {
    if (!smiles) {
      alert("Please enter a SMILES string first.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/api/docking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles, protein: activeProtein }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(`Docking failed: ${err.detail || "Unknown error"}`);
        setLoading(false);
        return;
      }

      const json = await res.json();
      setResults(json);

      localStorage.setItem("docking_results", JSON.stringify(json));
      localStorage.setItem("docking_active_protein", activeProtein);

      // Wait for render to ensure viewport exists
      setTimeout(() => {
        if (json[activeProtein]) {
          load3D(json[activeProtein]);
        } else {
          // Fallback if the specific protein key isn't in the response, though it should be
          console.warn(`Results for ${activeProtein} not found in response, defaulting to first available.`);
          const firstKey = Object.keys(json)[0];
          if (firstKey) {
            setActiveProtein(firstKey);
            load3D(json[firstKey]);
          }
        }
      }, 100);

    } catch (error) {
      console.error("Docking error:", error);
      alert("Failed to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const load3D = async (proteinData) => {
    console.log("load3D called with:", proteinData);
    const container = document.getElementById("viewport");
    if (!container) {
      console.warn("Viewport not found");
      return;
    }
    if (!proteinData) {
      console.warn("No protein data to load");
      return;
    }

    // Clear previous
    container.innerHTML = "";

    const stage = new NGL.Stage("viewport", {
      backgroundColor: "black",
      fog: false,
    });

    stageRef.current = stage;

    // Handle window resize
    const handleResize = () => stage.handleResize();
    window.addEventListener("resize", handleResize);

    // Load receptor
    if (proteinData.receptor_pdb) {
      const recBlob = new Blob([proteinData.receptor_pdb], { type: "text/plain" });
      const recURL = URL.createObjectURL(recBlob);
      const recObj = await stage.loadFile(recURL, { ext: "pdb" });

      recObj.addRepresentation("cartoon", {
        colorScheme: "chainname",
        opacity: 0.95,
        quality: "medium",
      });
    } else {
      console.error("Missing receptor_pdb in proteinData");
    }

    surfaceReprRef.current = null;

    // Load ligand
    if (proteinData.ligand_pdbqt) {
      const ligBlob = new Blob([proteinData.ligand_pdbqt], { type: "text/plain" });
      const ligURL = URL.createObjectURL(ligBlob);
      const ligObj = await stage.loadFile(ligURL, { ext: "pdbqt" });

      ligObj.addRepresentation("ball+stick", {
        scale: 1.7,
        quality: "medium",
      });
    } else {
      console.error("Missing ligand_pdbqt in proteinData");
    }

    stage.autoView(1500);
    stage.setSpin(false);
  };

  const handleTabSwitch = (p) => {
    setActiveProtein(p);
    localStorage.setItem("docking_active_protein", p);
    load3D(results[p]);
  };

  const toggleSpin = () => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.setSpin(!spinning);
    setSpinning(!spinning);
  };

  const toggleSurface = () => {
    const stage = stageRef.current;
    if (!surfaceReprRef.current) {
      const comp = stage.compList[0];
      surfaceReprRef.current = comp.addRepresentation("surface", {
        opacity: 0.12,
        quality: "low",
      });
    } else {
      const p = surfaceReprRef.current.getParameters();
      surfaceReprRef.current.setVisibility(!p.visible);
    }
  };

  // ============================
  // DOCKING SUMMARY LOGIC
  // ============================
  const getDockingSummary = () => {
    if (!results || !activeProtein || !results[activeProtein]) return "";

    const affinity = results[activeProtein].affinity;

    let strength = "";
    let explanation = "";

    if (affinity > -5) {
      strength = "❌ Weak (non-binder)";
      explanation = "Affinity –3 to –5 kcal/mol is usually just noise.";
    } else if (affinity > -6) {
      strength = "⚠ Low Affinity";
      explanation = "–5 to –6 kcal/mol → weak interaction.";
    } else if (affinity > -7) {
      strength = "🟡 Moderate Affinity";
      explanation = "–6 to –7 → fragment-level binding.";
    } else if (affinity > -8) {
      strength = "🟢 Good Affinity";
      explanation = "–7 to –8 → lead-like binding.";
    } else if (affinity > -9) {
      strength = "🟣 Very Good";
      explanation = "–8 to –9 → strong binder.";
    } else {
      strength = "🔥 Excellent";
      explanation = "≤ –9 → very strong binding.";
    }

    return `
Docking between:

Ligand (SMILES): ${smiles}
Target Protein: ${activeProtein.toUpperCase()}

Affinity: ${affinity} kcal/mol

Binding Assessment:
${strength}

Interpretation:
${explanation}
    `;
  };

  // ============================
  // PDF REPORT DOWNLOAD
  // ============================
  const downloadPDF = async () => {
    if (!stageRef.current) {
      console.error("Stage ref is null");
      alert("3D Viewer not ready");
      return;
    }

    try {
      console.log("Capturing image...");
      // Capture image from NGL stage
      const blob = await stageRef.current.makeImage({
        factor: 1,
        antialias: true,
        trim: false,
        transparent: false
      });
      console.log("Blob captured:", blob);

      // Convert blob to base64
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64data = reader.result; // This includes "data:image/png;base64,..."
        console.log("Base64 length:", base64data.length);

        const res = await fetch("http://localhost:8000/api/docking_report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            smiles,
            protein: activeProtein,
            affinity: results[activeProtein].affinity,
            summary: getDockingSummary(),
            image: base64data
          }),
        });

        if (!res.ok) {
          console.error("Server error:", await res.text());
          alert("Failed to generate report");
          return;
        }

        const pdfBlob = await res.blob();
        const url = window.URL.createObjectURL(pdfBlob);

        const a = document.createElement("a");
        a.href = url;
        // Create a safe filename from the SMILES string (remove special chars)
        const safeSmiles = smiles.replace(/[^a-zA-Z0-9]/g, "_").substring(0, 20);
        a.download = `${activeProtein}_dockingreport_${safeSmiles}.pdf`;
        a.click();
      };
    } catch (e) {
      console.error("Error capturing image:", e);
      alert("Error capturing 3D image");
    }
  };

  return (
    <div className="ml-wrapper" style={{ display: 'flex', height: 'calc(100vh - 40px)', marginTop: '40px', overflow: 'hidden', flexDirection: 'row' }}>

      {/* SIDEBAR: CONTROLS & INFO */}
      <div className="sidebar-panel" style={{
        width: '380px',
        minWidth: '380px',
        overflowY: 'auto',
        padding: '20px',
        borderRight: '1px solid #334155',
        background: 'rgba(15, 23, 42, 0.95)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
      }}>
        <h1 className="header" style={{ fontSize: '24px', marginBottom: '10px' }}>Docking Analysis</h1>

        {/* Configuration Card */}
        <div className="card" style={{ marginTop: 0 }}>
          <h2 className="section-title" style={{ fontSize: '18px' }}>Configuration</h2>

          <div style={{ marginBottom: '15px' }}>
            <label className="badge-label">Ligand SMILES</label>
            <input
              type="text"
              className="input-box"
              placeholder="Enter SMILES string..."
              value={smiles}
              onChange={(e) => setSmiles(e.target.value)}
            />
            <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className="badge-label" style={{ alignSelf: 'center' }}>Try Sample:</span>
              {Object.keys(REFERENCE_DATA).map((key) => (
                <button
                  key={key}
                  className="chip-btn"
                  style={{ fontSize: '11px', padding: '4px 10px' }}
                  onClick={() => handleSampleClick(REFERENCE_DATA[key].smiles)}
                >
                  {REFERENCE_DATA[key].name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label className="badge-label">Target Protein</label>
            <div className="tabs-container" style={{ flexWrap: 'wrap' }}>
              {["thrombin", "kinase", "protease"].map((p) => (
                <button
                  key={p}
                  className={`tab-btn ${activeProtein === p ? "active" : ""}`}
                  onClick={() => handleTabSwitch(p)}
                  style={{ flex: 1, textAlign: 'center' }}
                >
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <button className="btn-primary" onClick={runDocking} disabled={loading} style={{ width: '100%' }}>
            {loading ? "Running Docking Simulation..." : "Run Docking"}
          </button>
        </div>

        {/* Results Card */}
        {results && (
          <div className="card" style={{ marginTop: 0, animation: 'fadeIn 0.5s' }}>
            <h2 className="section-title" style={{ fontSize: '18px', color: '#4ade80' }}>Predicted Results</h2>

            <div className="stats-panel">
              <div>
                <span className="badge-label">Affinity (kcal/mol)</span>
                <span className="badge-value" style={{ fontSize: '24px', color: '#4ade80' }}>
                  {results[activeProtein]?.affinity || "N/A"}
                </span>
              </div>
              <div>
                <span className="badge-label">Ligand Efficiency</span>
                <span className="badge-value">{(results[activeProtein]?.affinity / -10).toFixed(2) || "N/A"}</span>
              </div>
            </div>



            <div className="summary-box" style={{ fontSize: '13px', marginTop: '15px' }}>
              {/* Render structured summary instead of raw text for better control */}
              <div style={{ marginBottom: '10px' }}>
                <strong>Docking between:</strong>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <div>Ligand (SMILES):</div>
                <div className="smiles-code" style={{
                  fontSize: '10px',
                  wordBreak: 'break-all',
                  fontFamily: 'monospace',
                  marginTop: '4px',
                  lineHeight: '1.2'
                }}>
                  {smiles}
                </div>
              </div>

              <div style={{ marginBottom: '10px' }}>
                Target Protein: <strong>{activeProtein.toUpperCase()}</strong>
              </div>

              <div style={{ marginBottom: '10px' }}>
                Affinity: <strong>{results[activeProtein].affinity} kcal/mol</strong>
              </div>

              {/* Extract assessment logic from getDockingSummary or reuse logic here */}
              {(() => {
                const affinity = results[activeProtein].affinity;
                let strength = "";
                let explanation = "";

                if (affinity > -5) {
                  strength = "❌ Weak (non-binder)";
                  explanation = "Affinity –3 to –5 kcal/mol is usually just noise.";
                } else if (affinity > -6) {
                  strength = "⚠ Low Affinity";
                  explanation = "–5 to –6 kcal/mol → weak interaction.";
                } else if (affinity > -7) {
                  strength = "🟡 Moderate Affinity";
                  explanation = "–6 to –7 → fragment-level binding.";
                } else if (affinity > -8) {
                  strength = "🟢 Good Affinity";
                  explanation = "–7 to –8 → lead-like binding.";
                } else if (affinity > -9) {
                  strength = "🟣 Very Good";
                  explanation = "–8 to –9 → strong binder.";
                } else {
                  strength = "🔥 Excellent";
                  explanation = "≤ –9 → very strong binding.";
                }
                return (
                  <>
                    <div style={{ marginBottom: '10px' }}>
                      Binding Assessment: <br />
                      <strong>{strength}</strong>
                    </div>
                    <div>
                      Interpretation: <br />
                      {explanation}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Reference Data Card */}

      </div>

      {/* MAIN: 3D VIEWER */}
      <div className="main-viewer" style={{ flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', position: 'relative' }}>

        <div className="title-row" style={{ marginBottom: '15px' }}>
          <h1 className="header" style={{ margin: 0 }}>3D Interaction Viewer</h1>
          <div className="top-actions" style={{ margin: 0 }}>
            <button className="chip-btn" onClick={toggleSpin}>
              {spinning ? "Stop Rotation" : "Start Rotation"}
            </button>
            <button className="chip-btn" onClick={toggleSurface}>
              Toggle Surface
            </button>
            <button className="chip-btn" onClick={downloadPDF} style={{ borderColor: '#38bdf8' }}>
              Download Report
            </button>
          </div>
        </div>

        {/* Viewer Container */}
        <div id="viewport" className="viewer-box" style={{ flex: 1, width: '100%', borderRadius: '12px', border: '1px solid #334155', overflow: 'hidden', marginTop: 0 }}></div>

        {/* Floating Guide (Optional, or just at bottom) */}
        <div className="glass-card" style={{
          marginTop: '15px',
          padding: '15px',
          display: 'flex',
          gap: '20px',
          justifyContent: 'center',
          background: 'rgba(15, 23, 42, 0.8)'
        }}>
          <div className="guide-item" style={{ marginBottom: 0 }} title="Regions that attract water (polar)">
            <div className="color-dot blue"></div>
            <span style={{ fontSize: '13px' }}>Hydrophilic</span>
          </div>
          <div className="guide-item" style={{ marginBottom: 0 }} title="Regions that repel water (non-polar)">
            <div className="color-dot red"></div>
            <span style={{ fontSize: '13px' }}>Hydrophobic</span>
          </div>
          <div className="guide-item" style={{ marginBottom: 0 }} title="The small molecule binding to the protein">
            <div className="color-dot green"></div>
            <span style={{ fontSize: '13px' }}>Ligand</span>
          </div>
          <div className="guide-item" style={{ marginBottom: 0 }} title="The target macromolecule">
            <div className="color-dot white"></div>
            <span style={{ fontSize: '13px' }}>Protein</span>
          </div>
        </div>

      </div>

    </div>
  );
}
