import React from 'react';
import { motion } from 'motion/react';

interface PremiumLuxuryVoiceRingsProps {
  volume: number;
  isSpeaking: boolean;
  isOccupied?: boolean;
  role?: 'owner' | 'admin' | 'speaker';
  uid?: string;
  index?: number;
}

export const PremiumLuxuryVoiceRings: React.FC<PremiumLuxuryVoiceRingsProps> = ({ 
  volume, 
  isSpeaking, 
  isOccupied = true, 
  role = 'speaker',
  uid = '',
  index = 0
}) => {
  // If not occupied or not speaking, do not render any waves/rings so they close immediately
  if (!isOccupied || !isSpeaking) return null;

  // Real-time volume loudness multiplier - made EXTREMELY tiny and tight to the avatar border
  const baseScale = 1.002 + Math.min(volume * 0.03, 0.01);
  const glowIntensity = Math.min(2 + volume * 5, 5); // Kept extremely tight and tiny to avoid lag

  // 1. Check if the user is considered an admin (admin level privileges sitting)
  const isAdminOrOwner = role === 'admin' || role === 'owner';

  // 2. Determine if we should generate a custom, unique vocal wave color scheme from their unique ID
  // "When the admin sits in the user seat, vocal waves will not be generated from their ID."
  const shouldGenerateFromId = !isAdminOrOwner && !!uid;

  // Build custom dynamic theme colors procedurally based on User ID hash
  let colors = {
    primary: '#34d399',      // Default emerald
    secondary: '#06b6d4',    // Default cyan
    glow: 'rgba(16, 185, 129, 0.1)',
    shadow: 'rgba(52, 211, 153, 0.05)'
  };

  if (shouldGenerateFromId) {
    // Generate lovely distinct color accents based on their UID sequence
    let hash = 0;
    for (let i = 0; i < uid.length; i++) {
      hash = uid.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hashVal = Math.abs(hash);
    
    // Select from high-end, premium, bright, eye-safe vibrant vocal spectral hues (0 to 360)
    const baseHue = hashVal % 360;
    colors = {
      primary: `hsl(${baseHue}, 92%, 64%)`,
      secondary: `hsl(${(baseHue + 40) % 360}, 92%, 58%)`,
      glow: `hsla(${baseHue}, 92%, 64%, 0.15)`,
      shadow: `hsla(${(baseHue + 40) % 360}, 92%, 58%, 0.05)`
    };
  } else {
    // Falls back to generic role-based schemes without utilizing or generating from their user ID
    if (role === 'owner') {
      colors = { primary: '#fbbf24', secondary: '#f59e0b', glow: 'rgba(245, 158, 11, 0.12)', shadow: 'rgba(251, 191, 36, 0.05)' };
    } else if (role === 'admin') {
      colors = { primary: '#c084fc', secondary: '#ec4899', glow: 'rgba(236, 72, 153, 0.12)', shadow: 'rgba(192, 132, 252, 0.05)' };
    }
  }

  // Set ring settings depending on whether the user is actively speaking - made VERY tiny and tight (e.g. scaleMult max 1.03)
  const ringStyles = [
    { color: colors.primary, delay: 0.0, scaleMult: 1.02, duration: 0.65 },
    { color: colors.secondary, delay: 0.15, scaleMult: 1.014, duration: 0.75 },
    { color: colors.primary, delay: 0.3, scaleMult: 1.008, duration: 0.6 },
    { color: colors.secondary, delay: 0.45, scaleMult: 1.002, duration: 0.7 },
  ];

  const auraShadow = [
    `0 0 2px ${colors.shadow}`,
    `0 0 4px ${colors.glow}`,
    `0 0 2px ${colors.shadow}`
  ];

  const auraBorder = role === 'owner'
    ? "border-yellow-500/10"
    : role === 'admin'
    ? "border-purple-500/10"
    : "border-emerald-500/10";

  return (
    <div className="absolute inset-0 -inset-1.5 pointer-events-none -z-10 flex items-center justify-center transform-gpu">
      {ringStyles.map((ring, idx) => (
        <motion.div
          key={`${isSpeaking ? 'speaking' : 'ambient'}-${idx}`}
          initial={{ scale: 0.96, opacity: isSpeaking ? 0.8 : 0.35 }}
          animate={{
            scale: [0.96, baseScale * ring.scaleMult],
            opacity: isSpeaking ? [0.8, 0.08, 0] : [0.35, 0.03, 0],
          }}
          transition={{
            duration: ring.duration,
            repeat: Infinity,
            ease: isSpeaking ? "easeOut" : "easeInOut",
            delay: ring.delay
          }}
          className="absolute rounded-full border will-change-transform transform-gpu"
          style={{
            borderColor: ring.color,
            width: '100%',
            height: '100%',
            willChange: 'transform, opacity',
            boxShadow: isSpeaking 
               ? `0 0 ${glowIntensity}px ${ring.color}, inset 0 0 ${glowIntensity / 2}px ${ring.color}`
               : `0 0 4px ${ring.color}15`,
          }}
        />
      ))}
      
      {/* Dynamic Energy Pulse Aura in the background */}
      <motion.div
        animate={{
          opacity: isSpeaking ? [0.45, 0.75, 0.45] : [0.2, 0.35, 0.2],
          scale: isSpeaking ? [0.98, 1.02 + volume * 0.05, 0.98] : [0.98, 1.01, 0.98],
          boxShadow: auraShadow
        }}
        transition={{
          duration: isSpeaking ? 0.6 : 2.0,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={`absolute -inset-1 rounded-full bg-[#050508]/40 border ${auraBorder} backdrop-blur-[1px] will-change-transform transform-gpu`}
        style={{ willChange: 'transform, opacity, box-shadow' }}
      />
    </div>
  );
};
