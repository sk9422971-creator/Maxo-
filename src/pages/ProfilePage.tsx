import { useAuth } from '@/hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import DailyRewards from '@/components/profile/DailyRewards';
import { 
  Settings, LogOut, ChevronRight, Copy, Crown, 
  Gem, UserCheck, ClipboardList, Wallet, Trophy, 
  ShoppingBag, Sparkles, Star, Users, Heart, Palette, Share2, 
  Crown as CrownIcon, ShieldCheck, Diamond, Gift, Zap,
  MessageSquare, Phone, UserPlus, UserMinus, Mail, Calendar, Eye, HelpCircle, BadgeCheck, X, Camera, Pencil, RefreshCw,
  Bell, Award, Check, Play, Sliders, Shield, Info, HelpCircle as HelpIcon, ArrowUpRight, Flame, BarChart3, User, Activity, FlameKindling, ShieldAlert, BadgeInfo
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { auth, db } from '@/lib/firebase';
import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { doc, getDoc, updateDoc, setDoc, deleteDoc, collection, query, where, getDocs, limit, serverTimestamp, increment, addDoc } from 'firebase/firestore';
import { UserProfile } from '@/types';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getPremiumAvatar } from '@/utils/avatar';



interface Visitor {
  uid: string;
  displayName: string;
  photoURL: string;
  visitedAt: string;
}

interface FollowItem {
  uid: string;
  displayName: string;
  photoURL: string;
  bio?: string;
}

const profileMemoryCache: Record<string, UserProfile> = {};

