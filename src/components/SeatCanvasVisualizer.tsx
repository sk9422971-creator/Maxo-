import React from 'react';

interface SeatCanvasVisualizerProps {
  uid: string;
  isSpeaking: boolean;
  isMusicActive: boolean;
  size?: 'large' | 'small';
  volume?: number;
  role?: 'owner' | 'admin' | 'speaker';
}

function getColorsAndStyleFromId(uid: string, role: string) {
  const isAdminOrOwner = role === 'admin' || role === 'owner';
  
  if (isAdminOrOwner) {
    if (role === 'owner') {
      // Premium Golden theme for room hosts
      return {
        gradientStart: '#F59E0B',
        gradientEnd: '#FBBF24',
        glowColor: 'rgba(245, 158, 11, 0.12)',
        glowShadow: '0 0 6px rgba(245, 158, 11, 0.4)'
      };
    } else {
      // Royal Purple & Pink theme for admins/co-hosts
      return {
        gradientStart: '#A855F7',
        gradientEnd: '#EC4899',
        glowColor: 'rgba(236, 72, 153, 0.12)',
        glowShadow: '0 0 6px rgba(236, 72, 153, 0.4)'
      };
    }
  }

  // Generate distinct, high-fidelity beautiful vocal colors based on user's unique ID
  let hash = 0;
  if (uid) {
    for (let i = 0; i < uid.length; i++) {
      hash = uid.charCodeAt(i) + ((hash << 5) - hash);
    }
  } else {
    hash = 987654;
  }
  const hashVal = Math.abs(hash);
  const baseHue = hashVal % 360;

  // Let's create a beautiful gradient spectrum with stunning coordinates
  const primaryColor = `hsl(${baseHue}, 88%, 62%)`;
  const secondaryColor = `hsl(${(baseHue + 45) % 360}, 92%, 56%)`;
  const glowColor = `hsla(${baseHue}, 88%, 62%, 0.12)`;

  return {
    gradientStart: primaryColor,
    gradientEnd: secondaryColor,
    glowColor: glowColor,
    glowShadow: `0 0 6px hsla(${baseHue}, 88%, 62%, 0.4)`
  };
}

export const SeatCanvasVisualizer: React.FC<SeatCanvasVisualizerProps> = ({
  uid,
  isSpeaking,
  isMusicActive,
  size = 'small',
  volume = 0,
  role = 'speaker'
}) => {
  const active = isSpeaking || isMusicActive;

  // Return empty structure immediately if not active to keep layout ultra-light
  if (!active) return null;

  const currentTheme = getColorsAndStyleFromId(uid, role);
  const activeVolume = Math.min(Math.max(volume, 0), 1);

  // Generate unique gradient ID to avoid collisions in rendering SVG defs
  const uniqueGradId = `seat-grad-${uid ? uid.replace(/[^a-zA-Z0-9]/g, '') : 'default'}-${role}`;

  return (
    <div 
      className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none z-0 flex items-center justify-center transform-gpu"
      style={{
        transform: `scale(${1 + activeVolume * 0.05})`,
        transition: 'transform 0.05s cubic-bezier(0.16, 1, 0.3, 1)',
        willChange: 'transform'
      }}
    >
      <svg 
        viewBox="0 0 100 100" 
        className="w-full h-full absolute inset-0 pointer-events-none overflow-visible"
      >
        <defs>
          <linearGradient id={uniqueGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={currentTheme.gradientStart} />
            <stop offset="100%" stopColor={currentTheme.gradientEnd} />
          </linearGradient>
        </defs>

        {/* Base Glow background filter */}
        <circle 
          cx="50" 
          cy="50" 
          r="48" 
          fill="none" 
          stroke={currentTheme.gradientStart}
          strokeWidth="1.5"
          opacity="0.08"
          style={{
            filter: 'blur(3px)'
          }}
        />

        {/* Ring 1: Tight Rotating Dashed Orbital Line (High Aesthetic Look) */}
        <circle 
          cx="50" 
          cy="50" 
          r="47.5" 
          fill="none" 
          stroke={`url(#${uniqueGradId})`} 
          strokeWidth="0.8" 
          strokeDasharray="3 4"
          opacity="0.5"
          style={{
            transformOrigin: 'center',
            animation: 'spin 14s linear infinite'
          }}
        />

        {/* Ring 2: Core solid thin vector path that pulses softly with speaking activity */}
        <circle 
          cx="50" 
          cy="50" 
          r="46.5" 
          fill="none" 
          stroke={`url(#${uniqueGradId})`} 
          strokeWidth="1.2" 
          opacity={0.6 + activeVolume * 0.4}
          style={{
            transformOrigin: 'center',
            boxShadow: currentTheme.glowShadow
          }}
        />

        {/* Ring 3: Tiny, fine micro anchor dotted line inside the border */}
        <circle 
          cx="50" 
          cy="50" 
          r="45.5" 
          fill="none" 
          stroke={currentTheme.gradientEnd} 
          strokeWidth="0.5" 
          strokeDasharray="1 5"
          opacity="0.4"
          style={{
            transformOrigin: 'center',
            animation: 'spin 8s linear infinite reverse'
          }}
        />
      </svg>
    </div>
  );
};
