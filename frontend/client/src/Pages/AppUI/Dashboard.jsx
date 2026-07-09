import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, Activity, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import GlassCard from './components/GlassCard';
import PrimaryButton from './components/PrimaryButton';
import './ui.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const [historyData, setHistoryData] = useState([]);
  
  useEffect(() => {
    const saved = localStorage.getItem('ligbind_history');
    if (saved) {
      try {
        setHistoryData(JSON.parse(saved));
      } catch (e) {
        setHistoryData([]);
      }
    }
  }, []);

  const storedUser = localStorage.getItem('username') || '';
  const displayName = storedUser ? storedUser.split('@')[0] : 'Dr. Chen';

  const totalAnalyses = historyData.length > 0 ? historyData.length : 124;
  const completed = historyData.length > 0 ? historyData.filter(h => h.status === 'var(--success)').length : 108;
  const successRate = historyData.length > 0 ? Math.round((completed / totalAnalyses) * 100) : 87;
  const avgTime = historyData.length > 0 ? '1.2m' : '2.4m';

  return (
    <div style={{ animation: 'fadeIn 0.5s' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="h1-title">Welcome back, {displayName}</h1>
        <p className="body-large">Continue your molecular discovery journey</p>
      </div>

      <GlassCard interactive onClick={() => navigate('/ui/analysis')} style={{ cursor: 'pointer', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(to right, var(--accent-cyan), var(--accent-purple))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Sparkles color="white" size={32} />
          </div>
          <div>
            <h2 className="h2-title">Start New Analysis</h2>
            <p className="body-default">Configure SMILES, target protein, and run precise predictive docking simulations powered by AI.</p>
          </div>
        </div>
        <PrimaryButton icon={ArrowRight}>Begin Analysis</PrimaryButton>
      </GlassCard>

      <div className="grid-4-cols" style={{ marginBottom: '2rem' }}>
        <GlassCard>
          <div className="flex items-center gap-4">
            <div className="stat-card-icon-container">
              <Activity size={24} />
            </div>
            <div>
              <div className="stat-value">{totalAnalyses}</div>
              <div className="caption-small">Total Analyses</div>
            </div>
          </div>
        </GlassCard>
        
        <GlassCard>
          <div className="flex items-center gap-4">
            <div className="stat-card-icon-container" style={{ color: 'var(--success)', background: 'rgba(34,197,94,0.1)' }}>
              <CheckCircle2 size={24} />
            </div>
            <div>
              <div className="stat-value">{completed}</div>
              <div className="caption-small">Completed</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-4">
            <div className="stat-card-icon-container" style={{ color: 'var(--warning)', background: 'rgba(245,158,11,0.1)' }}>
              <Clock size={24} />
            </div>
            <div>
              <div className="stat-value">{avgTime}</div>
              <div className="caption-small">Avg Time</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-4">
            <div className="stat-card-icon-container" style={{ color: 'var(--accent-purple)', background: 'rgba(108,99,255,0.1)' }}>
              <TrendingUp size={24} />
            </div>
            <div>
              <div className="stat-value">{successRate}%</div>
              <div className="caption-small">Success Rate</div>
            </div>
          </div>
        </GlassCard>
      </div>

      <h3 className="h3-title" style={{ marginBottom: '1rem' }}>Recent Analyses</h3>
      <div className="flex-col gap-4">
        {(historyData.length > 0 
          ? historyData.slice(0, 3) 
          : [
              { smiles: 'CC(C)Cc1ccc(cc1)C(C)C(O)=O', protein: 'Thrombin', affinity: '-8.2', status: 'var(--success)' },
              { smiles: 'CN1C=NC2=C1C(=O)N(C(=O)N2C)C', protein: 'Kinase', affinity: '-7.8', status: 'var(--success)' },
              { smiles: 'CC(=O)OC1=CC=CC=C1C(=O)O', protein: 'Protease', affinity: '-6.5', status: 'var(--warning)' }
            ]
        ).map((item, idx) => (
          <GlassCard key={idx} interactive className="flex justify-between items-center" style={{ padding: '1rem 1.5rem' }}>
            <div className="flex items-center gap-6">
              <div style={{ width: 12, height: 12, borderRadius: 6, background: item.status, boxShadow: `0 0 12px ${item.status}` }} />
              <div style={{ fontFamily: 'monospace', color: 'var(--text-primary)', width: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.smiles}
              </div>
              <div className="uppercase-label">{item.protein}</div>
            </div>
            <div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>
              {item.affinity || item.score} <span className="caption-small">kcal/mol</span>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
