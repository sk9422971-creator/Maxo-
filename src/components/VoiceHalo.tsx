import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceHaloProps {
  id?: string;
  uid?: string;
  volume: number;
  isSpeaking: boolean;
  role: 'owner' | 'admin' | 'speaker';
}

export const VoiceHalo: React.FC<VoiceHaloProps> = ({ 
  id,
  uid = '',
  volume, 
  isSpeaking, 
  role 
}) => {
  // 1. If not speaking, return null immediately
  if (!isSpeaking) return null;

  // 2. "When the admin sits in the user seat, vocal waves will not be generated from their ID."
  // If role is owner or admin, return null so we don't generate any complex ID-based waves!
  const isAdminOrOwner = role === 'admin' || role === 'owner';
  if (isAdminOrOwner) return null;

  // Real-time amplitude from WebRTC audio level - kept EXTREMELY tiny and petite
  const peakVolume = Math.min(Math.max(volume, 0), 1);
  const scaleValue = 1 + peakVolume * 0.04; 
  const opacityValue = 0.3 + peakVolume * 0.4;

  // Generate gorgeous distinct HSL color profiles based on unique user ID
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hashVal = Math.abs(hash);
  const baseHue = hashVal % 360;

  const primaryColor = `hsl(${baseHue}, 90%, 62%)`;
  const secondaryColor = `hsl(${(baseHue + 45) % 360}, 90%, 55%)`;
  const glowShadowColor = `hsla(${baseHue}, 90%, 62%, 0.25)`;
  const backgroundStyle = {
    backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`
  };

  return (
    <div id={id} className="absolute inset-0 pointer-events-none -inset-[2px] z-0 flex items-center justify-center transform-gpu">
      <AnimatePresence>
         {/* Layer 1: Petite Expanding Dynamic Ripple */}
         <motion.div
          key={`voicehalo-ripple-${id || 'default'}`}
          initial={{ scale: 0.98, opacity: 0.6 }}
          animate={{
            scale: [0.98, scaleValue * 1.025], 
            opacity: [0.6, 0.05, 0],
          }}
          exit={{ opacity: 0 }}
          transition={{
            duration: 0.7 - (peakVolume * 0.15), 
            repeat: Infinity,
            ease: "easeOut"
          }}
          className="absolute inset-0 rounded-full border opacity-15 will-change-transform transform-gpu"
          style={{
            ...backgroundStyle,
            boxShadow: `0 0 4px ${glowShadowColor}, inset 0 0 2px ${glowShadowColor}`, 
            borderWidth: '1.0px',
            willChange: 'transform, opacity'
          }}
        />
 
        {/* Layer 2: Tight Dynamic Level Ring */}
        <motion.div
          key={`voicehalo-ring-${id || 'default'}`}
          animate={{
            scale: scaleValue * 1.01, 
            opacity: opacityValue * 0.5,
            boxShadow: `0 0 ${4 + peakVolume * 6}px ${glowShadowColor}` 
          }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 20,
            mass: 0.3
          }}
          className="absolute -inset-[1px] rounded-full border border-white/5 opacity-15 will-change-transform transform-gpu"
          style={{ 
            ...backgroundStyle,
            willChange: 'transform, opacity, box-shadow' 
          }}
        />
      </AnimatePresence>
    </div>
  );
};
