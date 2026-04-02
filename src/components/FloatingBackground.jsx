import React from 'react';
import { Banknote, TrendingUp, Wallet, PieChart, Coins } from 'lucide-react';

const FloatingIcons = () => {
  // Generate a large number of drifting icons with varied properties
  const generateIcons = (count) => {
    const iconTypes = [Banknote, TrendingUp, Wallet, PieChart, Coins];
    const icons = [];
    
    for (let i = 0; i < count; i++) {
      const Icon = iconTypes[Math.floor(Math.random() * iconTypes.length)];
      icons.push({
        Icon,
        size: Math.floor(Math.random() * (26 - 12 + 1)) + 12, // 12-26px
        top: `${Math.floor(Math.random() * 100)}%`,
        left: `${Math.floor(Math.random() * 100)}%`,
        delay: `${(Math.random() * 20).toFixed(1)}s`,
        duration: `${Math.floor(Math.random() * (30 - 20 + 1)) + 20}s`, // 20-30s
        opacity: (Math.random() * (0.4 - 0.15) + 0.15).toFixed(2),
      });
    }
    return icons;
  };

  const icons = generateIcons(28); // Increased from ~12 to 28

  return (
    <div style={{ 
      position: 'fixed', 
      top: 0, 
      left: 0, 
      width: '100vw', 
      height: '100vh', 
      zIndex: -1, 
      pointerEvents: 'none', 
      overflow: 'hidden',
      opacity: 0.45 // Increased from 0.25
    }}>
      {icons.map((item, index) => (
        <div 
          key={index}
          className="animate-drift"
          style={{
            position: 'absolute',
            top: item.top,
            left: item.left,
            animationDelay: item.delay,
            animationDuration: item.duration,
            color: '#F8FAFC', // Increased brightness (pure off-white)
            filter: 'blur(0.3px)', // Reduced blur for sharpness
            opacity: item.opacity
          }}
        >
          <item.Icon size={item.size} />
        </div>
      ))}
    </div>
  );
};

export default FloatingIcons;
