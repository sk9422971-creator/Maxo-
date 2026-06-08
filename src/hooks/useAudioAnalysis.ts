import { useEffect, useRef, useState, useCallback } from 'react';

interface AudioAnalysisProps {
  localStream: MediaStream | null;
  activeSpeakerStreams: Record<string, MediaStream>;
  currentUserId: string | undefined;
  seats: any[];
}

export function useAudioAnalysis({
  localStream,
  activeSpeakerStreams,
  currentUserId,
  seats,
}: AudioAnalysisProps) {
  const [speakerVolumes, setSpeakerVolumes] = useState<Record<string, number>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const seatsRef = useRef(seats);

  // Keep seats in ref to avoid re-triggering analysis effect
  useEffect(() => {
    seatsRef.current = seats;
  }, [seats]);

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      } catch (err) {
        console.warn('Failed to initialize local AudioContext for analysis:', err);
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  useEffect(() => {
    // Collect all active streams
    const activeStreams: Record<string, MediaStream> = {};
    if (localStream && currentUserId) {
      activeStreams[currentUserId] = localStream;
    }
    Object.entries(activeSpeakerStreams || {}).forEach(([uid, stream]) => {
      if (stream) {
        activeStreams[uid] = stream;
      }
    });

    if (Object.keys(activeStreams).length === 0) {
      setSpeakerVolumes({});
      (window as any).loungeAnalysers = {};
      return;
    }

    const analysers: Record<string, { analyser: AnalyserNode; dataArray: Uint8Array }> = {};
    const sourceNodes: AudioNode[] = [];

    const audioCtx = getAudioContext();

    if (audioCtx) {
      // Resume context on interaction if suspended by browser security policy
      if (audioCtx.state === 'suspended') {
        const resumeCtx = () => {
          audioCtx.resume();
          document.removeEventListener('click', resumeCtx);
          document.removeEventListener('touchstart', resumeCtx);
        };
        document.addEventListener('click', resumeCtx);
        document.addEventListener('touchstart', resumeCtx);
      }

      Object.entries(activeStreams).forEach(([uid, stream]) => {
        try {
          if (stream.getAudioTracks().length === 0) return;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64; // 32 frequency bands for near-zero latency
          analyser.smoothingTimeConstant = 0.45; // smooth envelope response time for stable visual feedback
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          source.connect(analyser);

          analysers[uid] = { analyser, dataArray };
          sourceNodes.push(source);
        } catch (streamErr) {
          console.warn(`Could not create media stream source for ${uid}:`, streamErr);
        }
      });
    }

    // Expose analysers registry to the global environment for canvas components to pull at 60fps
    (window as any).loungeAnalysers = analysers;

    let animationFrameId: number;
    let lastUpdate = 0;
    const prevVolumesRef = { current: {} as Record<string, number> };

    const checkVolume = (timestamp: number) => {
      if (!audioCtx) return;

      // Throttle state updates to a lightning-fast ~60fps (approx keyframe every 16ms) for immediate real-time audio waves
      if (timestamp - lastUpdate > 16) {
        lastUpdate = timestamp;
        const newVolumes: Record<string, number> = {};
        let hasChanges = false;
        let anyNonZero = false;

        Object.entries(analysers).forEach(([uid, { analyser, dataArray }]) => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          const len = dataArray.length;
          for (let i = 0; i < len; i++) {
            sum += dataArray[i];
          }
          const averageVolume = len > 0 ? sum / len : 0;
          // Apply a noise threshold floor of 1.5 to cut off idle/ambient static noise instantly when user stops speaking but keep normal talks alive
          const normalized = averageVolume > 1.5 ? Math.min(Math.max((averageVolume - 1.5) / 95, 0), 1) : 0;
          newVolumes[uid] = normalized;
          if (normalized > 0.01) {
            anyNonZero = true;
          }

          const prevVal = prevVolumesRef.current[uid] || 0;
          const diff = Math.abs((newVolumes[uid] || 0) - prevVal);
          if (diff > 0.01) {
            hasChanges = true;
          }
        });

        const prevKeys = Object.keys(prevVolumesRef.current);
        const currKeys = Object.keys(newVolumes);
        if (prevKeys.length !== currKeys.length) {
          hasChanges = true;
        }

        if (hasChanges || anyNonZero) {
          prevVolumesRef.current = newVolumes;
          setSpeakerVolumes(newVolumes);
        }
      }

      animationFrameId = requestAnimationFrame(checkVolume);
    };

    animationFrameId = requestAnimationFrame(checkVolume);

    return () => {
      cancelAnimationFrame(animationFrameId);
      (window as any).loungeAnalysers = {};
      sourceNodes.forEach(node => {
        try {
          node.disconnect();
        } catch (e) {}
      });
    };
  }, [localStream, activeSpeakerStreams, getAudioContext, currentUserId]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  return speakerVolumes;
}
