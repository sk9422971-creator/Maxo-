/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Home, User, Wallet, MessageCircle, Plus, Search, Trophy, Settings, MessageSquare, Mic2, Sparkles, Star, Shield, BookOpen, Compass, ShieldAlert, Power, RefreshCw, X, Users } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Toaster, toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'motion/react';
import { Logo } from '@/components/Logo';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// Pages
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import RoomPage from '@/pages/RoomPage';
import ProfilePage from '@/pages/ProfilePage';
import WalletPage from '@/pages/WalletPage';
import AgencyPage from '@/pages/AgencyPage';
import AdminPage from '@/pages/AdminPage';
import BanOverlay from '@/components/BanOverlay';
import MomentsPage from '@/pages/MomentsPage';
import RoomsPage from '@/pages/RoomsPage';
import VIPPage from '@/pages/VIPPage';
import VIPRoomsPage from '@/pages/VIPRoomsPage';
import MessagesPage from '@/pages/MessagesPage';
import CreateRoomPage from '@/pages/CreateRoomPage';
import GiftsPage from '@/pages/GiftsPage';

// Newly Audited Me Sub-pages
import SettingsPage from '@/pages/SettingsPage';
import StorePage from '@/pages/StorePage';
import BackpackPage from '@/pages/BackpackPage';
import LevelPage from '@/pages/LevelPage';
import InvitePage from '@/pages/InvitePage';
import CustomerServicePage from '@/pages/CustomerServicePage';
import EventCenterPage from '@/pages/EventCenterPage';
import AstrologyPage from '@/pages/AstrologyPage';
import FamilyPage from '@/pages/FamilyPage';
import HostCenterPage from '@/pages/HostCenterPage';
import VerificationPage from '@/pages/VerificationPage';
import DiscoverPeoplePage from '@/pages/DiscoverPeoplePage';

