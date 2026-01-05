import React from 'react';
import { LucideIcon } from 'lucide-react';

interface CloudIconProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
  badge?: number;
}

const CloudIcon: React.FC<CloudIconProps> = ({ 
  icon: Icon, 
  size = 24, 
  className = '',
  badge 
}) => {
  return (
    <div 
      className={`relative inline-flex items-center justify-center p-2 bg-primary/10 hover:bg-primary/20 transition-all duration-300 hover:scale-105 ${className}`}
      style={{
        borderRadius: '60% 40% 55% 45% / 55% 50% 50% 45%',
        minWidth: size + 16,
        minHeight: size + 12,
      }}
    >
      <Icon size={size} className="text-primary" />
      {badge !== undefined && badge > 0 && (
        <span 
          className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center"
          style={{
            borderRadius: '50%',
            minWidth: 18,
            height: 18,
            padding: '0 4px',
          }}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </div>
  );
};

export default CloudIcon;