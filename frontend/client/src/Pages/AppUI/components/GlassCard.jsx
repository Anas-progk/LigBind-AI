import React from 'react';
import '../ui.css';

export default function GlassCard({ children, className = '', interactive = false, ...props }) {
  const baseClass = "ui-glass";
  const interactiveClass = interactive ? "interactive" : "";
  
  return (
    <div className={`${baseClass} ${interactiveClass} ${className}`} {...props}>
      {children}
    </div>
  );
}