function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isActive = (path: string) => {
    if (path === '/rooms') {
      return location.pathname === '/rooms' || location.pathname.startsWith('/room');
    }
    return location.pathname === path;
  };

  // Render luxurious styled icons with distinctive seamless color mapping
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-[#07080E] via-[#0E101E] to-[#07080E] backdrop-blur-3xl border-t border-white/10 py-3.5 px-6 flex justify-between items-center z-50 shadow-[0_-12px_45px_rgba(0,0,0,0.85)]">
      {/* 1. Home tab */}
      <Link 
        to="/story" 
        className="flex flex-col items-center gap-1.5 flex-1 transition-all duration-300 active:scale-90 group"
      >
        <motion.div 
          whileHover={{ scale: 1.15, rotate: 5 }}
          className={`p-1.5 rounded-2xl transition-all duration-300 ${
            isActive('/story') 
              ? 'bg-amber-400/10 text-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.2)] border border-amber-400/20' 
              : 'text-gray-500 hover:text-amber-400 group-hover:text-amber-400/80'
          }`}
        >
          <BookOpen size={20} className={isActive('/story') ? 'stroke-[2.5] fill-amber-400/10' : 'stroke-[2]'} />
        </motion.div>
        <span className={`text-[8.5px] font-black tracking-widest uppercase transition-colors duration-300 ${isActive('/story') ? 'text-amber-400 font-extrabold' : 'text-gray-500'}`}>Story</span>
      </Link>

      {/* 2. Room tab */}
      <Link 
        to="/rooms" 
        className="flex flex-col items-center gap-1.5 flex-1 transition-all duration-300 active:scale-90 group"
      >
        <motion.div 
          whileHover={{ scale: 1.15, rotate: -5 }}
          className={`p-1.5 rounded-2xl transition-all duration-300 ${
            isActive('/rooms') 
              ? 'bg-purple-500/10 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.2)] border border-purple-500/20' 
              : 'text-gray-500 hover:text-purple-400 group-hover:text-purple-400/80'
          }`}
        >
          <Mic2 size={20} className={isActive('/rooms') ? 'stroke-[2.5] fill-purple-500/10' : 'stroke-[2]'} />
        </motion.div>
        <span className={`text-[8.5px] font-black tracking-widest uppercase transition-colors duration-300 ${isActive('/rooms') ? 'text-purple-400 font-extrabold' : 'text-gray-500'}`}>Room</span>
      </Link>

      {/* 3. Message tab */}
      <Link 
        to="/messages" 
        className="flex flex-col items-center gap-1.5 flex-1 transition-all duration-300 active:scale-90 group relative"
      >
        <motion.div 
          whileHover={{ scale: 1.15, rotate: -5 }}
          className={`p-1.5 rounded-2xl transition-all duration-300 ${
            isActive('/messages') 
              ? 'bg-cyan-400/10 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)] border border-cyan-400/20' 
              : 'text-gray-500 hover:text-cyan-400 group-hover:text-cyan-400/80'
          }`}
        >
          <MessageSquare size={20} className={isActive('/messages') ? 'stroke-[2.5] fill-cyan-400/10' : 'stroke-[2]'} />
        </motion.div>
        <span className={`text-[8.5px] font-black tracking-widest uppercase transition-colors duration-300 ${isActive('/messages') ? 'text-cyan-400 font-extrabold' : 'text-gray-500'}`}>Message</span>
      </Link>

      {/* 4. Me (Profile) tab */}
      <Link 
        to="/profile" 
        className="flex flex-col items-center gap-1.5 flex-1 transition-all duration-300 active:scale-90 group"
      >
        <motion.div 
          whileHover={{ scale: 1.15, rotate: 5 }}
          className={`p-1.5 rounded-2xl transition-all duration-300 ${
            isActive('/profile') 
              ? 'bg-pink-400/10 text-pink-400 shadow-[0_0_15px_rgba(244,114,182,0.2)] border border-pink-400/20' 
              : 'text-gray-500 hover:text-pink-400 group-hover:text-pink-400/80'
          }`}
        >
          <User size={20} className={isActive('/profile') ? 'stroke-[2.5] fill-pink-400/10' : 'stroke-[2]'} />
        </motion.div>
        <span className={`text-[8.5px] font-black tracking-widest uppercase transition-colors duration-300 ${isActive('/profile') ? 'text-pink-400 font-extrabold' : 'text-gray-500'}`}>Me</span>
      </Link>
    </div>
  );
}

function RoomErrorBoundaryFallback({ roomId, isMinimized, onCloseRoom }: { roomId: string; isMinimized: boolean; onCloseRoom: () => void }) {
  if (isMinimized) {
    return (
      <div className="fixed bottom-24 right-5 z-[230] max-w-xs p-3 px-4 rounded-2xl bg-zinc-950/95 border border-red-500/20 text-rose-400 font-sans shadow-[0_15px_40px_rgba(0,0,0,0.6)] flex items-center gap-3 active:scale-95 transition-all">
        <div className="w-8 h-8 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 shrink-0">
          <ShieldAlert size={14} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-black uppercase text-red-400 leading-none">Voice Room Error</p>
          <p className="text-[11px] text-gray-400 font-bold mt-1 line-clamp-1">Localized audio pipeline failure.</p>
        </div>
        <button
          onClick={onCloseRoom}
          className="text-gray-500 hover:text-white p-1 transition-colors font-bold text-xs"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C0E17] flex flex-col items-center justify-center p-6 text-center text-white relative">
      <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-6 animate-pulse">
        <ShieldAlert size={32} />
      </div>
      <h2 className="text-lg font-black tracking-tight mb-2 uppercase italic text-rose-500">
        Lobby Session Suspended
      </h2>
      <p className="text-xs text-gray-400 max-w-sm mb-6 leading-relaxed font-semibold">
        An unexpected crash interrupted the audio loop rendering mechanics. Let's return to safe grounds.
      </p>
      <div className="flex gap-4">
        <button
          onClick={() => window.location.reload()}
          className="bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold text-xs uppercase px-5 py-3 rounded-xl transition-all flex items-center gap-2"
        >
          <RefreshCw size={14} /> Reload Client
        </button>
        <button
          onClick={onCloseRoom}
          className="bg-red-500 hover:bg-red-600 text-white font-bold text-xs uppercase px-5 py-3 rounded-xl border-none transition-all flex items-center gap-2"
        >
          <X size={14} /> Exit Room
        </button>
      </div>
    </div>
  );
}

function MainLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const noHeaderPaths = ['/profile', '/story', '/messages'];
  const isNoHeader = noHeaderPaths.some(path => location.pathname === path) || location.pathname.startsWith('/profile/');
  
  // Track validated rooms in a ref to avoid running blocking token refreshes on every minor state change
  const validatedRoomsRef = React.useRef<Record<string, boolean>>({});

  // Instantly initialize room ID on page load to eliminate redundant rendering delays 
  const [activeRoomId, setActiveRoomId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.startsWith('/room/')) {
        const parts = path.split('/');
        const rId = parts[2];
        if (rId && rId !== 'create') {
          return rId;
        }
      } else {
        const searchParams = new URLSearchParams(window.location.search);
        const rParam = searchParams.get('roomId') || searchParams.get('room');
        if (rParam && rParam !== 'create') {
          return rParam;
        }
      }
    }
    return null;
  });

  React.useEffect(() => {
    const checkAndRedirect = async () => {
      // Detect dynamic URL parameter targets (?, &)
      const searchParams = new URLSearchParams(location.search);
      const rParam = searchParams.get('roomId') || searchParams.get('room');
      let targetRoomId = rParam && rParam !== 'create' ? rParam : null;

      if (!targetRoomId && location.pathname.startsWith('/room/')) {
        const parts = location.pathname.split('/');
        const rId = parts[2];
        if (rId && rId !== 'create') {
          targetRoomId = rId;
        }
      }

      // If we have a target room, handle session re-authentication/refreshing once to prevent 403 Errors.
      // We retrieve the token naturally and cache the call to prevent flooding the backend and hanging the mobile main thread.
      if (targetRoomId && user && !validatedRoomsRef.current[targetRoomId]) {
        try {
          console.log("[URLParser] Refreshing and validating Firebase Auth dynamic link session once for room:", targetRoomId);
          if (typeof user.getIdToken === 'function') {
            await user.getIdToken(); // fast, cached, non-forcing retrieval
            validatedRoomsRef.current[targetRoomId] = true;
            console.log("[URLParser] Session validation completed successfully.");
          }
        } catch (e) {
          console.error("[URLParser] Session validation bypassed, attempting soft recovery...", e);
        }
      }

      if (rParam && rParam !== 'create') {
        console.log("[URLParser] Propelling incoming parameter-based room redirection:", rParam);
        navigate(`/room/${rParam}`, { replace: true });
        return;
      }

      // 2. Synchronize standard path changes
      if (location.pathname.startsWith('/room/')) {
        const parts = location.pathname.split('/');
        const rId = parts[2];
        if (rId && rId !== 'create') {
          // If the user's passport card is detected as incomplete or empty, save target and redirect
          if (!authLoading && user && (!profile || !profile.numericId)) {
            console.log("[URLParser] Profile registration needed. Saving target dynamic link root.");
            sessionStorage.setItem('post_login_redirect', `/room/${rId}`);
            toast.warning("Please configure your custom nickname & numeric passport ID before entering! 🪐");
            navigate('/login', { replace: true });
          } else {
            setActiveRoomId(rId);
          }
        }
      } else {
        // Clear active room ID if user navigates away to clean up and unmount the room page cleanly
        setActiveRoomId(null);
      }
    };

    checkAndRedirect();
  }, [location.pathname, location.search, user, profile, authLoading, navigate]);

  return (
    <div className="min-h-screen pb-24 relative overflow-x-hidden bg-bg-dark text-white">
      {!isNoHeader && (
        <header className="px-6 py-4 flex justify-between items-center sticky top-0 bg-bg-dark/50 backdrop-blur-md z-40">
          <Logo size="md" />
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-pink-400 hover:text-pink-300 transition-colors"
              onClick={() => navigate('/discover')}
              title="Discover People"
            >
              <Compass size={22} />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-300">
              <Search size={22} />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-300">
              <Trophy size={22} />
            </Button>
          </div>
        </header>
      )}
      
      <main className={isNoHeader ? '' : 'px-6'}>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="w-full"
          >
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Persistent Audio/Video Room Core View with Smooth Handshake Transition */}
      <AnimatePresence mode="popLayout">
        {activeRoomId && (
          <ErrorBoundary 
            key={`${activeRoomId}_${!location.pathname.startsWith('/room/' + activeRoomId)}`}
            fallback={
              <RoomErrorBoundaryFallback 
                roomId={activeRoomId} 
                isMinimized={!location.pathname.startsWith('/room/' + activeRoomId)} 
                onCloseRoom={() => setActiveRoomId(null)} 
              />
            }
          >
            <RoomPage 
              key={activeRoomId}
              props={{
                roomId: activeRoomId,
                isMinimized: activeRoomId ? !location.pathname.startsWith('/room/' + activeRoomId) : false,
                onCloseRoom: () => setActiveRoomId(null)
              }}
            />
          </ErrorBoundary>
        )}
      </AnimatePresence>

      <ErrorBoundary fallback={
        <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-[#07080E] via-[#0E101E] to-[#07080E] backdrop-blur-3xl border-t border-red-500/20 py-4 px-6 flex justify-between items-center z-50 shadow-[0_-12px_45px_rgba(0,0,0,0.85)] text-red-500 font-sans">
          <div className="flex items-center gap-2">
            <ShieldAlert size={14} className="stroke-[2.5]" />
            <span className="text-[10px] font-black uppercase tracking-wider">Navigation Interface Suspended</span>
          </div>
          <button 
            type="button"
            onClick={() => window.location.href = '/'}
            className="bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl transition-all"
          >
            Reset Client
          </button>
        </div>
      }>
        <BottomNav />
      </ErrorBoundary>
      <Toaster position="top-center" expand={true} richColors />
    </div>
  );
}

