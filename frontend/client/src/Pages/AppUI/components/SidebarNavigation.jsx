import React from 'react';
import { NavLink } from 'react-router-dom';
import { Sparkles, Home, FileText, History, User } from 'lucide-react';
import '../ui.css';

export default function SidebarNavigation() {
  const storedUser = localStorage.getItem('username') || '';
  const displayName = storedUser ? storedUser.split('@')[0] : 'Dr. Sarah Chen';

  return (
    <aside className="ui-sidebar" style={{ zIndex: 9999, backgroundColor: '#FFFFFF' }}>
      <div className="sidebar-logo-area">
        <div style={{ width: 40, height: 40, borderRadius: 8, background: 'linear-gradient(to right, #3B82F6, #60A5FA)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Sparkles color="white" size={24} />
        </div>
        <div>
          <div style={{ fontWeight: 'bold', color: '#0F172A', fontSize: '16px' }}>LIGBIND-AI</div>
          <div style={{ fontSize: '12px', color: '#94A3B8' }}>Drug Discovery</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink 
          to="/ui/dashboard" 
          className={({ isActive }) => isActive ? "sidebar-nav-item active" : "sidebar-nav-item"}
        >
          <Home size={20} />
          Dashboard
        </NavLink>
        <NavLink 
          to="/ui/analysis" 
          className={({ isActive }) => isActive ? "sidebar-nav-item active" : "sidebar-nav-item"}
        >
          <Sparkles size={20} />
          New Analysis
        </NavLink>
        <NavLink 
          to="/ui/history" 
          className={({ isActive }) => isActive ? "sidebar-nav-item active" : "sidebar-nav-item"}
        >
          <History size={20} />
          History
        </NavLink>
        <button 
          className="sidebar-nav-item" 
          onClick={() => {
            const history = localStorage.getItem('ligbind_history') || '[]';
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(history);
            const downloadAnchorNode = document.createElement('a');
            downloadAnchorNode.setAttribute("href", dataStr);
            downloadAnchorNode.setAttribute("download", "LigBind_History_Report.json");
            document.body.appendChild(downloadAnchorNode);
            downloadAnchorNode.click();
            downloadAnchorNode.remove();
          }}
          style={{ width: '100%', cursor: 'pointer', background: 'transparent', border: 'none', textAlign: 'left', fontFamily: 'inherit', fontSize: '1rem', color: 'var(--text-tertiary)' }}
        >
          <FileText size={20} />
          Reports
        </button>
      </nav>

      <div className="sidebar-user-profile">
        <div style={{ width: 32, height: 32, borderRadius: 16, background: 'linear-gradient(to right, #3B82F6, #60A5FA)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <User color="white" size={16} />
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#0F172A' }}>{displayName}</div>
          <div style={{ fontSize: '12px', color: '#94A3B8' }}>Researcher</div>
        </div>
      </div>
    </aside>
  );
}
