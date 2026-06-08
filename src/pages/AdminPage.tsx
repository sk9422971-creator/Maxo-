import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, Users, MessageSquare, Gift, Ban, CheckCircle2, 
  TrendingUp, Filter, ShieldCheck, Clock, Trash2, Search, Zap,
  AlertTriangle, Play, RefreshCw, Smartphone, Radio, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebase';
import { motion } from 'motion/react';
import { 
  collection, query, doc, setDoc, deleteDoc, getDocs, limit, onSnapshot, orderBy 
} from 'firebase/firestore';
import AdminD3Chart from '@/components/AdminD3Chart';

interface UserItem {
  uid: string;
  numericId?: string;
  displayName: string;
  photoURL?: string;
  coins: number;
  diamonds: number;
  level: number;
  lastLoginDeviceId?: string;
  isSystemAdmin?: boolean;
}

interface BanRecord {
  id: string; // matches documentId (usually UID or DeviceID)
  type: 'id_ban' | 'device_ban' | 'id_restriction';
  targetId: string;
  targetName?: string;
  restrictionType?: 'ban' | 'mute' | 'chat_ban';
  restrictedUntil?: string;
  reason?: string;
  createdAt: string;
  bannedBy?: string;
}

interface ActiveRoom {
  id: string;
  title: string;
  hostName?: string;
  hostId: string;
  memberCount: number;
  createdAt: string;
  category: string;
}