export default function App() {
  const { user, profile, loading, banStatus, deviceId } = useAuth();
  
  const [showReconnect, setShowReconnect] = useState(false);
  const [reconnectError, setReconnectError] = useState<string | null>(null);

  React.useEffect(() => {
    // Persistent diagnostic registry for monitoring runtime integrity
    (window as any).__centralizedErrorLogs = (window as any).__centralizedErrorLogs || [];
    (window as any).__connectionHeartbeats = (window as any).__connectionHeartbeats || [];

    // Expose a global method to track and log heartbeats / state changes
    (window as any).__logConnectionHeartbeat = async (
      service: 'webrtc' | 'firestore',
      state: 'connected' | 'interrupted' | 'connecting',
      details?: any
    ) => {
      let latencyMs: number | null = null;
      let peerConnectionStats: any = null;

      if (state === 'interrupted') {
        // Automatically probe network latency by fetching a lightweight resource
        const startTime = performance.now();
        try {
          await fetch(`/?cachebust=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
          latencyMs = Math.round(performance.now() - startTime);
        } catch (e) {
          latencyMs = -1; // Offline/completely unreachable
        }

        // Gather WebRTC connection stats if available
        if (typeof (window as any).__getWebRTCStatus === 'function') {
          peerConnectionStats = (window as any).__getWebRTCStatus();
        }
      }

      const logEntry = {
        timestamp: new Date().toISOString(),
        service,
        state,
        latencyMs,
        peerConnectionStats,
        details: details || {}
      };

      (window as any).__connectionHeartbeats.push(logEntry);
      console.warn(`[CentralizedLogger] Heartbeat [${service.toUpperCase()}]: ${state.toUpperCase()}`, logEntry);

      if (state === 'interrupted') {
        (window as any).__centralizedErrorLogs.push({
          type: `${service}-connection-interrupted`,
          message: `${service.toUpperCase()} heartbeat connection lost. Latency: ${latencyMs === -1 ? 'unreachable/offline' : latencyMs + 'ms'}`,
          timestamp: new Date().toISOString(),
          details: logEntry
        });

        // Trigger connection-error overlay
        const event = new CustomEvent('socket-connection-error', { 
          detail: `${service.toUpperCase()} signaling pipeline interrupted. Probe latency: ${latencyMs === -1 ? 'unreachable/offline' : latencyMs + 'ms'}.`
        });
        window.dispatchEvent(event);
      }
    };

    // System-wide browser online/offline listeners
    const handleOffline = () => {
      (window as any).__logConnectionHeartbeat('firestore', 'interrupted', { reason: 'browser-offline-event' });
      (window as any).__logConnectionHeartbeat('webrtc', 'interrupted', { reason: 'browser-offline-event' });
    };
    const handleOnline = () => {
      (window as any).__logConnectionHeartbeat('firestore', 'connected', { reason: 'browser-online-event' });
      (window as any).__logConnectionHeartbeat('webrtc', 'connected', { reason: 'browser-online-event' });
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    const handleRuntimeError = (event: ErrorEvent) => {
      const errMessage = event.message || '';
      const errStack = event.error?.stack || 'No stack trace';
      
      const lowerMsg = errMessage.toLowerCase();
      // Filter out benign and noisy browser layout, local HMR, or cross-origin extension errors
      if (
        !errMessage ||
        errMessage.trim() === '' ||
        lowerMsg.includes('resizeobserver') ||
        lowerMsg.includes('unknown error') ||
        lowerMsg.includes('script error') ||
        lowerMsg.includes('websocket') ||
        lowerMsg.includes('closed without opened') ||
        lowerMsg.includes('hmr') ||
        lowerMsg.includes('vite')
      ) {
        console.log(`[CentralizedLogger] Filtered benign error: ${errMessage}`);
        return;
      }

      const logEntry = {
        type: 'uncaught-exception',
        message: errMessage,
        stack: errStack,
        timestamp: new Date().toISOString()
      };
      (window as any).__centralizedErrorLogs.push(logEntry);
      console.warn("[CentralizedLogger] Intercepted runtime exception details:", logEntry);

      // Check if error is related to connection/sockets/webrtc/firestore
      if (
        (lowerMsg.includes('socket') || 
        lowerMsg.includes('webrtc') || 
        lowerMsg.includes('peerconnection') || 
        lowerMsg.includes('connection') || 
        lowerMsg.includes('firebase') || 
        lowerMsg.includes('unreachable') || 
        lowerMsg.includes('offline')) &&
        !navigator.onLine
      ) {
        setReconnectError(errMessage || 'Socket/Network connection interrupted.');
        setShowReconnect(true);
      }
    };

    const handlePromiseRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const reasonStr = String(reason || '');
      const errStack = reason?.stack || 'No stack trace';

      const lowerReason = reasonStr.toLowerCase();
      // Filter out benign and noisy browser promise adjustments, local HMR, or websocket issues
      if (
        lowerReason.includes('resizeobserver') ||
        lowerReason.includes('unknown error') ||
        lowerReason.includes('script error') ||
        lowerReason.includes('websocket') ||
        lowerReason.includes('closed without opened') ||
        lowerReason.includes('hmr') ||
        lowerReason.includes('vite')
      ) {
        console.log(`[CentralizedLogger] Filtered benign promise rejection: ${reasonStr}`);
        return;
      }

      const logEntry = {
        type: 'unhandled-promise-rejection',
        message: reasonStr,
        stack: errStack,
        timestamp: new Date().toISOString()
      };
      (window as any).__centralizedErrorLogs.push(logEntry);
      console.warn("[CentralizedLogger] Intercepted unhandled promise rejection details:", logEntry);

      // Trigger user-friendly reconnection notice on database, socket or webrtc interruptions
      if (
        (lowerReason.includes('socket') || 
        lowerReason.includes('webrtc') || 
        lowerReason.includes('peerconnection') || 
        lowerReason.includes('connection') || 
        lowerReason.includes('firebase') || 
        lowerReason.includes('unreachable') || 
        lowerReason.includes('offline') ||
        lowerReason.includes('permission-denied')) &&
        !navigator.onLine
      ) {
        setReconnectError(reasonStr || 'Server real-time pipeline disconnected.');
        setShowReconnect(true);
      }
    };

    window.addEventListener('error', handleRuntimeError);
    window.addEventListener('unhandledrejection', handlePromiseRejection);

    // Global hook to custom emit socket disruption signals from Room page
    const handleCustomSocketAlert = (e: Event) => {
      const detail = (e as any).detail || 'Web socket pipeline offline';
      setReconnectError(detail);
      if (!navigator.onLine) {
        setShowReconnect(true);
      }
    };
    window.addEventListener('socket-connection-error', handleCustomSocketAlert);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('error', handleRuntimeError);
      window.removeEventListener('unhandledrejection', handlePromiseRejection);
      window.removeEventListener('socket-connection-error', handleCustomSocketAlert);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#09090B]">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: [1, 1.05, 1], opacity: 1 }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="flex flex-col items-center gap-8"
        >
          <Logo size="xl" showText={true} />
        </motion.div>
      </div>
    );
  }

  // Intercept and load Full Screen Ban Notice if Device or ID is banned or restricted full lock out
  if (banStatus && (banStatus.isBanned || banStatus.type === 'device_ban' || banStatus.restrictionType === 'ban')) {
    return <BanOverlay banStatus={banStatus} deviceId={deviceId} />;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={
          user ? (
            <MainLayout>
              <Routes>
                <Route path="/" element={<Navigate to="/rooms" replace />} />
                <Route path="/story" element={<HomePage />} />
                <Route path="/rooms" element={<RoomsPage />} />
                <Route path="/moments" element={<MomentsPage />} />
                <Route path="/room/create" element={<CreateRoomPage />} />
                <Route path="/room/:roomId" element={<div className="min-h-screen bg-[#0C101A] flex items-center justify-center p-8 text-center text-sm font-semibold text-gray-500">Entering VIP lounge room...</div>} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/profile/:userId" element={<ProfilePage />} />
                <Route path="/messages" element={<MessagesPage />} />
                <Route path="/messages/:userId" element={<MessagesPage />} />
                <Route path="/wallet" element={<WalletPage />} />
                <Route path="/vip" element={<VIPPage />} />
                <Route path="/vip-rooms" element={<VIPRoomsPage />} />
                <Route path="/agency" element={<AgencyPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/gifts/:userId" element={<GiftsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/store" element={<StorePage />} />
                <Route path="/backpack" element={<BackpackPage />} />
                <Route path="/level" element={<LevelPage />} />
                <Route path="/invite" element={<InvitePage />} />
                <Route path="/support" element={<CustomerServicePage />} />
                <Route path="/events" element={<EventCenterPage />} />
                <Route path="/astrology" element={<AstrologyPage />} />
                <Route path="/family" element={<FamilyPage />} />
                <Route path="/host" element={<HostCenterPage />} />
                <Route path="/verification" element={<VerificationPage />} />
                <Route path="/discover" element={<DiscoverPeoplePage />} />
              </Routes>
            </MainLayout>
          ) : (
            <LoginPage />
          )
        } />
      </Routes>
    </Router>
  );
}
