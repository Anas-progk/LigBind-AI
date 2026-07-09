import React from 'react';
import { Outlet } from 'react-router-dom';
import SidebarNavigation from './components/SidebarNavigation';
import TopBar from './components/TopBar';
import './ui.css';

export default function MainLayout() {
  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: '#F8FAFC' }}>
      {/* Background gradient orbs */}
      <div className="bg-gradient-orbs">
        <div className="orb-top-left" />
        <div className="orb-bottom-right" />
      </div>

      {/* Sidebar */}
      <SidebarNavigation />

      {/* Main content area, offset from sidebar */}
      <div className="ui-main-content">
        <TopBar />
        <Outlet />
      </div>
    </div>
  );
}