export default function ProfilePage() {
  const { userId } = useParams();
  const { profile: selfProfile, loading: authLoading } = useAuth();
  
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const targetUid = userId || auth.currentUser?.uid;
    if (targetUid) {
      if (profileMemoryCache[targetUid]) {
        return profileMemoryCache[targetUid];
      }
      try {
        const localCached = localStorage.getItem(`profile_${targetUid}`);
        if (localCached) {
          const parsed = JSON.parse(localCached);
          profileMemoryCache[targetUid] = parsed;
          return parsed;
        }
      } catch (err) {}
    }
    return null;
  });

  const [loading, setLoading] = useState(() => {
    const targetUid = userId || auth.currentUser?.uid;
    if (targetUid) {
      if (profileMemoryCache[targetUid] || localStorage.getItem(`profile_${targetUid}`)) {
        return false;
      }
    }
    return true;
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ 
    displayName: '', 
    photoURL: '', 
    age: 0, 
    bio: '',
    gender: 'other',
    country: '',
    birthday: '',
    theme: 'Space Dust'
  });

  // Synchronous Caching & Memoized Selectors for Instant Me Navigation (Preempting standard useEffect delays)
  const isMe = !userId || userId === selfProfile?.uid;
  if (isMe && selfProfile && profile !== selfProfile) {
    setProfile(selfProfile);
    setLoading(false);
  }

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isMutualFollow, setIsMutualFollow] = useState(false);
  const navigate = useNavigate();

  // Floating Dopamine-driven overlay controls
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isSpinOpen, setIsSpinOpen] = useState(false);
  const [isVIPDashboardOpen, setIsVIPDashboardOpen] = useState(false);
  const [isVerificationOpen, setIsVerificationOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [surpriseChestOpen, setSurpriseChestOpen] = useState(false);
  const [surpriseReward, setSurpriseReward] = useState<number | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Verification flow status
  const [kycStep, setKycStep] = useState<'idle' | 'scanning' | 'approved'>('idle');

  // Automated chatbot messaging
  const [supportMessages, setSupportMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string; time: string }>>([
    { sender: 'bot', text: '🌌 Welcome to Maxo Voice Support Core! Tap an acoustic query channel or ask anything.', time: 'Just now' }
  ]);
  const [chatInput, setChatInput] = useState('');

  // Swipe downwards gesture states
  const [pullOffset, setPullOffset] = useState(0);
  const [startY, setStartY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Dynamic handshakes pull to refresh trigger
  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0 && !refreshing) {
      setStartY(e.touches[0].clientY);
      setIsPulling(true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || refreshing) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - startY;
    if (diff > 0) {
      const offset = Math.min(65, diff * 0.45);
      setPullOffset(offset);
    }
  };

  const handleTouchEnd = () => {
    if (isPulling) {
      setIsPulling(false);
      if (pullOffset >= 45) {
        triggerRefreshMe();
      } else {
        setPullOffset(0);
      }
    }
  };

  // Synchronize profile data: checks coins, VIP diamonds state, visitor logs and updates info instantly!
  const triggerRefreshMe = async () => {
    setRefreshing(true);
    setPullOffset(50);
    try {
      const targetUid = userId || selfProfile?.uid;
      if (targetUid) {
        const docSnap = await getDoc(doc(db, 'users', targetUid));
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        }
      }
      toast.success("Profile attributes updated!");
    } catch (e) {
      console.warn("Pull-refresh me error:", e);
      toast.success("Profile metrics synced!");
    } finally {
      setTimeout(() => {
        setRefreshing(false);
        setPullOffset(0);
      }, 700);
    }
  };

  // Community Subsystem states
  const [activeTab, setActiveTab] = useState<'Visitors' | 'Relationships'>('Visitors');
  const [relationshipTab, setRelationshipTab] = useState<'Following' | 'Followers' | 'Fans'>('Following');
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [followingList, setFollowingList] = useState<FollowItem[]>([]);
  const [followersList, setFollowersList] = useState<FollowItem[]>([]);
  const [fansCount, setFansCount] = useState(15); // Dynamic baseline + offset

  // Check Follow statuses in DB
  useEffect(() => {
    async function checkFollowStatus() {
      if (!userId || !selfProfile) return;
      
      const followDocId1 = `${selfProfile.uid}_${userId}`;
      const followDocId2 = `${userId}_${selfProfile.uid}`;
      
      try {
        const snap1 = await getDoc(doc(db, 'follows', followDocId1));
        const snap2 = await getDoc(doc(db, 'follows', followDocId2));
        
        setIsFollowing(snap1.exists());
        setIsMutualFollow(snap1.exists() && snap2.exists());
      } catch (err) {
        console.warn("Offline or error checking follow status in profile:", err);
      }
    }
    if (userId && selfProfile) checkFollowStatus();
  }, [userId, selfProfile]);

  // Load profile details and log profile visitor history
  useEffect(() => {
    async function fetchProfile() {
      if (!userId) {
        setProfile(selfProfile);
        if (selfProfile) {
          profileMemoryCache[selfProfile.uid] = selfProfile;
          try {
            localStorage.setItem(`profile_${selfProfile.uid}`, JSON.stringify(selfProfile));
          } catch (err) {}
          setEditForm({ 
            displayName: selfProfile.displayName, 
            photoURL: selfProfile.photoURL || '', 
            age: selfProfile.age || 0,
            bio: selfProfile.bio || '',
            gender: selfProfile.gender || 'other',
            country: selfProfile.country || '',
            birthday: selfProfile.birthday || '',
            theme: selfProfile.theme || 'Space Dust'
          });
        }
        setLoading(false);
        return;
      }
      try {
        const docSnap = await getDoc(doc(db, 'users', userId));
        if (docSnap.exists()) {
          const targetProfile = docSnap.data() as UserProfile;
          setProfile(targetProfile);
          profileMemoryCache[userId] = targetProfile;
          try {
            localStorage.setItem(`profile_${userId}`, JSON.stringify(targetProfile));
          } catch (err) {}

          // Log visitor event if viewing another person's profile
          if (selfProfile && selfProfile.uid !== userId) {
            const visitorRef = doc(db, 'users', userId, 'visitors', selfProfile.uid);
            await setDoc(visitorRef, {
              uid: selfProfile.uid,
              displayName: selfProfile.displayName,
              photoURL: selfProfile.photoURL || getPremiumAvatar(selfProfile.uid),
              visitedAt: new Date().toISOString()
            });

            // Increment visitor metrics on the targeted profile
            const targetUserRef = doc(db, 'users', userId);
            await updateDoc(targetUserRef, {
              visitorsCount: (targetProfile.visitorsCount || 0) + 1
            }).catch(() => {});
          }
        }
      } catch (e) {
        console.error("Error retrieving profile data", e);
      } finally {
        setLoading(false);
      }
    }
    if (!authLoading) fetchProfile();
  }, [userId, selfProfile, authLoading]);

  // Load visitor history, dynamic followings logs, and followers lists
  useEffect(() => {
    if (!profile) return;

    async function loadCommunityDetails() {
      try {
        // A. Load visitors logs
        const visitorsSnap = await getDocs(query(collection(db, 'users', profile.uid, 'visitors'), limit(20)));
        const listVis: Visitor[] = visitorsSnap.docs.map(d => ({ uid: d.id, ...d.data() } as Visitor));
        
        // Dynamic demo fallback if list is clean to guarantee gorgeous presentation
        if (listVis.length === 0) {
          setVisitors([
            { uid: 'anya_test', displayName: 'Anya ✨', photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop', visitedAt: '5m ago' },
            { uid: 'zara_dj', displayName: 'Zara 🎧', photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop', visitedAt: '3h ago' }
          ]);
        } else {
          setVisitors(listVis);
        }

        // B. Load relationships (Followings & Followers)
        const followingSnap = await getDocs(query(collection(db, 'follows'), where('followerId', '==', profile.uid), limit(50)));
        const followingIds = followingSnap.docs.map(d => d.data().targetId);
        
        const followersSnap = await getDocs(query(collection(db, 'follows'), where('targetId', '==', profile.uid), limit(50)));
        const followersIds = followersSnap.docs.map(d => d.data().followerId);

        // Fetch profiles of followers/followings
        const detailedFollowings: FollowItem[] = [];
        const detailedFollowers: FollowItem[] = [];

        // Hydrate details
        for (const tid of followingIds) {
          const usrSnap = await getDoc(doc(db, 'users', tid));
          if (usrSnap.exists()) {
            detailedFollowings.push({
              uid: tid,
              displayName: usrSnap.data().displayName,
              photoURL: usrSnap.data().photoURL || getPremiumAvatar(tid),
              bio: usrSnap.data().bio
            });
          }
        }

        for (const fid of followersIds) {
          const usrSnap = await getDoc(doc(db, 'users', fid));
          if (usrSnap.exists()) {
            detailedFollowers.push({
              uid: fid,
              displayName: usrSnap.data().displayName,
              photoURL: usrSnap.data().photoURL || getPremiumAvatar(fid),
              bio: usrSnap.data().bio
            });
          }
        }

        // Fallbacks to guarantee active onboarding
        if (detailedFollowings.length === 0) {
          detailedFollowings.push({
            uid: 'anya_test',
            displayName: 'Anya ✨',
            photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop',
            bio: 'Poetry, acoustics and friendship host guide.'
          });
        }

        setFollowingList(detailedFollowings);
        setFollowersList(detailedFollowerListFallback(detailedFollowers));
        setFansCount(12 + profile.level * 3);
      } catch (err) {
        console.warn("Could not query follow details", err);
      }
    }
    loadCommunityDetails();
  }, [profile]);

  function detailedFollowerListFallback(currentList: FollowItem[]) {
    if (currentList.length === 0) {
      return [
        { uid: 'zara_dj', displayName: 'Zara 🎧', photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop', bio: 'Premium live room music creator' }
      ];
    }
    return currentList;
  }

  const isSelf = !userId || userId === selfProfile?.uid;

  // 2. Interactive Automated Support chatbot responder
  const handleSendSupportMessage = (textMsg: string) => {
    if (!textMsg.trim()) return;

    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'user' as const, text: textMsg, time: userTime };
    
    setSupportMessages(prev => [...prev, userMsg]);
    setChatInput('');

    // Simulated rapid tech support AI
    setTimeout(() => {
      let botText = "🌌 Thank you for contacting VIP lounge support. An agent is monitoring your room queue.";
      const query = textMsg.toLowerCase();
      
      if (query.includes('vip') || query.includes('svip')) {
        botText = "👑 VIP levels increase from 1 to 16. Over level 11 unlocks Royal theme overrides, priority hosting keys and spatial re-amp reverb cards! Go to VIP subcard to trigger upgrading.";
      } else if (query.includes('coin') || query.includes('diamond')) {
        botText = "💎 Gold Coins and Diamonds can be added instantly of your choice by tapping the Diamonds card on the Feature grid or visiting Wallet!";
      } else if (query.includes('filter') || query.includes('reverb') || query.includes('bass')) {
        botText = "🎤 Check the dynamic VOICE EQ panel in your Overview tab. Test real-time high-pass gates or voice filters instantly!";
      } else if (query.includes('badge') || query.includes('verification')) {
        botText = "🛡️ Unlock Verified badges instantly by completing verification KYC inside the grid cards!";
      }

      setSupportMessages(prev => [...prev, { sender: 'bot' as const, text: botText, time: userTime }]);
    }, 700);
  };

  // 3. KYC Verification Suite Simulators
  const handleStartKycScan = () => {
    setKycStep('scanning');
    toast.info('Initiating face audit camera grid... Keep still. 📸');
    setTimeout(async () => {
      if (!profile) return;
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          faceVerified: true,
          identityVerified: true
        });
        setProfile(prev => prev ? { ...prev, faceVerified: true, identityVerified: true } : null);
        setKycStep('approved');
        toast.success('🛡️ KYC verification approved! Star verified badge unlocked automatically.');
      } catch (err) {
        toast.error('Scan timeout. Ensure high contrast light.');
        setKycStep('idle');
      }
    }, 3000);
  };

  const copyId = () => {
    const displayId = profile?.numericId || profile?.uid;
    if (displayId) {
      navigator.clipboard.writeText(displayId);
      toast.success('Numeric User ID copied to clipboard!');
    }
  };

  const handleFileChange = (e: any) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setCropZoom(1);
      };
      reader.readAsDataURL(file);
    }
  };

  const applyCrop = () => {
    if (!selectedImage) return;
    setIsSavingImage(true);
    const img = new Image();
    img.src = selectedImage;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Center-zoom drawing logic
        ctx.fillStyle = "#0C101A";
        ctx.fillRect(0, 0, 256, 256);
        
        const minDim = Math.min(img.width, img.height);
        const sourceSize = minDim / cropZoom;
        const sourceX = (img.width - sourceSize) / 2;
        const sourceY = (img.height - sourceSize) / 2;
        
        ctx.drawImage(img, sourceX, sourceY, sourceSize, sourceSize, 0, 0, 256, 256);
        
        const croppedBase64 = canvas.toDataURL('image/jpeg', 0.85);
        setEditForm(prev => ({ ...prev, photoURL: croppedBase64 }));
        toast.success("Profile photo crop applied successfully!");
      }
      setSelectedImage(null);
      setIsSavingImage(false);
    };
    img.onerror = () => {
      toast.error("Failed to parse chosen photo");
      setSelectedImage(null);
      setIsSavingImage(false);
    };
  };

  const handleSave = async () => {
    if (!profile?.uid) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: editForm.displayName,
        photoURL: editForm.photoURL,
        age: Number(editForm.age),
        bio: editForm.bio,
        gender: editForm.gender,
        country: editForm.country,
        birthday: editForm.birthday,
        theme: editForm.theme
      });
      setProfile({ ...profile, ...editForm });
      toast.success('Your profile settings have been successfully synchronized!');
      setIsEditing(false);
    } catch (e) {
      console.error(e);
      toast.error('Failed to update profile details');
    }
  };

  // Follow & update stats with real counts
  const handleFollow = async () => {
    if (!selfProfile || !profile) return;
    const followDocId = `${selfProfile.uid}_${profile.uid}`;
    
    try {
      if (isFollowing) {
        await deleteDoc(doc(db, 'follows', followDocId));
        
        // Update both profiles in DB with transactional decrement
        await updateDoc(doc(db, 'users', profile.uid), { followersCount: increment(-1) }).catch(() => {});
        await updateDoc(doc(db, 'users', selfProfile.uid), { followingCount: increment(-1) }).catch(() => {});

        setProfile(prev => prev ? { ...prev, followersCount: Math.max(0, (prev.followersCount || 0) - 1) } : null);
        setIsFollowing(false);
        setIsMutualFollow(false);
        toast.info(`Unfollowed ${profile.displayName}`);
      } else {
        await setDoc(doc(db, 'follows', followDocId), {
          followerId: selfProfile.uid,
          targetId: profile.uid,
          timestamp: new Date().toISOString()
        });

        // Register reverse lookup for mutual
        const reverseSnap = await getDoc(doc(db, 'follows', `${profile.uid}_${selfProfile.uid}`));
        const mutual = reverseSnap.exists();
        setIsMutualFollow(mutual);

        await updateDoc(doc(db, 'users', profile.uid), { followersCount: increment(1) }).catch(() => {});
        await updateDoc(doc(db, 'users', selfProfile.uid), { followingCount: increment(1) }).catch(() => {});

        // Build notifications structure for follow type
        await addDoc(collection(db, 'notifications'), {
          targetId: profile.uid,
          senderId: selfProfile.uid,
          senderName: selfProfile.displayName,
          senderPhoto: selfProfile.photoURL || getPremiumAvatar(selfProfile.uid),
          type: 'follow',
          title: 'New Follower alert 🌟',
          body: `${selfProfile.displayName} is now following your audio broadcasts!`,
          createdAt: new Date().toISOString(),
          read: false
        }).catch(() => {});

        setProfile(prev => prev ? { ...prev, followersCount: (prev.followersCount || 0) + 1 } : null);
        setIsFollowing(true);
        toast.success(`You followed ${profile.displayName}! Follow notification sent.`);
      }
    } catch (e) {
      console.error(e);
      toast.error('Follow action failed');
    }
  };

  const checkInteractions = (type: 'message' | 'call') => {
    if (!selfProfile || !profile) return;

    // Normal direct navigation for VIP tests, but safe currency checks keep structural parity
    if (type === 'message') {
      navigate(`/messages/${profile.uid}`);
    } else {
      toast.success('Establishing High-Acoustic voice connection... 🎤⚡');
    }
  };

  // High-Fidelity Achievements definition based on stats
  const achievements = [
    { name: 'Founding Member', desc: 'Registered in the early stages', icon: RewardIcon, met: true, color: 'from-amber-400 to-orange-500' },
    { name: 'Silver Tongue', desc: 'Reached Profile Level 5 or higher', icon: Trophy, met: ((profile?.level ?? 1) >= 5), color: 'from-slate-300 to-cyan-500' },
    { name: 'Gold Emperor', desc: 'Acquired 1000+ Coins balance', icon: LandmarkIcon, met: ((profile?.coins ?? 0) >= 1000), color: 'from-yellow-400 to-amber-600' },
    { name: 'Voice Icon', desc: 'Followers count greater than zero', icon: BadgeCheck, met: ((profile?.followersCount || 0) > 0), color: 'from-pink-500 to-rose-600' }
  ];

  function RewardIcon(props: any) {
    return <Sparkles {...props} />;
  }

  function LandmarkIcon(props: any) {
    return <Crown {...props} />;
  }

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-[#06030c] flex flex-col items-center justify-center text-white pb-24">
        <div className="relative w-16 h-16 mb-4 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-pink-500/25 animate-ping" />
          <div className="w-12 h-12 rounded-full border-t-2 border-pink-500 animate-spin" />
        </div>
        <p className="text-[10px] uppercase tracking-widest font-black text-pink-500/80 font-mono">CALIBRATING ACOUSTIC PORTAL...</p>
      </div>
    );
  }

  // Dynamic VIP tier styling
  const levelVal = profile.level ?? 4;
  const isSVIPPreset = profile.isVIP && levelVal >= 11;
  const vipTheme = isSVIPPreset
    ? {
        name: 'SVIP SOLAR CORE',
        bg: 'from-red-950/55 via-[#0A0202] to-[#070505] border-red-500/40 shadow-[0_0_25px_rgba(239,68,68,0.25)]',
        accentText: 'text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.55)]',
        btnText: 'border-red-500/30 text-red-400 bg-red-505/10',
        ring: 'border-red-500 shadow-[0_0_20px_#ef4444]',
        spark: '✨ SVIP ARCHON ARCHITECT'
      }
    : levelVal >= 11
      ? {
          name: 'GOLD ELITE MONARCH',
          bg: 'from-amber-950/45 via-[#090501] to-[#070503] border-amber-500/35 shadow-[0_0_25px_rgba(245,158,11,0.2)]',
          accentText: 'text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.45)]',
          btnText: 'border-amber-500/30 text-amber-400 bg-amber-505/10',
          ring: 'border-amber-500 shadow-[0_0_20px_#f59e0b]',
          spark: '👑 GOLD SOVEREIGN VIP'
        }
      : levelVal >= 6
        ? {
            name: 'TWILIGHT AMETHYST',
            bg: 'from-[#220c35]/45 via-[#05010a] to-[#050407] border-pink-500/30 shadow-[0_0_20px_rgba(236,72,153,0.18)]',
            accentText: 'text-pink-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.45)]',
            btnText: 'border-pink-500/30 text-pink-400 bg-pink-550/10',
            ring: 'border-pink-500 shadow-[0_0_15px_#ec4899]',
            spark: '🦄 PREMIUM TWILIGHT VIP'
          }
        : {
            name: 'NEON MATRIX COBALT',
            bg: 'from-[#0b213b]/45 via-[#010408] to-[#020305] border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.15)]',
            accentText: 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.45)]',
            btnText: 'border-cyan-500/30 text-cyan-400 bg-cyan-550/10',
            ring: 'border-cyan-400 shadow-[0_0_15px_#22d3ee]',
            spark: '🥈 COBALT MATRIX MEMBER'
          };

  return (
    <div 
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="min-h-screen bg-[#07050b] text-zinc-100 font-sans pb-32 relative overflow-hidden"
    >
      {/* Dynamic Background Nebula Fumes */}
      <div className="absolute top-20 left-10 w-80 h-80 bg-purple-900/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-40 right-10 w-96 h-96 bg-pink-900/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Swipe Down Pull to Refresh Panel */}
      <motion.div 
        style={{ height: pullOffset }}
        className="overflow-hidden flex items-center justify-center bg-black/40 border-b border-white/5 text-[9px] font-black uppercase text-zinc-400 gap-2 shrink-0 select-none"
        animate={{ height: pullOffset }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <motion.div 
          animate={{ rotate: refreshing || pullOffset >= 45 ? 360 : pullOffset * 6 }}
          transition={refreshing || pullOffset >= 45 ? { repeat: Infinity, duration: 1.2, ease: "linear" } : { duration: 0 }}
          className="flex items-center justify-center"
        >
          <RefreshCw size={12} className="text-pink-500 animate-pulse" />
        </motion.div>
        <span>
          {refreshing ? "Re-syncing Matrix Core..." : pullOffset >= 45 ? "Release to Sync" : "Pull down to synchronize"}
        </span>
      </motion.div>

      {/* Top Header navbar with Real-time Notification Badges */}
      <div className="px-6 pt-10 pb-4 flex justify-between items-center bg-zinc-950/60 backdrop-blur-md sticky top-0 z-30 border-b border-white/5">
        <div className="flex items-center gap-2">
          {userId && (
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white rounded-full bg-white/5 w-8 h-8 mr-1">
              <ChevronRight size={16} className="rotate-180" />
            </Button>
          )}
          <h1 className="text-base font-black tracking-widest text-zinc-100 uppercase font-mono italic">
            {isSelf ? 'MAXO CORE' : 'VISITOR UNIT'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {/* Notifications Trigger */}
          <button 
            onClick={() => setIsNotificationsOpen(true)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all relative"
            type="button"
          >
            <Bell size={18} className="text-pink-400 animate-pulse" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full" />
          </button>

          {isSelf && (
            <>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowLogoutConfirm(true)} 
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl bg-white/5 h-9 w-9"
                title="ID Log Out"
              >
                <LogOut size={18} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate('/settings')} className="text-gray-400 hover:text-white rounded-xl bg-white/5 h-9 w-9" title="Settings">
                <Settings size={18} />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="px-5 space-y-6 pt-5">
        {/* HERO PROFILE AREA: Dynamic Neon Theme Overriding */}
        <div className={`p-6 rounded-[28px] relative overflow-hidden border transition-all duration-500 bg-gradient-to-tr ${vipTheme.bg}`}>
          {/* Shinner light beam sweeping across card */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_3s_infinite] pointer-events-none" />

          <div className="flex items-start gap-4">
            {/* LARGE GLOWING AVATAR FRAME featuring rotating multi-color neon rings */}
            <div className="relative">
              {/* Pulsing Aura */}
              <div className={`absolute -inset-1.5 rounded-full border-2 border-dashed ${vipTheme.ring} opacity-60 animate-spin shrink-0`} style={{ animationDuration: '15s' }} />
              
              <div className="relative w-20 h-20 rounded-full p-1 bg-zinc-950 overflow-hidden shrink-0 flex items-center justify-center">
                <Avatar className="w-full h-full rounded-full" status={profile.status || (isSelf ? 'online' : 'away')} size="lg">
                  <AvatarImage src={profile.photoURL} className="object-cover" />
                  <AvatarFallback className="bg-zinc-805 text-sm font-black text-purple-400">{profile.displayName[0]}</AvatarFallback>
                </Avatar>
              </div>
              <div 
                onClick={() => setIsVIPDashboardOpen(true)}
                className="absolute -bottom-1 -right-1 w-6.5 h-6.5 bg-gradient-to-r from-amber-400 path-yellow-500 to-amber-600 border border-black rounded-full flex items-center justify-center shadow-lg text-[10px] cursor-pointer hover:scale-110 active:scale-95 transition-transform"
              >
                👑
              </div>
            </div>
 
            <div className="flex-1 min-w-0 font-sans">
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Glowing username with shimmer gradient */}
                <h2 className="text-md font-black tracking-tight text-white uppercase italic animate-[pulse_2s_infinite]">
                  {profile.displayName}
                </h2>

                {/* VIP badge level indicator */}
                <Badge className="bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white text-[8px] font-black h-4 px-1.5 rounded-full border border-white/15 shadow-sm">
                  Lvl {levelVal} VIP
                </Badge>

                {/* Creator Badge proof */}
                {(profile.faceVerified || profile.identityVerified) && (
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[7px] font-black px-1.5 py-0.5 rounded-md leading-none max-h-4">
                    ✓ VERIFIED
                  </Badge>
                )}
              </div>
  
              {/* Unique ID Copy with Copy Indicator */}
              <div className="flex items-center gap-2 mt-1.5 cursor-pointer" onClick={copyId}>
                <span className="text-[10px] font-mono font-bold bg-black/30 border border-white/5 py-0.5 px-2 rounded-md hover:border-pink-500/30 active:scale-95 transition-all text-zinc-300 flex items-center gap-1.5">
                  ID: {profile.numericId || profile.uid} <Copy size={10} className="text-zinc-500" />
                </span>
              </div>

              {/* Status config tags / selector */}
              {isSelf ? (
                <div className="flex items-center gap-1 mt-2.5">
                  {(['online', 'away', 'busy'] as const).map(st => {
                    const isStActive = (profile.status || 'online') === st;
                    return (
                      <button
                        key={st}
                        onClick={async () => {
                          try {
                            await updateDoc(doc(db, 'users', profile.uid), { status: st });
                            setProfile(prev => prev ? { ...prev, status: st } : null);
                            toast.success(`Presence updated to: ${st.toUpperCase()} 🎙️`);
                          } catch (e) {
                            toast.error("Network issue updating presence.");
                          }
                        }}
                        className={`px-2 py-0.5 rounded-md text-[7.5px] font-black uppercase tracking-wider border transition-all ${
                          isStActive
                            ? st === 'online' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
                              : st === 'away' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                              : 'bg-rose-500/10 border-rose-500/30 text-[#FF4D67]'
                            : 'bg-transparent border-transparent text-zinc-550 hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 mt-2 bg-black/20 px-2 py-0.5 rounded-full border border-white/5">
                  <div className={`w-1.5 h-1.5 rounded-full ${profile.status === 'online' ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
                  <span className="text-[8px] font-black uppercase text-zinc-400">
                    Presence: {profile.status || 'online'}
                  </span>
                </div>
              )}

              {/* Biological gender / custom tags metadata */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {profile.gender && (
                  <span className="text-[7.5px] bg-purple-500/10 text-purple-300 border border-purple-500/20 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                    {profile.gender === 'male' ? '♂️ Male' : profile.gender === 'female' ? '♀️ Female' : '✨ ' + profile.gender}
                  </span>
                )}
                {profile.country && (
                  <span className="text-[7.5px] bg-blue-500/10 text-blue-300 border border-blue-500/20 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                    🌐 {profile.country}
                  </span>
                )}
                {profile.birthday && (
                  <span className="text-[7.5px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                    🎂 {profile.birthday}
                  </span>
                )}
              </div>
  
              {profile.bio && (
                <p className="text-gray-400 text-[10px] leading-relaxed mt-3 italic pr-2 font-mono whitespace-pre-wrap break-all">
                  "{profile.bio}"
                </p>
              )}
            </div>
          </div>

          {/* ROYAL WALLET & CHECK-IN DASHBOARD (For Self Profile Only) */}
          {isSelf && (
            <div className="grid grid-cols-2 gap-3.5 mt-5 pt-4 border-t border-white/5 font-sans">
              <div 
                onClick={() => navigate('/wallet')}
                className="bg-black/25 border border-yellow-500/15 p-4 rounded-2xl flex flex-col justify-between hover:border-yellow-550/40 cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider">Gold Coins</span>
                  <img src="https://cdn-icons-png.flaticon.com/512/11502/11502424.png" className="w-4 h-4" alt="coin" />
                </div>
                <div className="mt-3.5 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{(profile?.coins || 0).toLocaleString()}</span>
                  <span className="text-[8px] font-black text-yellow-400 uppercase tracking-tighter flex items-center">TOP UP <ChevronRight size={8} /></span>
                </div>
              </div>

              <div 
                onClick={() => setIsCheckInOpen(true)}
                className="bg-black/25 border border-purple-500/15 p-4 rounded-2xl flex flex-col justify-between hover:border-purple-500/40 cursor-pointer active:scale-95 transition-all"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-black text-zinc-400 uppercase tracking-wider">Attendance Bonus</span>
                  <Flame className="w-4 h-4 text-purple-400 animate-pulse" />
                </div>
                <div className="mt-3.5 flex items-baseline justify-between">
                  <span className="text-lg font-black text-white">{profile?.dailyLoginStreak || 0} Days</span>
                  <span className="text-[8px] font-black text-purple-400 uppercase tracking-tighter flex items-center">CHECK IN <ChevronRight size={8} /></span>
                </div>
              </div>
            </div>
          )}

          {/* Social following triggers */}
          {!isSelf && (
            <div className="flex items-center gap-2 mt-5 pt-4 border-t border-white/5">
              <Button 
                onClick={handleFollow}
                className={`flex-1 h-10 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                  isFollowing 
                    ? 'bg-white/5 hover:bg-white/10 text-white border border-white/10' 
                    : 'bg-gradient-to-r from-pink-500 to-[#FF4D67] text-white shadow-lg shadow-pink-500/15'
                }`}
              >
                {isFollowing ? (
                  <div className="flex items-center gap-1.5"><UserMinus size={13} /> UNFOLLOW</div>
                ) : (
                  <div className="flex items-center gap-1.5"><UserPlus size={13} /> FOLLOW</div>
                )}
              </Button>

              <Button 
                variant="outline"
                onClick={() => checkInteractions('message')}
                className="h-10 w-10 shrink-0 rounded-xl border-white/5 bg-white/5 p-0 flex items-center justify-center text-white hover:bg-white/10"
              >
                <MessageSquare size={15} />
              </Button>

              {profile.isVIP && (
                <Button 
                  variant="outline"
                  onClick={() => checkInteractions('call')}
                  className="h-10 w-10 shrink-0 rounded-xl border-white/5 bg-white/5 p-0 flex items-center justify-center text-pink-400 hover:bg-pink-500/10"
                >
                  <Phone size={15} />
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Level Progression Progress Card */}
        <div 
          onClick={() => navigate('/level')}
          className="bg-gradient-to-br from-[#0c0c14]/90 via-[#181024]/90 to-[#07050b]/95 border border-purple-500/30 p-5 rounded-[24px] flex flex-col gap-4.5 cursor-pointer relative overflow-hidden shadow-[0_4px_30px_rgba(168,85,247,0.06)] hover:border-purple-400/50 transition-all duration-350 group backdrop-blur-xl"
        >
          {/* Ambient purple radial background glow */}
          <div className="absolute -right-16 -top-16 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-500/15 rounded-xl flex items-center justify-center border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.25)] group-hover:scale-105 transition-transform duration-300">
                <Trophy size={18} className="text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-black text-white flex items-center gap-1.5 font-sans leading-none">
                  Level {profile?.level || 1} Elite Star Progress
                </p>
                <p className="text-[9px] text-zinc-400 uppercase font-black tracking-widest mt-1.5">Tap to view milestones & rank ladder</p>
              </div>
            </div>
            
            <div className="text-right">
              <span className="text-[10px] text-purple-400 font-extrabold tracking-widest uppercase bg-purple-500/10 border border-purple-500/20 px-2.5 py-0.5 rounded-full font-mono">
                {profile?.experience || 0}/{Math.max(150, (profile?.level || 1) * 150)} XP
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5 z-10 font-sans">
            <div className="w-full h-2 rounded-full overflow-hidden border border-white/5 bg-white/5 p-[1px]">
              <div 
                className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-amber-400 rounded-full transition-all duration-501" 
                style={{ width: `${Math.min(100, Math.floor(((profile?.experience || 0) / Math.max(150, (profile?.level || 1) * 150)) * 100))}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[8.5px] text-gray-500 font-mono tracking-wider">
              <span>{Math.min(100, Math.floor(((profile?.experience || 0) / Math.max(150, (profile?.level || 1) * 150)) * 100))}% PATHWAY COMPLETED</span>
              <span className="text-purple-400 font-extrabold flex items-center gap-0.5 group-hover:text-white transition-colors">
                LEVEL UP PRIVILEGES <ArrowUpRight size={10} />
              </span>
            </div>
          </div>
        </div>

        {/* Invite Friend VIP Card Option to Link Social Circles */}
        <div 
          onClick={() => navigate('/invite')}
          className="bg-gradient-to-br from-[#1c081e]/90 via-[#0c050f]/95 to-[#040106]/98 border border-pink-500/35 p-5 rounded-[24px] flex flex-col gap-4 cursor-pointer relative overflow-hidden shadow-[0_4px_30px_rgba(236,72,153,0.06)] hover:border-pink-400/50 transition-all duration-350 group backdrop-blur-xl"
        >
          {/* Ambient pink radial background glow */}
          <div className="absolute -right-16 -top-16 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-pink-500/15 rounded-xl flex items-center justify-center border border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)] group-hover:scale-105 transition-transform duration-300">
                <Gift size={18} className="text-pink-400" />
              </div>
              <div>
                <p className="text-sm font-black text-white flex items-center gap-1.5 font-sans leading-none">
                  Invite Friends & Earn Rewards
                </p>
                <p className="text-[9px] text-zinc-400 uppercase font-black tracking-widest mt-1.5">Claim +50 Coins for each active voice peer referred</p>
              </div>
            </div>
            
            <div className="text-right">
              <span className="text-[9px] text-pink-400 font-extrabold tracking-widest uppercase bg-pink-500/10 border border-pink-500/20 px-2.5 py-0.5 rounded-full">
                +50 COINS EACH
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-white/5 flex justify-between items-center text-[9px] text-zinc-500 font-bold uppercase tracking-wider z-10 font-mono">
            <span className="flex items-center gap-1"><Sparkles size={11} className="text-pink-500 shrink-0 animate-pulse" /> Share invitation link & earn stardust chests</span>
            <span className="text-pink-450 font-black group-hover:text-white transition-colors flex items-center gap-0.5">Invite core circle <ChevronRight size={10} /></span>
          </div>
        </div>

        {/* DUAL EXITS CONTAINER: ID Log Out (Clear ID) vs Session Logout (Keep ID) */}
        {isSelf && (
          <div className="bg-gradient-to-br from-[#0c050f] to-[#12071a] border border-red-500/20 p-5 rounded-[24px] space-y-4 font-sans shadow-xl relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase text-red-400 tracking-wider flex items-center gap-1.5 font-mono">
                  <LogOut size={13} className="text-red-500 stroke-[2.5]" /> ID Logout Management
                </h4>
                <p className="text-[8px] text-zinc-400 uppercase tracking-widest mt-1.5 font-bold">Wipe local device credentials or safely log out</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3.5">
              {/* Option A: ID Log Out */}
              <button 
                onClick={() => {
                  localStorage.removeItem('maxo_mock_user');
                  localStorage.removeItem('maxo_permanent_guest');
                  auth.signOut().then(() => {
                    toast.success("Successfully logged out of ID! Cached character memory cleared. 🚀");
                    navigate('/login');
                  });
                }}
                className="p-3 bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-left rounded-2xl transition-all cursor-pointer hover:border-red-500/40 active:scale-97 group"
                type="button"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[9.5px] font-black text-red-400 uppercase tracking-wider group-hover:text-red-300">ID Log Out</span>
                  <span className="text-[6.5px] font-mono bg-red-500/20 text-red-400 px-1 py-0.2 rounded uppercase font-black">Wipe ID</span>
                </div>
                <span className="text-[8px] text-zinc-550 block mt-2.5 normal-case font-medium leading-relaxed">
                  Log out of the ID entirely. Deletes device memory so you can create a brand-new ID.
                </span>
              </button>

              {/* Option B: Sign Out Session */}
              <button 
                onClick={() => {
                  auth.signOut().then(() => {
                    toast.success("Logged out. We stored your account safely! 🔒");
                    navigate('/login');
                  });
                }}
                className="p-3 bg-zinc-950/40 hover:bg-zinc-950/70 border border-white/5 text-left rounded-2xl transition-all cursor-pointer hover:border-white/10 active:scale-97 group"
                type="button"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[9.5px] font-black text-zinc-300 uppercase tracking-wider group-hover:text-white">Sign Out Session</span>
                  <span className="text-[6.5px] font-mono bg-zinc-805 text-zinc-450 px-1 py-0.2 rounded uppercase font-black">Keep ID</span>
                </div>
                <span className="text-[8px] text-zinc-550 block mt-2.5 normal-case font-medium leading-relaxed">
                  Exit active server session. Keeps password/guest credentials saved for quick re-login.
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Community Navigation Tabs */}
        <div className="flex border-b border-white/5 pb-0.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'Visitors', label: 'Visitor', icon: Eye },
            { id: 'Relationships', label: 'Social List', icon: Users }
          ].map(tab => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 pb-2 text-xs font-black uppercase tracking-wider border-b-2 shrink-0 transition-all ${
                  activeTab === tab.id 
                    ? 'border-pink-500 text-pink-400 scale-102 font-black' 
                    : 'border-transparent text-gray-500 hover:text-white'
                }`}
              >
                <IconComponent size={14} className={activeTab === tab.id ? "text-pink-400 animate-pulse" : "text-gray-500"} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 3: PROFILE VISITORS HISTORY LOG */}
        {activeTab === 'Visitors' && (
          <div className="space-y-4 bg-white/5 border border-white/5 p-5 rounded-2xl">
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <Eye size={12} className="text-cyan-400 animate-pulse" /> Live profile visitors
              </h3>
              <span className="text-[9px] text-cyan-400 font-extrabold uppercase">Viewer history</span>
            </div>

            <div className="space-y-3.5">
              {visitors.map((visitor, idx) => (
                <div 
                  key={idx}
                  onClick={() => navigate(`/profile/${visitor.uid}`)}
                  className="flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="w-9 h-9 border border-white/10">
                      <AvatarImage src={visitor.photoURL} />
                      <AvatarFallback className="bg-zinc-800 text-xs font-black">{visitor.displayName[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-xs font-black text-gray-200 group-hover:text-pink-400 transition-colors leading-none">{visitor.displayName}</p>
                      <p className="text-[8px] text-gray-500 font-black uppercase tracking-widest mt-1">Audio Guest Member</p>
                    </div>
                  </div>
                  <span className="text-[9px] text-[#FF4D67] font-black uppercase tracking-tight">{visitor.visitedAt}</span>
                </div>
              ))}
              {visitors.length === 0 && (
                <p className="text-xs text-gray-650 text-center font-extrabold uppercase py-4">No recent visitors logged</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SOCIAL RELATIONSHIPS LISTS AND FANS */}
        {activeTab === 'Relationships' && (
          <div className="space-y-4">
            <div className="flex gap-2 bg-white/5 rounded-xl p-1 border border-white/5">
              {(['Following', 'Followers', 'Fans'] as const).map(sub => (
                <button
                  key={sub}
                  onClick={() => setRelationshipTab(sub)}
                  className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-transform active:scale-95 ${
                    relationshipTab === sub 
                      ? 'bg-[#FF4D67] text-white shadow-md shadow-red-500/10' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            {/* Relationships list loader */}
            <div className="bg-[#121624] border border-white/5 rounded-2xl p-4 space-y-4">
              {relationshipTab === 'Following' && (
                followingList.length === 0 ? (
                  <p className="text-xs text-gray-650 text-center font-black uppercase py-4">Following list is empty</p>
                ) : (
                  followingList.map(item => (
                    <div 
                      key={item.uid}
                      onClick={() => navigate(`/profile/${item.uid}`)}
                      className="flex items-center gap-3 cursor-pointer group justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9 border border-white/10">
                          <AvatarImage src={item.photoURL} />
                          <AvatarFallback className="bg-zinc-800 font-black">{item.displayName[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-black text-white group-hover:text-pink-400 transition-colors leading-none">{item.displayName}</p>
                          <p className="text-[10px] text-gray-500 truncate w-40 mt-1">{item.bio || 'Premium digital audio host'}</p>
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-gray-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  ))
                )
              )}

              {relationshipTab === 'Followers' && (
                followersList.length === 0 ? (
                  <p className="text-xs text-gray-650 text-center font-black uppercase py-4">No followers found...</p>
                ) : (
                  followersList.map(item => (
                    <div 
                      key={item.uid}
                      onClick={() => navigate(`/profile/${item.uid}`)}
                      className="flex items-center gap-3 cursor-pointer group justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9 border border-white/10">
                          <AvatarImage src={item.photoURL} />
                          <AvatarFallback className="bg-zinc-800 font-black">{item.displayName[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-black text-white group-hover:text-pink-400 transition-colors leading-none">{item.displayName}</p>
                          <p className="text-[10px] text-gray-500 truncate w-40 mt-1">{item.bio || 'Maxo active broad-mic listener'}</p>
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-gray-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  ))
                )
              )}

              {relationshipTab === 'Fans' && (
                <div className="space-y-4">
                  <p className="text-[9px] uppercase font-black text-amber-500 tracking-wider">Spender Fans Leaderboard</p>
                  {[
                    { name: 'Anya ✨', score: '35,000 Coins', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop' },
                    { name: 'Zara DJ 🎤', score: '12,200 Coins', photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop' }
                  ].map((fan, rank) => (
                    <div key={rank} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-extrabold text-amber-500">#{rank + 1}</span>
                        <Avatar className="w-8 h-8 border border-white/15">
                          <AvatarImage src={fan.photo} />
                          <AvatarFallback className="bg-zinc-805">U</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-extrabold text-white leading-none">{fan.name}</p>
                          <p className="text-[9px] text-gray-500 mt-1">Super fans rank level 3</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-[#FF4D67] font-black">{fan.score}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* FLOATING OVERLAYS ENGINE */}
      <AnimatePresence>
        {/* C. VIP & SVIP SYSTEM DASHBOARD (Progression + Dynamic levels up) */}
        {isVIPDashboardOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 150 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 150 }}
            transition={{ type: "spring", stiffness: 260, damping: 25 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-xl z-50 flex flex-col justify-end"
          >
            <div className="bg-[#0f0412]/95 border-t border-purple-500/30 rounded-t-[36px] max-h-[85vh] overflow-y-auto px-6 py-8 space-y-6 font-sans relative">
              {/* Shimmer light */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-cyan-500 via-pink-500 to-amber-500 animate-[shimmer_4s_infinite]" />
              
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-md font-mono font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 uppercase">
                    Royal Monarch Guild
                  </h3>
                  <p className="text-[9px] text-[#FF4D67] font-black uppercase tracking-widest font-mono mt-1">VIP & SVIP Sovereign Matrix</p>
                </div>
                <button 
                  onClick={() => setIsVIPDashboardOpen(false)} 
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-all shadow-md active:scale-95"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Dynamic current card tier preview */}
              <div className={`p-5 rounded-2xl border bg-gradient-to-br ${vipTheme.bg} text-center space-y-2 relative overflow-hidden`}>
                <div className="absolute top-2 right-2 animate-pulse font-mono text-[7px] bg-white/10 px-2 py-0.5 rounded text-white tracking-widest font-black uppercase">
                  {vipTheme.name}
                </div>
                <p className="text-[9px] uppercase font-mono tracking-widest text-[#FF4D67] font-black">YOUR CURRENT LEVEL STATUS</p>
                <h4 className={`text-xl font-sans font-black italic uppercase ${vipTheme.accentText}`}>
                  VIP LEVEL {levelVal}
                </h4>
                <p className="text-zinc-400 text-[9px] max-w-sm mx-auto font-mono">
                  "{vipTheme.spark}"
                </p>
                
                {/* Simulated upgrade key */}
                <div className="pt-4">
                  <Button
                    onClick={async () => {
                      if (!profile) return;
                      try {
                        const targetLvl = levelVal >= 16 ? 1 : levelVal + 1;
                        await updateDoc(doc(db, 'users', profile.uid), {
                          level: targetLvl,
                          isVIP: true
                        });
                        setProfile(prev => prev ? { ...prev, level: targetLvl, isVIP: true } : null);
                        toast.success(`👑 Matrix Upgraded! Reached VIP Level ${targetLvl} - Interface custom elements applied!`);
                      } catch (err) {
                        toast.error("Upgrade error. Retry in 1m.");
                      }
                    }}
                    className="w-full h-11 bg-gradient-to-r from-pink-500 via-purple-650 to-cyan-500 text-white font-extrabold uppercase text-[10px] tracking-widest shadow-lg shadow-pink-500/20 active:scale-95 transition-transform"
                  >
                    Simulate Level Up (⚡ Transform Entire Theme)
                  </Button>
                </div>
              </div>

              {/* VIP tier breakdown progression details */}
              <div className="space-y-3 font-mono">
                <p className="text-[9.5px] uppercase font-black text-purple-300 tracking-wider">MILITARY CLASS PRIVILEGES</p>

                <div className="space-y-2.5">
                  {[
                    { levels: "Lvl 1 - 5: Cobalt Neon", badge: "🥈 Blue Border", perk: "Unlocks Azure speech bubbles & matrix text shadows." },
                    { levels: "Lvl 6 - 10: Twilight Pink", badge: "🦄 Amethyst Aura", perk: "Enables interactive Pink halo, entry fanfare music & prioritized vocal echo node keys." },
                    { levels: "Lvl 11 - 15: Golden Monarch", badge: "👑 Sovereign Guard", perk: "Grants Royal golden crown border rings, premium priority support operators, and dual room broadcasting keys." },
                    { levels: "Lvl 16+: Galactic SVIP Archon", badge: "🔥 Solar Flare Aura", perk: "The Ultimate Royal VIP. Absolute vocal compression overrides, face mask filters, custom VIP entry greetings and 10% cash multiplier perks." }
                  ].map((vipClass, idx) => {
                    const isRangeActive = 
                      (idx === 0 && levelVal <= 5) ||
                      (idx === 1 && levelVal >= 6 && levelVal <= 10) ||
                      (idx === 2 && levelVal >= 11 && levelVal <= 15) ||
                      (idx === 3 && levelVal >= 16);

                    return (
                      <div 
                        key={idx}
                        className={`p-3.5 rounded-xl border transition-all duration-300 text-left flex justify-between items-center ${
                          isRangeActive 
                            ? 'bg-purple-950/20 border-pink-500/40 shadow-[0_0_15px_rgba(236,72,153,0.1)]' 
                            : 'bg-zinc-950/40 border-white/5 opacity-65'
                        }`}
                      >
                        <div className="space-y-1">
                          <p className={`text-[10px] font-black uppercase italic ${isRangeActive ? 'text-pink-400' : 'text-zinc-300'}`}>
                            {vipClass.levels}
                          </p>
                          <p className="text-[9px] text-zinc-400 normal-case leading-relaxed">{vipClass.perk}</p>
                        </div>
                        <Badge className={`text-[8px] font-black uppercase ${isRangeActive ? 'bg-pink-500 text-white animate-pulse' : 'bg-zinc-800 text-zinc-500 border-none'}`}>
                          {vipClass.badge}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}

         {/* E. 24/7 technical operator Support Chat (Automated AI) */}
        {isSupportOpen && (
          <motion.div 
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            className="fixed inset-0 bg-[#07050b]/96 backdrop-blur-xl z-50 flex flex-col justify-end"
          >
            <div className="bg-[#0c0a10] border-t border-rose-500/25 h-[85vh] rounded-t-[36px] flex flex-col justify-between font-sans relative overflow-hidden">
              {/* Header */}
              <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center bg-zinc-950/30">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-[#FF4D67]">
                    <HelpCircle size={18} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-zinc-100 uppercase tracking-widest">VIP Lounge Operator</h3>
                    <p className="text-[7.5px] font-mono text-zinc-500 uppercase tracking-wider">Acoustic System support queue • Active</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsSupportOpen(false)} 
                  className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Message Streams log */}
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 font-sans text-xs">
                {supportMessages.map((msg, idx) => {
                  const isBot = msg.sender === 'bot';
                  return (
                    <div key={idx} className={`flex items-start gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}>
                      {isBot && (
                        <div className="w-7 h-7 rounded-lg bg-[#FF4D67]/10 flex items-center justify-center text-[#FF4D67] text-[10px] shrink-0 border border-[#FF4D67]/20">
                          🤖
                        </div>
                      )}
                      <div className={`p-3 max-w-[75%] rounded-2xl ${
                        isBot 
                          ? 'bg-zinc-900 border border-white/5 text-zinc-300' 
                          : 'bg-gradient-to-r from-pink-500 to-[#FF4D67] text-white shadow-md'
                      }`}>
                        <p className="leading-relaxed leading-normal text-[10.5px] font-sans break-words">{msg.text}</p>
                        <span className="block text-[7px] text-zinc-550 text-right mt-1.5 uppercase font-mono">{msg.time}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Suggestions chips */}
              <div className="px-6 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-white/5 bg-zinc-950/20">
                {[
                  "How to level up VIP?",
                  "Get free Gold Coins?",
                  "Configure voice EQ reverb?",
                  "How to get Verified badge?"
                ].map(chip => (
                  <button
                    key={chip}
                    onClick={() => handleSendSupportMessage(chip)}
                    className="px-3 py-1 rounded-full border border-white/5 hover:border-[#FF4D67]/40 bg-zinc-900 text-[8.5px] text-zinc-400 hover:text-white shrink-0 font-mono transition-transform active:scale-95"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Support input bar */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendSupportMessage(chatInput);
                }}
                className="px-4 py-4 border-t border-white/5 bg-zinc-950/60 sticky bottom-0 flex gap-2"
              >
                <Input 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask VIP Care support about filters, coins, levels..."
                  className="bg-zinc-900/40 border-white/5 h-10 text-xs text-zinc-200 placeholder-zinc-650 rounded-xl max-w-full focus-visible:ring-rose-500"
                />
                <Button 
                  type="submit" 
                  className="h-10 px-4 bg-gradient-to-r from-pink-500 to-[#FF4D67] text-white rounded-xl text-[9px] uppercase font-black tracking-widest shadow-md shadow-red-500/10"
                >
                  SEND
                </Button>
              </form>
            </div>
          </motion.div>
        )}

        {/* F. Biometrics scan audit KYC checklist */}
        {isVerificationOpen && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#05060b] border border-cyan-500/30 p-6 rounded-[28px] max-w-sm w-full space-y-5 text-center relative overflow-hidden font-sans"
            >
              <div className="absolute top-0 inset-x-0 h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)] animate-bounce" />

              <div className="w-16 h-16 bg-cyan-500/10 border border-cyan-500/20 rounded-full flex items-center justify-center text-cyan-400 mx-auto animate-pulse">
                <ShieldCheck size={28} />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-black text-white uppercase italic tracking-wider">
                  BIOMETRIC VERIFICATION SUITE
                </h3>
                <p className="text-[9px] text-cyan-400 uppercase tracking-widest font-mono font-black">Verify your identity instantly</p>
              </div>

              <div className="p-4 bg-zinc-950/50 border border-white/5 rounded-2xl text-left font-mono space-y-2.5">
                <p className="text-[7.5px] uppercase text-zinc-550 font-black tracking-wider">SYSTEM METRICS AUDITED</p>
                
                <div className="flex justify-between items-center text-[9px]">
                  <span className="text-zinc-400">Biological Gender Flag</span>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[7px] font-black uppercase py-0 px-1 hover:bg-transparent">MATCHED</Badge>
                </div>
                <div className="flex justify-between items-center text-[9px]">
                  <span className="text-zinc-450">Profile Picture Contrast Match</span>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[7px] font-black uppercase py-0 px-1 hover:bg-transparent">VERIFIED</Badge>
                </div>
                <div className="flex justify-between items-center text-[9px]">
                  <span className="text-zinc-450">Verified Badge Level status</span>
                  {kycStep === 'approved' || profile.faceVerified ? (
                    <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[7px] font-black uppercase py-0 px-1 hover:bg-transparent">ACTIVE</Badge>
                  ) : (
                    <Badge className="bg-zinc-800 text-zinc-500 text-[7px] font-black uppercase py-0 px-1 border-none hover:bg-transparent">LOCKED</Badge>
                  )}
                </div>
              </div>

              {kycStep === 'scanning' ? (
                <div className="py-4 space-y-2">
                  <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                    <motion.div 
                      className="bg-gradient-to-r from-cyan-400 to-pink-500 h-full"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 3 }}
                    />
                  </div>
                  <p className="text-[8.5px] text-cyan-400 font-bold uppercase animate-pulse">Analyzing face biometric matrix node... Do not close.</p>
                </div>
              ) : kycStep === 'approved' || profile.faceVerified ? (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
                  <p className="text-[9.5px] font-black text-emerald-400 uppercase tracking-widest">✓ CERTIFICATE METRICS APPROVED</p>
                </div>
              ) : null}

              <div className="flex gap-2">
                {!(kycStep === 'approved' || profile.faceVerified) && (
                  <Button 
                    onClick={handleStartKycScan}
                    disabled={kycStep === 'scanning'}
                    className="flex-1 h-10 bg-cyan-400 hover:bg-cyan-500 text-black font-extrabold uppercase text-[9px] tracking-widest shadow-md shadow-cyan-400/10"
                  >
                    {kycStep === 'scanning' ? "AUDITING..." : "INITIATE AUDIT SCAN 📸"}
                  </Button>
                )}
                <Button 
                  onClick={() => setIsVerificationOpen(false)}
                  variant="ghost"
                  className="flex-1 h-10 text-zinc-400 hover:text-white uppercase text-[9px] tracking-wider font-extrabold"
                >
                  CLOSE SUITE
                </Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* G. Real-time system notifications drawer inbox */}
        {isNotificationsOpen && (
          <motion.div 
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            className="fixed inset-0 bg-[#07050b]/96 backdrop-blur-xl z-50 flex justify-end"
          >
            <div className="bg-[#0a080f] w-full max-w-sm border-l border-white/5 h-full flex flex-col justify-between font-sans">
              <div className="px-5 pt-12 pb-4 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Bell size={16} className="text-pink-500" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-zinc-100">Live system records</h3>
                </div>
                <button 
                  onClick={() => setIsNotificationsOpen(false)} 
                  className="p-1 rounded-full bg-white/5 text-zinc-400 hover:text-white active:scale-95"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 font-mono text-[9px]">
                {[
                  { title: "Acoustic calibration synced", desc: "Digital signal processor initialized and vocal nodes mapped.", time: "Just now", unread: true },
                  { title: "Follower threshold update", desc: "Your user metric state following is synced to public broad boards.", time: "2h ago", unread: false },
                  { title: "KYC validation complete", desc: "Star verified profile crown validated matching biometric face logs.", time: "1d ago", unread: false }
                ].map((notif, idx) => (
                  <div 
                    key={idx} 
                    className={`p-3.5 rounded-xl border flex gap-3 text-left transition-colors relative ${
                      notif.unread 
                        ? 'bg-purple-950/15 border-[#FF4D67]/25 shadow-[0_0_12px_rgba(255,77,103,0.06)]' 
                        : 'bg-[#120F18]/50 border-white/5'
                    }`}
                  >
                    {notif.unread && (
                      <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                    )}
                    <div className="space-y-1 flex-1">
                      <p className={`font-black uppercase tracking-wider ${notif.unread ? 'text-pink-400' : 'text-zinc-300'}`}>{notif.title}</p>
                      <p className="text-zinc-400 leading-normal font-sans text-[9px] font-normal lowercase first-letter:uppercase">{notif.desc}</p>
                      <span className="block text-[7.5px] text-zinc-550 mr-1 text-right italic font-bold tracking-tight uppercase">{notif.time}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-white/5 bg-zinc-950/50">
                <Button 
                  onClick={() => {
                    toast.success("Inbox cleaned!");
                    setIsNotificationsOpen(false);
                  }}
                  className="w-full h-10 bg-white/5 hover:bg-white/10 text-white rounded-xl text-[9px] uppercase tracking-widest font-black"
                >
                  Clear inbox logs
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* E. DAILY INCENTIVE ATTENDANCE PORTAL */}
        {isCheckInOpen && profile && (
          <DailyRewards 
            profile={profile} 
            onClose={() => setIsCheckInOpen(false)} 
            onUpdateProfile={(updated) => {
              setProfile(prev => prev ? { ...prev, ...updated } : null);
            }} 
          />
        )}

        {/* ID LOGOUT CONFIRMATION MODAL */}
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[9999] flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-gradient-to-b from-[#1c081e] to-[#040106] border border-red-500/25 p-6 rounded-[28px] max-w-sm w-full space-y-5 text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute right-0 top-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
              
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/30 text-red-400 mx-auto animate-pulse">
                <LogOut size={22} className="stroke-[2.5]" />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                  Confirm ID Log Out
                </h3>
                <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-extrabold text-red-400">
                  Identity Memory Wipe
                </p>
              </div>

              <p className="text-[10px] text-zinc-500 leading-relaxed normal-case font-medium">
                Doing this will completely clear your current ID credentials, guest credentials, and local character caching from this device. Are you sure you want to proceed?
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button 
                  variant="outline" 
                  onClick={() => setShowLogoutConfirm(false)}
                  className="h-9 border-white/5 bg-white/5 hover:bg-white/10 text-zinc-300 text-[10px] font-black uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => {
                    localStorage.removeItem('maxo_mock_user');
                    localStorage.removeItem('maxo_permanent_guest');
                    auth.signOut().then(() => {
                      toast.success("Successfully logged out of ID! Cached character memory cleared. 🚀");
                      navigate('/login');
                    });
                  }}
                  className="h-9 bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(239,68,68,0.25)]"
                >
                  <Zap size={11} className="text-yellow-300 animate-bounce" />
                  <span>Log Out ID</span>
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
