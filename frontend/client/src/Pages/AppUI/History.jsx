import React, { useState } from 'react';
import { Search, Calendar, TrendingUp, Eye } from 'lucide-react';
import GlassCard from './components/GlassCard';
import './ui.css';

export default function History() {
  const [searchTerm, setSearchTerm] = useState('');

  const [historyData, setHistoryData] = useState([]);

  React.useEffect(() => {
    const saved = localStorage.getItem('ligbind_history');
    if (saved) {
      try {
        setHistoryData(JSON.parse(saved));
      } catch (e) {
        setHistoryData([]);
      }
    } else {
      // Mock data if none exists
      setHistoryData([
        { id: 1, smiles: 'CC(C)Cc1ccc(cc1)C(C)C(O)=O', protein: 'Thrombin', affinity: '-8.2', efficiency: '0.38', date: '2023-11-20', status: 'var(--success)', mw: 342.4 },
        { id: 2, smiles: 'CN1C=NC2=C1C(=O)N(C(=O)N2C)C', protein: 'Kinase', affinity: '-7.8', efficiency: '0.35', date: '2023-11-20', status: 'var(--success)', mw: 342.4 },
        { id: 3, smiles: 'CC(=O)OC1=CC=CC=C1C(=O)O', protein: 'Protease', affinity: '-6.5', efficiency: '0.28', date: '2023-11-19', status: 'var(--warning)', mw: 342.4 }
      ]);
    }
  }, []);

  const filteredData = historyData.filter(d => d.smiles.toLowerCase().includes(searchTerm.toLowerCase()) || d.protein.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div style={{ animation: 'fadeIn 0.5s' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="h1-title">Analysis History</h1>
        <p className="body-large">View and manage your past molecular analyses</p>
      </div>

      <GlassCard style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', padding: '1rem' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={20} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            className="input-elegant" 
            placeholder="Search by SMILES or Protein..." 
            style={{ paddingLeft: '3rem' }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="btn-primary-gradient" style={{ background: 'white', color: 'var(--text-primary)', border: '1px solid var(--border-light)', boxShadow: 'none' }}>
          <Calendar size={20} /> Filter by Date
        </button>
      </GlassCard>

      <div className="grid-3-cols" style={{ marginBottom: '2rem' }}>
        <GlassCard style={{ padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="stat-card-icon-container"><TrendingUp size={24} /></div>
          <div>
            <div className="stat-value">{historyData.length}</div>
            <div className="caption-small">Total Analyses</div>
          </div>
        </GlassCard>
        <GlassCard style={{ padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="stat-card-icon-container" style={{ color: 'var(--accent-purple)', background: 'rgba(108,99,255,0.1)' }}><TrendingUp size={24} /></div>
          <div>
            <div className="stat-value">-7.3</div>
            <div className="caption-small">Avg Affinity</div>
          </div>
        </GlassCard>
        <GlassCard style={{ padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="stat-card-icon-container" style={{ color: 'var(--success)', background: 'rgba(34,197,94,0.1)' }}><TrendingUp size={24} /></div>
          <div>
            <div className="stat-value">66%</div>
            <div className="caption-small">Success Rate</div>
          </div>
        </GlassCard>
      </div>

      <GlassCard style={{ padding: 0, overflowX: 'auto' }}>
        <table className="history-table">
          <thead>
            <tr>
              <th className="uppercase-label">SMILES</th>
              <th className="uppercase-label">Protein</th>
              <th className="uppercase-label">Affinity</th>
              <th className="uppercase-label">Mol. Weight</th>
              <th className="uppercase-label">Efficiency</th>
              <th className="uppercase-label">Date</th>
              <th className="uppercase-label">Status</th>
              <th className="uppercase-label">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((row, idx) => (
              <tr key={row.id} style={{ animation: `fadeIn 0.5s ease forwards ${idx * 0.05}s`, opacity: 0 }}>
                <td style={{ fontFamily: 'monospace', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.smiles}</td>
                <td>{row.protein}</td>
                <td style={{ fontWeight: 600 }}>{row.affinity} <span className="caption-small">kcal/mol</span></td>
                <td>{row.mw || 342.4}</td>
                <td>{row.efficiency}</td>
                <td className="body-default">{row.date}</td>
                <td><div style={{ width: 12, height: 12, borderRadius: 6, background: row.status }} /></td>
                <td>
                  <button className="btn-primary-gradient" style={{ padding: '0.5rem', background: 'transparent', color: 'var(--accent-cyan)', boxShadow: 'none' }}>
                    <Eye size={20} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  );
}
