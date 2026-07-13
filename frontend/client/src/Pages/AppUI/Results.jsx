import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as NGL from 'ngl';
import { ArrowLeft, Download, RotateCcw, RotateCw, ZoomIn, Layers, Maximize2, X } from 'lucide-react';
import GlassCard from './components/GlassCard';
import PrimaryButton from './components/PrimaryButton';
import './ui.css';

export default function Results() {
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [protein, setProtein] = useState('thrombin');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSurfaceOn, setIsSurfaceOn] = useState(false);
  
  const stageRef = useRef(null);
  const surfaceRef = useRef(null);
  const viewerContainerRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('docking_results');
    const p = localStorage.getItem('docking_active_protein') || 'thrombin';
    setProtein(p);
    
    if (saved) {
      const parsed = JSON.parse(saved);
      setResults(parsed);
      setTimeout(() => initViewer(parsed[p] || Object.values(parsed)[0]), 100);
    } else {
      setResults(null);
    }
    
    return () => {
      // cleanup NGL
      if (stageRef.current) {
        stageRef.current.dispose();
      }
    };
  }, []);

  const initViewer = async (proteinData) => {
    const container = isFullscreen ? document.getElementById('fullscreen-viewport') : document.getElementById('viewport');
    if (!container) return;
    container.innerHTML = '';
    
    const stage = new NGL.Stage(container.id, { backgroundColor: "#F8FAFC", fog: false });
    stageRef.current = stage;
    window.addEventListener("resize", () => stage.handleResize());

    if (proteinData && proteinData.receptor_pdb) {
      const recBlob = new Blob([proteinData.receptor_pdb], { type: "text/plain" });
      const recURL = URL.createObjectURL(recBlob);
      const recObj = await stage.loadFile(recURL, { ext: "pdb" });
      recObj.addRepresentation("cartoon", { colorScheme: "chainname", opacity: 0.95 });
    }

    if (proteinData && proteinData.ligand_pdbqt) {
      const ligBlob = new Blob([proteinData.ligand_pdbqt], { type: "text/plain" });
      const ligURL = URL.createObjectURL(ligBlob);
      const ligObj = await stage.loadFile(ligURL, { ext: "pdbqt" });
      ligObj.addRepresentation("ball+stick", { scale: 1.7 });
    }

    stage.autoView();
  };

  // Re-init viewer when fullscreen changes
  useEffect(() => {
    if (results) {
      setTimeout(() => initViewer(results[protein] || Object.values(results)[0]), 50);
    }
  }, [isFullscreen]);

  const toggleSurface = () => {
    if (!stageRef.current) return;
    if (!surfaceRef.current && stageRef.current.compList[0]) {
      surfaceRef.current = stageRef.current.compList[0].addRepresentation("surface", { opacity: 0.3, color: "var(--accent-cyan)" });
      setIsSurfaceOn(true);
    } else if (surfaceRef.current) {
      surfaceRef.current.setVisibility(!isSurfaceOn);
      setIsSurfaceOn(!isSurfaceOn);
    }
  };

  const activeResult = results?.[protein] || (results ? Object.values(results)[0] : null);
  const affinity = activeResult?.affinity;
  const hasAffinity = typeof affinity === 'number';
  const isStrong = hasAffinity && affinity <= -7;
  const isModerate = hasAffinity && affinity > -7 && affinity <= -5;
  const efficiency = activeResult?.efficiency ?? null;

  const ViewerControls = () => (
    <div style={{ display: 'flex', gap: '0.5rem' }}>
      <button className="btn-primary-gradient" style={{ padding: '0.5rem', background: 'white', color: 'var(--text-primary)', border: '1px solid var(--border-light)' }} onClick={() => stageRef.current?.autoView()}><RotateCcw size={20} /></button>
      <button className="btn-primary-gradient" style={{ padding: '0.5rem', background: 'white', color: 'var(--text-primary)', border: '1px solid var(--border-light)' }} onClick={() => stageRef.current?.viewer.controls.applyMatrix(new NGL.Matrix4().makeRotationY(Math.PI / 12))}><RotateCw size={20} /></button>
      <button className="btn-primary-gradient" style={{ padding: '0.5rem', background: isSurfaceOn ? 'var(--accent-cyan)' : 'white', color: isSurfaceOn ? 'white' : 'var(--text-primary)', border: '1px solid var(--border-light)' }} onClick={toggleSurface}><Layers size={20} /></button>
      {!isFullscreen && <button className="btn-primary-gradient" style={{ padding: '0.5rem' }} onClick={() => setIsFullscreen(true)}><Maximize2 size={20} /></button>}
    </div>
  );

  const exportReport = () => {
    if (!results || !protein) return;
    const reportData = results[protein] || Object.values(results)[0];
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `LigBind_Report_${protein}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: 'var(--text-tertiary)', marginBottom: '1rem' }} onClick={() => navigate('/ui/dashboard')}>
            <ArrowLeft size={20} /> <span style={{ fontWeight: 600 }}>Back to Dashboard</span>
          </div>
          <h1 className="h1-title">Docking Results</h1>
          <p className="body-large">Analysis completed successfully</p>
        </div>
        <PrimaryButton icon={Download} onClick={exportReport}>Export Report</PrimaryButton>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
        
        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <GlassCard>
            <div className="uppercase-label" style={{ marginBottom: '1rem' }}>Binding Affinity</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
              <span style={{ fontSize: '3.75rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{hasAffinity ? affinity : 'N/A'}</span>
              <span className="h3-title" style={{ color: 'var(--text-secondary)' }}>kcal/mol</span>
            </div>
            <div style={{ marginTop: '1rem', background: isStrong ? 'rgba(34,197,94,0.15)' : (isModerate ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)'), color: isStrong ? 'var(--success)' : (isModerate ? 'var(--warning)' : 'var(--error)'), padding: '0.5rem 1rem', borderRadius: '0.5rem', display: 'inline-block', fontWeight: 600 }}>
              {isStrong ? 'Strong Binding' : (isModerate ? 'Moderate Binding' : 'Weak Binding')}
            </div>
            <p className="caption-small" style={{ marginTop: '1rem' }}>Suggests strong therapeutic potential and tight binding with the target receptor.</p>
          </GlassCard>

          <GlassCard>
            <div className="uppercase-label" style={{ marginBottom: '1rem' }}>Ligand Efficiency</div>
            <div style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{efficiency ?? 'N/A'}</div>
            <div style={{ width: '100%', height: 12, background: 'var(--border-light)', marginTop: '1rem', borderRadius: 6, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${efficiency ? efficiency * 100 : 0}%`, background: 'linear-gradient(to right, var(--accent-cyan), var(--accent-purple))' }} />
            </div>
          </GlassCard>

          <GlassCard>
            <div className="uppercase-label" style={{ marginBottom: '1rem' }}>Predicted Properties</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--success)' }} /> LogP</span>
                <span style={{ fontWeight: 'bold' }}>{activeResult?.logP?.toFixed ? activeResult.logP.toFixed(2) : activeResult?.logP ?? 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--accent-cyan)' }} /> pIC50</span>
                <span style={{ fontWeight: 'bold' }}>{activeResult?.pIC50?.toFixed ? activeResult.pIC50.toFixed(2) : activeResult?.pIC50 ?? 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--accent-purple)' }} /> Mol. Weight</span>
                <span style={{ fontWeight: 'bold' }}>{activeResult?.mw ?? 'N/A'}</span>
              </div>
            </div>
          </GlassCard>

        </div>

        {/* RIGHT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <GlassCard style={{ padding: '0', display: 'flex', flexDirection: 'column', height: '100%' }}>
            
            <div style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-light)' }}>
              <h3 className="h3-title" style={{ margin: 0 }}>3D Molecular Visualization</h3>
              <ViewerControls />
            </div>
            
            <div style={{ flex: 1, minHeight: '500px', position: 'relative', background: '#F8FAFC' }}>
              <div id="viewport" style={{ width: '100%', height: '100%' }}></div>
            </div>

            <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-light)' }}>
              <div className="grid-4-cols" style={{ gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--warning)', boxShadow: '0 0 12px var(--warning)' }} /> <span className="caption-small">Hydrophobic</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--accent-cyan)', boxShadow: '0 0 12px var(--accent-cyan)' }} /> <span className="caption-small">Hydrophilic</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--accent-purple)', boxShadow: '0 0 12px var(--accent-purple)' }} /> <span className="caption-small">Ligand</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--success)', boxShadow: '0 0 12px var(--success)' }} /> <span className="caption-small">Protein</span></div>
              </div>
            </div>

          </GlassCard>

        </div>
      </div>

      {isFullscreen && (
        <div className="fullscreen-modal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.5rem', borderRadius: '1rem' }}>
              <ViewerControls />
            </div>
            <button onClick={() => setIsFullscreen(false)} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', padding: '0.75rem', borderRadius: '0.75rem', color: 'white', cursor: 'pointer' }}>
              <X size={24} />
            </button>
          </div>
          <div style={{ flex: 1, background: 'linear-gradient(to bottom, #111827, #1F2937)', borderRadius: '1rem', position: 'relative', overflow: 'hidden' }}>
            <div id="fullscreen-viewport" style={{ width: '100%', height: '100%' }}></div>
          </div>
          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', padding: '1rem 2rem', borderRadius: '1rem', display: 'flex', gap: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--warning)', boxShadow: '0 0 12px var(--warning)' }} /> <span className="caption-small" style={{ color: 'white' }}>Hydrophobic</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--accent-cyan)', boxShadow: '0 0 12px var(--accent-cyan)' }} /> <span className="caption-small" style={{ color: 'white' }}>Hydrophilic</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--accent-purple)', boxShadow: '0 0 12px var(--accent-purple)' }} /> <span className="caption-small" style={{ color: 'white' }}>Ligand</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: 'var(--success)', boxShadow: '0 0 12px var(--success)' }} /> <span className="caption-small" style={{ color: 'white' }}>Protein</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

