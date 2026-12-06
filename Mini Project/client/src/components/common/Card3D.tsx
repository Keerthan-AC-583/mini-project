import React from 'react';

interface Card3DProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  noHover?: boolean;
  glow?: 'blue' | 'green' | 'amber' | 'none';
}

export const Card3D: React.FC<Card3DProps> = ({
  children,
  className = '',
  delay = 0,
  noHover = false,
  glow = 'none',
}) => {
  const glowClass = {
    blue: 'hover:glow-blue',
    green: 'hover:glow-green',
    amber: 'hover:glow-amber',
    none: '',
  }[glow];

  return (
    <div
      className={`glass-card rounded-2xl ${noHover ? '' : 'card-3d'} ${glowClass} animate-3d-in ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
};

export default Card3D;
