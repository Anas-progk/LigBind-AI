import React from 'react';
import '../ui.css';
import { motion } from 'framer-motion';

export default function PrimaryButton({ children, className = '', icon: Icon, disabled = false, fullWidth = false, ...props }) {
  return (
    <motion.button 
      whileHover={disabled ? {} : { scale: 1.02, y: -2 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      className={`btn-primary-gradient ${className}`} 
      disabled={disabled}
      style={{ width: fullWidth ? '100%' : 'auto' }}
      {...props}
    >
      {children}
      {Icon && <Icon className="w-5 h-5" />}
    </motion.button>
  );
}