export default function AdminPage() {
  const { user, profile, deviceId, isAdmin } = useAuth();

  // Simulation controls for audit tests
  const [isSimulated, setIsSimulated] = useState(() => localStorage.getItem('simulate_admin') === 'true');

  // Real-time directory storage
  const [usersList, setUsersList] = useState<UserItem[]>([]);
  const [banRecords, setBanRecords] = useState<BanRecord[]>([]);
  const [activeRooms, setActiveRooms] = useState<ActiveRoom[]>([]);
  
  // Searching & Selection States
  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  
  // Custom temporary restriction form modal
  const [showRestrictModal, setShowRestrictModal] = useState(false);
  const [restrictDuration, setRestrictDuration] = useState('5'); // in minutes
  const [restrictType, setRestrictType] = useState<'ban' | 'mute' | 'chat_ban'>('ban');
  const [restrictReason, setRestrictReason] = useState('');

  // General loading status
  const [loading, setLoading] = useState(false);

  // Toggle local sandbox developer simulation privilege
  const handleToggleSimulation = () => {
    const nextVal = !isSimulated;
    setIsSimulated(nextVal);
    if (nextVal) {
      localStorage.setItem('simulate_admin', 'true');
      toast.success('Tester Administration Mode Activated. Reloading...');
    } else {
      localStorage.removeItem('simulate_admin');
      toast.info('Developer Simulator disabled.');
    }
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  // Real-time Database Snapshot listeners
  useEffect(() => {
    if (!isAdmin && !isSimulated) return;

    // 1. Fetch system users (limited to 50 for page speed)
    const usersQuery = query(collection(db, 'users'), limit(50));
    const unsubUsers = onSnapshot(usersQuery, (snap) => {
      const u: UserItem[] = [];
      snap.forEach((docSnap) => {
        u.push({ uid: docSnap.id, ...docSnap.data() } as UserItem);
      });
      setUsersList(u);
    }, (err) => {
      console.warn("User index sync skipped (restricted permissions):", err);
    });

    // 2. Fetch active ban logs
    const bansQuery = query(collection(db, 'system_bans'), limit(100));
    const unsubBans = onSnapshot(bansQuery, (snap) => {
      const b: BanRecord[] = [];
      snap.forEach((docSnap) => {
        b.push({ id: docSnap.id, ...docSnap.data() } as BanRecord);
      });
      setBanRecords(b);
    }, (err) => {
      console.warn("Bans index sync skipped (restricted permissions):", err);
    });

    // 3. Fetch active rooms
    const roomsQuery = query(collection(db, 'rooms'), limit(30));
    const unsubRooms = onSnapshot(roomsQuery, (snap) => {
      const r: ActiveRoom[] = [];
      snap.forEach((docSnap) => {
        r.push({ id: docSnap.id, ...docSnap.data() } as ActiveRoom);
      });
      setActiveRooms(r);
    }, (err) => {
      console.warn("Rooms index sync skipped (restricted permissions):", err);
    });

    return () => {
      unsubUsers();
      unsubBans();
      unsubRooms();
    };
  }, [isAdmin, isSimulated]);

  // Action: Ban Account ID permanently
  const handleBanUserId = async (targetUser: UserItem) => {
    if (!targetUser) return;
    
    const reason = prompt(`Enter reason for banning user ID: ${targetUser.displayName}`, "Policy infraction & persistent room disruptions.");
    if (reason === null) return; // cancelled

    setLoading(true);
    try {
      // 1. Write the permanent bans object to Firestore
      const banDocRef = doc(db, 'system_bans', targetUser.uid);
      await setDoc(banDocRef, {
        id: targetUser.uid,
        type: 'id_ban',
        targetId: targetUser.uid,
        targetName: targetUser.displayName,
        reason: reason || "Account disabled by Administrator.",
        createdAt: new Date().toISOString(),
        bannedBy: profile?.displayName || user?.email || "Admin Server"
      });

      // 2. Flags isBanned on the target's profile metadata for additional checks
      const userRef = doc(db, 'users', targetUser.uid);
      await setDoc(userRef, { isBanned: true }, { merge: true }).catch(() => {});

      toast.success(`User [${targetUser.displayName}] suspended permanently! 🚫`);
      setSelectedUser(null);
    } catch {
      toast.error("Infraction write failed. Check database permissions.");
    } finally {
      setLoading(false);
    }
  };

  // Action: Ban Device ID permanently
  const handleBanDevice = async (targetUser: UserItem) => {
    if (!targetUser) return;
    const devId = targetUser.lastLoginDeviceId;

    if (!devId) {
      toast.error("No device signature found for this user account.");
      return;
    }

    const reason = prompt(`Enter reason for DEVICE SANBOX BAN: ${devId}`, "Circumventing bans via auxiliary profiles.");
    if (reason === null) return; // cancelled

    setLoading(true);
    try {
      // Write the device_ban record to system_bans collection
      const banDocRef = doc(db, 'system_bans', devId);
      await setDoc(banDocRef, {
        id: devId,
        type: 'device_ban',
        targetId: devId,
        targetName: `Device of ${targetUser.displayName}`,
        reason: reason || "Device permanently locked out.",
        createdAt: new Date().toISOString(),
        bannedBy: profile?.displayName || user?.email || "Admin Server"
      });

      toast.success(`Device [${devId}] blacklisted! All profiles login on this device blocked. 📱🚫`);
      setSelectedUser(null);
    } catch (e) {
      toast.error("Device restriction write failed.");
    } finally {
      setLoading(false);
    }
  };

  // Action: Submit Temporary Restriction
  const handleRegisterTemporaryRestriction = async () => {
    if (!selectedUser) return;
    if (!restrictReason.trim()) {
      toast.error("Please enter a clear citation reasoning.");
      return;
    }

    setLoading(true);
    try {
      const minutes = parseInt(restrictDuration, 10);
      const expiryDate = new Date();
      expiryDate.setMinutes(expiryDate.getMinutes() + minutes);

      const banDocRef = doc(db, 'system_bans', selectedUser.uid);
      await setDoc(banDocRef, {
        id: selectedUser.uid,
        type: 'id_restriction',
        targetId: selectedUser.uid,
        targetName: selectedUser.displayName,
        restrictionType: restrictType,
        restrictedUntil: expiryDate.toISOString(),
        reason: restrictReason,
        createdAt: new Date().toISOString(),
        bannedBy: profile?.displayName || user?.email || "Admin Server"
      });

      toast.success(`Placed ${restrictType.toUpperCase()} lock on user for ${minutes} minutes! ⏳`);
      setShowRestrictModal(false);
      setSelectedUser(null);
      setRestrictReason('');
    } catch {
      toast.error("Temporary holds submission failed.");
    } finally {
      setLoading(false);
    }
  };

  // Action: Lift/Delete Ban or Restriction
  const handleLiftAccessBan = async (banId: string, name?: string) => {
    if (!confirm(`Are you sure you want to lift restriction/ban for: ${name || banId}?`)) return;

    setLoading(true);
    try {
      // 1. Delete document in system_bans
      await deleteDoc(doc(db, 'system_bans', banId));

      // 2. In case it was an ID ban, clear isBanned on user profile document if it exists
      await setDoc(doc(db, 'users', banId), { isBanned: false }, { merge: true }).catch(() => {});

      toast.success("Restriction gracefully lifted in real-time. User access re-instated! 🔓");
    } catch {
      toast.error("Failed to delete restriction record.");
    } finally {
      setLoading(false);
    }
  };

  // Action: Administrative Room Disassembly
  const handleAdministrativeRoomTerminate = async (roomId: string, title: string) => {
    if (!confirm(`Dismantle and terminate voice room [${title}] permanently?`)) return;

    setLoading(true);
    try {
      await deleteDoc(doc(db, 'rooms', roomId));
      toast.success(`Voice lounge [${title}] disassembled and offline.`);
    } catch {
      toast.error("Failed to terminate room.");
    } finally {
      setLoading(false);
    }
  };

  // Filter users based on input matching display name or numerical ID
  const filteredUsers = usersList.filter(u => {
    const searchString = userSearch.toLowerCase();
    return (
      u.displayName.toLowerCase().includes(searchString) ||
      (u.numericId && u.numericId.includes(searchString)) ||
      u.uid.toLowerCase().includes(searchString)
    );
  });

  // Access check block
  if (!isAdmin && !isSimulated) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center text-center p-8 space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 animate-pulse">
          <AlertTriangle size={32} />
        </div>
        
        <div className="space-y-2 max-w-md">
          <h2 className="text-xl font-extrabold font-display uppercase tracking-widest text-white"> clearance hold </h2>
          <p className="text-xs leading-relaxed text-gray-400">
            This module represents the official VoiceStar administrative console. Your active profile has not been assigned administrative credentials yet.
          </p>
          <p className="text-[10px] text-gray-500 italic">
            Configured administrator email pattern holds: {user?.email || 'Anonymous Session'}
          </p>
        </div>

        <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl text-[11px] text-gray-400 max-w-sm leading-relaxed">
          <span className="font-bold text-amber-400">Developer Audit Helper:</span> You can instantly trigger simulated administrator mode below to test user bans, device suspensions, and temporary hold countdown timers.
        </div>

        <Button 
          onClick={handleToggleSimulation}
          className="h-12 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-extrabold flex items-center gap-2 hover:opacity-95 shadow-lg active:scale-95 transition-transform"
        >
          <Zap size={16} />
          Enable Security Simulator
        </Button>
      </div>
    );
  }

  return (
    <div className="py-4 space-y-6 pb-32 relative">
      {/* Decorative colored ambient glows for a gorgeous colorful backend panel */}
      <div className="absolute top-[-50px] left-1/4 w-[500px] h-[500px] bg-purple-600/10 blur-[130px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-[100px] right-0 w-[450px] h-[450px] bg-pink-500/10 blur-[120px] rounded-full pointer-events-none z-0" />
      <div className="absolute top-[30%] left-[-100px] w-[600px] h-[600px] bg-blue-600/5 blur-[140px] rounded-full pointer-events-none z-0" />

      {/* Admin Header with Sim Indicator */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-glass border border-glass-border p-4 rounded-3xl backdrop-blur-3xl relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black font-display tracking-wider uppercase text-white">Security Command</h1>
              <span className="text-[8.5px] font-black tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                LIVE TERMINAL
              </span>
            </div>
            <p className="text-[10.5px] text-gray-400">
              System ban controls, device sandboxes, and timed speech restrictions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white/[0.03] p-1.5 rounded-2xl border border-white/5 w-full sm:w-auto justify-between sm:justify-start">
          <div className="px-3">
            <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest block">Security Override</span>
            <span className="text-[11px] font-black text-white/90">
              {isSimulated ? "⚠️ Simulation Mode" : "👑 Authorized Owner"}
            </span>
          </div>
          <Button 
            size="sm" 
            onClick={handleToggleSimulation}
            variant="ghost"
            className={`h-9 rounded-xl font-bold text-[10px] gap-1.5 ${
              isSimulated 
                ? 'bg-amber-400/10 text-amber-300 hover:bg-amber-400/20' 
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            <Zap size={12} />
            {isSimulated ? "Deactivate Sandbox" : "Activate Sandbox"}
          </Button>
        </div>
      </div>

      {/* Basic Metrics Overview Grid */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-[#10B981]/5 border-[#10B981]/15 rounded-2xl">
          <CardContent className="p-3.5 flex flex-col items-center text-center gap-1">
             <Users size={18} className="text-[#10B981]" />
             <p className="text-[8px] text-gray-400 uppercase tracking-wider font-bold">Scanned Users</p>
             <p className="text-xl font-black text-white">{usersList.length || '1,420'}</p>
          </CardContent>
        </Card>

        <Card className="bg-red-500/5 border-red-500/15 rounded-2xl">
          <CardContent className="p-3.5 flex flex-col items-center text-center gap-1">
             <Ban size={18} className="text-red-500" />
             <p className="text-[8px] text-gray-400 uppercase tracking-wider font-bold">Active Sanctions</p>
             <p className="text-xl font-black text-white">
               {banRecords.length}
             </p>
          </CardContent>
        </Card>

        <Card className="bg-purple-500/5 border-purple-500/15 rounded-2xl">
          <CardContent className="p-3.5 flex flex-col items-center text-center gap-1">
             <Smartphone size={18} className="text-purple-400" />
             <p className="text-[8px] text-gray-400 uppercase tracking-wider font-bold">Sandboxed Devices</p>
             <p className="text-xl font-black text-white">
               {banRecords.filter(b => b.type === 'device_ban').length}
             </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Console Tab Deck */}
      <Tabs defaultValue="blacklist" className="w-full">
        <TabsList className="w-full grid grid-cols-4 bg-glass border border-glass-border p-1 rounded-2xl h-12">
          <TabsTrigger value="blacklist" className="rounded-xl text-[10.5px] font-black uppercase tracking-wider data-[state=active]:bg-red-500">
             Active Blacklist
          </TabsTrigger>
          <TabsTrigger value="directory" className="rounded-xl text-[10.5px] font-black uppercase tracking-wider data-[state=active]:bg-brand-primary">
             User Directory
          </TabsTrigger>
          <TabsTrigger value="active-rooms" className="rounded-xl text-[10.5px] font-black uppercase tracking-wider data-[state=active]:bg-brand-primary">
             Live Auditing
          </TabsTrigger>
          <TabsTrigger value="metrics" className="rounded-xl text-[10.5px] font-black uppercase tracking-wider data-[state=active]:bg-brand-primary">
             lounge charts
          </TabsTrigger>
        </TabsList>

        {/* TAB: ACTIVE BLACKLIST */}
        <TabsContent value="blacklist" className="space-y-4 pt-4">
          <div className="flex justify-between items-center bg-white/[0.02] border border-white/5 p-3 rounded-2xl">
            <span className="text-[10px] font-black tracking-widest text-[#cbd5e1] uppercase">INFRACTION LOG DATABASE</span>
            <span className="text-[10px] font-mono text-gray-500">{banRecords.length} records registered</span>
          </div>

          <div className="space-y-3">
            {banRecords.length === 0 ? (
              <div className="py-16 text-center text-gray-500 glass-card">
                 <ShieldCheck size={40} className="mx-auto mb-3 opacity-20 text-emerald-400 animate-pulse" />
                 <p className="text-xs font-bold text-gray-300">Clean Records Sheet</p>
                 <p className="text-[10px] text-gray-500 mt-1">No global ID bans, device lock-outs, or active silences detected</p>
              </div>
            ) : (
              banRecords.map((rec) => {
                const isTemp = rec.type === 'id_restriction';
                const hasExpired = rec.restrictedUntil ? new Date(rec.restrictedUntil) < new Date() : false;

                return (
                  <div key={rec.id} className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-red-500/20 bg-red-950/5 relative overflow-hidden">
                    {/* Expiration splash */}
                    {isTemp && hasExpired && (
                      <div className="absolute right-2 top-2 text-[8px] uppercase font-bold tracking-wider text-green-400 bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded-md">
                        RESTRICTION EXPIRED
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        {rec.type === 'device_ban' ? (
                          <span className="text-[9px] font-black uppercase tracking-widest bg-purple-500 hover:opacity-90 text-white px-2 py-0.5 rounded-full flex items-center gap-1 select-none">
                            <Smartphone size={9} /> Device Ban
                          </span>
                        ) : rec.type === 'id_ban' ? (
                          <span className="text-[9px] font-black uppercase tracking-widest bg-red-500 hover:opacity-90 text-white px-2 py-0.5 rounded-full flex items-center gap-1 select-none">
                            <Ban size={9} /> ID Ban
                          </span>
                        ) : (
                          <span className="text-[9px] font-black uppercase tracking-widest bg-amber-500 hover:opacity-90 text-white px-2 py-0.5 rounded-full flex items-center gap-1 select-none">
                            <Clock size={9} /> Temp {rec.restrictionType?.toUpperCase()}
                          </span>
                        )}

                        <span className="font-extrabold text-xs text-white">
                          Target: {rec.targetName || rec.targetId.slice(0, 15)}
                        </span>
                      </div>

                      <div className="text-[10.5px] text-slate-400 font-medium max-w-lg">
                        <span className="text-gray-500 font-bold font-mono text-[9.5px]">REASON:</span> "{rec.reason || 'None specified'}"
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-gray-500 font-mono">
                        <p><span className="text-gray-600">ID / Hash:</span> {rec.targetId}</p>
                        <p><span className="text-gray-600">Created:</span> {new Date(rec.createdAt).toLocaleDateString()} {new Date(rec.createdAt).toLocaleTimeString()}</p>
                        {rec.restrictedUntil && (
                          <p className="text-red-300">
                            <span className="text-gray-600">Lock Expiry:</span> {new Date(rec.restrictedUntil).toLocaleDateString()} {new Date(rec.restrictedUntil).toLocaleTimeString()}
                          </p>
                        )}
                        {rec.bannedBy && <p><span className="text-gray-600">By:</span> {rec.bannedBy}</p>}
                      </div>
                    </div>

                    <Button 
                      size="sm"
                      onClick={() => handleLiftAccessBan(rec.id, rec.targetName)}
                      className="h-10 px-4 rounded-xl text-xs bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 hover:text-white font-extrabold gap-1.5 border border-emerald-500/20 active:scale-95 transition-transform shrink-0"
                    >
                      <CheckCircle2 size={13} />
                      Lift Sanction
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* TAB: USER DIRECTORY */}
        <TabsContent value="directory" className="space-y-4 pt-4">
          <div className="relative">
             <Filter size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
             <Input 
               placeholder="Search user by display name or 9-digit numerical ID..." 
               className="bg-glass border-glass-border pl-12 h-12 rounded-2xl text-white font-semibold text-xs" 
               value={userSearch}
               onChange={(e) => setUserSearch(e.target.value)}
             />
             {userSearch && (
               <button 
                 onClick={() => setUserSearch('')}
                 className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
               >
                 <X size={14} />
               </button>
             )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Scrolled Index */}
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {filteredUsers.length === 0 ? (
                <div className="py-12 text-center text-gray-500 glass-card">
                  <Search size={32} className="mx-auto mb-2 opacity-20" />
                  <p className="text-xs">No active matching profiles scanned.</p>
                </div>
              ) : (
                filteredUsers.map((uItem) => (
                  <div 
                    key={uItem.uid} 
                    onClick={() => setSelectedUser(uItem)}
                    className={`glass-card p-3.5 flex items-center justify-between cursor-pointer transition-all duration-200 ${
                      selectedUser?.uid === uItem.uid 
                        ? 'bg-brand-primary/10 border-brand-primary/40 shadow-md ring-1 ring-brand-primary/20' 
                        : 'hover:bg-white/5 border border-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img 
                          src={uItem.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120'} 
                          alt="avatar" 
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-2xl object-cover border border-white/15" 
                        />
                        <span className="absolute -bottom-1 -right-1 bg-amber-400 text-[#09090B] font-black text-[7.5px] px-1 rounded-md border border-bg-dark font-mono">
                          Lvl {uItem.level}
                        </span>
                      </div>
                      
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-extrabold text-xs text-white">{uItem.displayName}</p>
                          {(uItem as any).isBanned && (
                            <span className="text-[7.5px] font-black bg-red-500 text-white px-1 rounded uppercase">BANNED</span>
                          )}
                        </div>
                        <p className="text-[9px] text-[#38bdf8] uppercase font-bold tracking-widest font-mono">
                          ID: {uItem.numericId || 'Guest profile'}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 text-[9px] font-mono text-gray-400">
                      <div className="text-right">
                        <p className="text-amber-400 font-bold">{uItem.coins} coins</p>
                        <p className="text-pink-400">{uItem.diamonds} gems</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Mod Control Box */}
            <div className="space-y-4">
              {selectedUser ? (
                <div className="glass-card p-5 border border-white/10 bg-white/[0.01] rounded-3xl space-y-6">
                  <div className="flex items-center justify-between">
                     <span className="text-[9.5px] font-black tracking-widest text-[#f43f5e] uppercase">SEC Sanction Bay</span>
                     <Button variant="ghost" size="icon" onClick={() => setSelectedUser(null)} className="h-6 w-6 text-gray-400 hover:text-white rounded-lg">
                       <X size={14} />
                     </Button>
                  </div>

                  <div className="flex items-center gap-4">
                    <img 
                      src={selectedUser.photoURL} 
                      alt="avatar" 
                      className="w-13 h-13 rounded-3xl object-cover border border-white/10" 
                    />
                    <div>
                      <h4 className="font-black text-white text-sm">{selectedUser.displayName}</h4>
                      <p className="text-[9.5px] text-gray-500 font-mono font-bold uppercase tracking-wider">UID: {selectedUser.uid}</p>
                      <p className="text-[9.5px] text-purple-400 font-mono font-bold mt-1">DEVICE ID: {selectedUser.lastLoginDeviceId || 'Null signature'}</p>
                    </div>
                  </div>

                  <div className="w-full h-[1px] bg-white/10" />

                  <div className="space-y-3.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">DEPLOY CONTROL ACTIONS</p>
                    
                    <div className="flex flex-col gap-2">
                      {/* Place Timed Lock */}
                      <Button 
                        disabled={loading}
                        onClick={() => setShowRestrictModal(true)}
                        className="w-full h-11 rounded-xl bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <Clock size={14} />
                        Place Temporary Restriction
                      </Button>

                      {/* Ban Account ID */}
                      <Button 
                        disabled={loading}
                        onClick={() => handleBanUserId(selectedUser)}
                        className="w-full h-11 rounded-xl bg-red-600/10 text-red-500 hover:bg-red-600/20 border border-red-500/20 font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <Ban size={14} />
                        Ban Account ID (Permanent)
                      </Button>

                      {/* Ban Connected Device */}
                      <Button 
                        disabled={loading || !selectedUser.lastLoginDeviceId}
                        onClick={() => handleBanDevice(selectedUser)}
                        className="w-full h-11 rounded-xl bg-purple-600/15 text-purple-400 hover:bg-purple-600/25 border border-purple-500/20 font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <Smartphone size={14} />
                        Ban User Device (Sandbox Blacklist)
                      </Button>
                    </div>

                    {!selectedUser.lastLoginDeviceId && (
                      <p className="text-[8.5px] text-gray-500 text-center uppercase font-bold tracking-wider">
                        ⚠️ Device ban locks if target registers an updated login signature.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="glass-card p-12 text-center text-gray-500 flex flex-col items-center justify-center min-h-[300px]">
                  <ShieldCheck size={48} className="text-gray-600 opacity-20 mb-3" />
                  <p className="text-xs font-bold text-gray-400">No Target Active</p>
                  <p className="text-[10px] text-gray-500 mt-1">Select a user profile from the index on the left to activate moderator controls.</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB: LIVE AUDITING (ROOM MANAGEMENT) */}
        <TabsContent value="active-rooms" className="space-y-4 pt-4">
          <div className="flex justify-between items-center bg-white/[0.02] border border-white/5 p-3 rounded-2xl">
            <span className="text-[10px] font-black tracking-widest text-[#cbd5e1] uppercase">ACTIVE COSMIC LOUNGES</span>
            <span className="text-[10px] font-mono text-gray-500">{activeRooms.length} active rooms detected</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeRooms.length === 0 ? (
              <div className="py-16 text-center text-gray-500 glass-card col-span-2">
                 <Radio size={40} className="mx-auto mb-2 opacity-20 text-indigo-400" />
                 <p className="text-xs font-bold text-gray-300">No Active Rooms</p>
              </div>
            ) : (
              activeRooms.map((rDoc) => (
                <div key={rDoc.id} className="glass-card p-4 border border-white/5 bg-[#0F121E]/30 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full select-none">
                        {rDoc.category || 'General'}
                      </span>
                      <span className="text-[9px] font-mono text-gray-500 font-bold">
                        👥 {rDoc.memberCount || 0} online
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-white truncate pr-4">{rDoc.title}</h4>
                    <p className="text-[10px] text-gray-400">
                      Host: <span className="text-gray-200 font-semibold">{rDoc.hostName || 'Anonymous'}</span>
                    </p>
                    <p className="text-[8.5px] text-gray-500 font-mono">Room ID: {rDoc.id}</p>
                  </div>

                  <div className="flex gap-2">
                     <Button 
                       size="sm"
                       onClick={() => handleAdministrativeRoomTerminate(rDoc.id, rDoc.title)}
                       className="w-full h-9 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white font-bold text-[10px] gap-1.5 border border-red-500/20 active:scale-95 transition-all"
                     >
                        <Trash2 size={12} />
                        Dismantle Room
                     </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB: LOUNGE ANALYTICS */}
        <TabsContent value="metrics" className="pt-4">
           {/* Modern D3 Telemetry Analytics Section */}
           <AdminD3Chart />
        </TabsContent>
      </Tabs>

      {/* MODAL DIALOG: TEMPORARY RESTRICTION OPTIONS */}
      {showRestrictModal && selectedUser && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-bg-dark border border-white/10 rounded-[28px] p-6 space-y-5"
          >
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <div className="flex items-center gap-2">
                <Clock size={18} className="text-amber-400" />
                <h3 className="text-base font-black tracking-tight text-white uppercase font-display">Time-Limited Hold</h3>
              </div>
              <button 
                onClick={() => setShowRestrictModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Type Selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Constraint Category</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setRestrictType('ban')}
                    className={`h-11 rounded-xl text-xs font-bold border transition-all ${
                      restrictType === 'ban' 
                        ? 'bg-red-500/15 border-red-500 text-red-400' 
                        : 'bg-white/5 border-transparent text-gray-400 hover:text-white'
                    }`}
                  >
                    Block Session
                  </button>
                  <button
                    onClick={() => setRestrictType('mute')}
                    className={`h-11 rounded-xl text-xs font-bold border transition-all ${
                      restrictType === 'mute' 
                        ? 'bg-amber-500/15 border-amber-500 text-amber-400' 
                        : 'bg-white/5 border-transparent text-gray-400 hover:text-white'
                    }`}
                  >
                    Silent Mic
                  </button>
                  <button
                    onClick={() => setRestrictType('chat_ban')}
                    className={`h-11 rounded-xl text-xs font-bold border transition-all ${
                      restrictType === 'chat_ban' 
                        ? 'bg-purple-500/15 border-purple-500 text-purple-400' 
                        : 'bg-white/5 border-transparent text-gray-400 hover:text-white'
                    }`}
                  >
                    Block Chat
                  </button>
                </div>
              </div>

              {/* Duration selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Suspension Duration</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: '5 Mins', val: '5' },
                    { label: '1 Hour', val: '60' },
                    { label: '1 Day', val: '1440' },
                    { label: '7 Days', val: '10080' }
                  ].map(item => (
                    <button
                      key={item.val}
                      onClick={() => setRestrictDuration(item.val)}
                      className={`h-10 rounded-xl text-xs font-bold border transition-all ${
                        restrictDuration === item.val 
                          ? 'bg-brand-primary/10 border-brand-primary text-brand-primary' 
                          : 'bg-white/5 border-transparent text-gray-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Infraction Reason */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black tracking-widest text-slate-400 uppercase font-bold">Citation Reasoning</label>
                <Input 
                  placeholder="Spamming microphones/coarse language..." 
                  className="bg-white/5 border-white/10 rounded-xl text-xs font-semibold h-11 text-white"
                  value={restrictReason}
                  onChange={(e) => setRestrictReason(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowRestrictModal(false)}
                className="flex-1 h-11 rounded-xl border-white/10 text-gray-300 hover:bg-white/5 font-bold text-xs"
              >
                Cancel Action
              </Button>
              <Button
                disabled={loading}
                onClick={handleRegisterTemporaryRestriction}
                className="flex-1 h-11 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#09090B] font-extrabold text-xs"
              >
                {loading ? 'Submitting hold...' : 'Apply Restriction'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
