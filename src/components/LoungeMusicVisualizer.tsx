import React, { useEffect, useRef } from 'react';

interface LoungeMusicVisualizerProps {
  analyserRef?: React.RefObject<AnalyserNode | null>;
  isPlaying: boolean;
}

export const LoungeMusicVisualizer: React.FC<LoungeMusicVisualizerProps> = ({ isPlaying }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const bars = containerRef.current?.querySelectorAll('.music-bar');
    if (!bars || bars.length === 0) return;

    const barCount = bars.length;

    if (!isPlaying) {
      // Set to static graceful idle bar values ONCE and do NOT register requestAnimationFrame at all
      for (let i = 0; i < barCount; i++) {
        const bar = bars[i] as HTMLDivElement;
        if (bar) {
          bar.style.height = '12%';
          bar.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
          bar.style.boxShadow = 'none';
        }
      }
      return;
    }

    const draw = () => {
      const now = Date.now();
      
      for (let i = 0; i < barCount; i++) {
        const bar = bars[i] as HTMLDivElement;
        if (!bar) continue;

        // Procedural realistic audio spectrum animation:
        let targetHeight = 15;
        let glowColor = 'rgba(236, 72, 153, 0.4)'; // Pink/Rose
        let colorStr = 'rgba(236, 72, 153, 0.7)';

        if (i < 4) {
          // BASS: Heavy low-frequency thump simulation (synchronized peak movements)
          const bassBeat = Math.sin(now * 0.012) * 20;
          const bassSub = Math.sin(now * 0.004) * 15;
          targetHeight = 45 + bassBeat + bassSub + Math.cos(i * 1.5) * 10;
          
          colorStr = `rgba(236, 72, 153, ${0.7 + Math.sin(now * 0.012) * 0.3})`;
          glowColor = 'rgba(236, 72, 153, 0.6)';
        } else if (i < 10) {
          // MIDRANGE: Slower sweeping human voice and melodic resonance simulation
          const midSweep = Math.sin(now * 0.006 + i * 0.8) * 25;
          const midWobble = Math.cos(now * 0.015) * 12;
          targetHeight = 35 + midSweep + midWobble;
          
          colorStr = `rgba(168, 85, 247, ${0.7 + Math.sin(now * 0.006) * 0.2})`; // Violet
          glowColor = 'rgba(168, 85, 247, 0.6)';
        } else {
          // TREBLE: Super active, rapid high-frequency shimmering noise simulation
          const jitter = Math.random() * 32 * (0.6 + Math.sin(now * 0.02) * 0.4);
          const airySwell = Math.sin(now * 0.002 + i * 1.2) * 15;
          targetHeight = 25 + jitter + airySwell;
          
          colorStr = `rgba(6, 182, 212, ${0.7 + Math.random() * 0.3})`; // Cyan
          glowColor = 'rgba(6, 182, 212, 0.6)';
        }

        // Clamp height between 15% and 100%
        const clampedHeight = Math.min(Math.max(targetHeight, 15), 100);
        bar.style.height = `${clampedHeight}%`;
        bar.style.backgroundColor = colorStr;
        
        // Dynamic immersive neon glow shadow
        const shadowIntensity = (clampedHeight / 100) * 12;
        bar.style.boxShadow = `0 0 ${shadowIntensity}px ${glowColor}`;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    animationRef.current = requestAnimationFrame(draw);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isPlaying]);

  const totalBars = 14;

  return (
    <div 
      ref={containerRef} 
      className="flex items-end justify-center gap-[3px] h-7 w-24 px-2 select-none"
    >
      {Array.from({ length: totalBars }).map((_, idx) => (
        <div
          key={idx}
          className="music-bar w-[3px] min-h-[4px] rounded-full transition-all duration-75"
          style={{ height: '20%', backgroundColor: 'rgba(255, 255, 255, 0.15)' }}
        />
      ))}
    </div>
  );
};
