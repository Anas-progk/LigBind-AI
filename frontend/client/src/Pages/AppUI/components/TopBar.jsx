import React from 'react';
import { useLocation } from 'react-router-dom';

export default function TopBar() {
  const location = useLocation();
  
  const pathParts = location.pathname.split('/').filter(Boolean);
  const rawTitle = pathParts[pathParts.length - 1] || 'Dashboard';
  const pageTitle = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  return (
    <div style={{
      position: 'sticky',
      top: 0,
      zIndex: 1100,
      background: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid #E5E7EB',
      padding: '1rem 2rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}>
      <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0F172A' }}>{pageTitle}</h2>
      
      <div style={{ 
        background: 'transparent',
        border: '1px solid #D1D5DB',
        padding: '0.4rem 0.8rem',
        borderRadius: '2rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '12px',
        fontWeight: '600',
        color: '#64748B'
      }}>
        API Status: <span style={{ color: '#22C55E' }}>Active</span>
        <div style={{ width: 8, height: 8, borderRadius: 4, background: '#22C55E' }} />
      </div>
    </div>
  );
}
