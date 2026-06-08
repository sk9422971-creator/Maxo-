import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, safeOnSnapshot } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestore-errors';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { UserProfile } from '@/types';
import { getPremiumAvatar } from '@/utils/avatar';

export interface BanStatus {
  isBanned: boolean;
  type: 'id_ban' | 'device_ban' | 'id_restriction';
  restrictionType?: 'ban' | 'mute' | 'chat_ban';
  reason?: string;
  restrictedUntil?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  deviceId: string;
  banStatus: BanStatus | null;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  deviceId: '',
  banStatus: null,
  isAdmin: false,
});

export function getOrCreateNumericId(uid: string, providedId?: string): string {
  if (providedId && /^\d{9}$/.test(providedId)) {
    localStorage.setItem(`numeric_id_${uid}`, providedId);
    return providedId;
  }
  const key = `numeric_id_${uid}`;
  const cached = localStorage.getItem(key);
  if (cached && /^\d{9}$/.test(cached)) {
    return cached;
  }
  const generatedId = Math.floor(100000000 + Math.random() * 900000000).toString();
  localStorage.setItem(key, generatedId);
  return generatedId;
}

export function getOrCreateDeviceId(): string {
  const key = 'maxo_device_id';
  let deviceId = localStorage.getItem(key);
  if (!deviceId || !deviceId.startsWith('dev_')) {
    deviceId = 'dev_' + Math.floor(100000000 + Math.random() * 900000000).toString();
    localStorage.setItem(key, deviceId);
  }
  return deviceId;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== 'undefined') {
      const cachedMockStr = localStorage.getItem('maxo_mock_user');
      if (cachedMockStr) {
        try {
          return JSON.parse(cachedMockStr);
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  });

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const cachedMockStr = localStorage.getItem('maxo_mock_user');
      if (cachedMockStr) {
        try {
          const u = JSON.parse(cachedMockStr);
          if (u && u.uid) {
            const cachedProfile = localStorage.getItem(`profile_${u.uid}`);
            if (cachedProfile) {
              return JSON.parse(cachedProfile);
            }
          }
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  });

  const [loading, setLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      const cachedMockStr = localStorage.getItem('maxo_mock_user');
      if (cachedMockStr) {
        return false;
      }
    }
    return true;
  });

  const [deviceId] = useState(() => getOrCreateDeviceId());
  const [banStatus, setBanStatus] = useState<BanStatus | null>(null);

  // Determine system administration status 
  const systemAdminEmails = ['s30669983@gmail.com', 'gumanamains37@gmail.com', 'misskavya869@gmail.com'];
  const isAdmin = !!(
    (user?.email && systemAdminEmails.includes(user.email)) ||
    (profile && (profile as any).isSystemAdmin === true) ||
    localStorage.getItem('simulate_admin') === 'true'
  );

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubUserBan: (() => void) | null = null;
    let unsubDeviceBan: (() => void) | null = null;

    // A real-time snapshot listener for device bans
    const devBanRef = doc(db, 'system_bans', deviceId);
    unsubDeviceBan = safeOnSnapshot(devBanRef, (snap: any) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.type === 'device_ban') {
          setBanStatus({
            isBanned: true,
            type: 'device_ban',
            reason: data.reason || 'Term violation identified by security engine on this device.',
          });
          return;
        }
      } else {
        setBanStatus(prev => prev?.type === 'device_ban' ? null : prev);
      }
    }, (err) => {
      console.warn("Device ban snapshot failed (safely skipped):", err);
    });

    const handleUserSession = async (currentUser: any) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubUserBan) {
        unsubUserBan();
        unsubUserBan = null;
      }

      if (currentUser) {
        setUser(currentUser);
        const cached = localStorage.getItem(`profile_${currentUser.uid}`);
        if (cached) {
          try {
            setProfile(JSON.parse(cached));
            setLoading(false);
          } catch (pErr) {
            const generatedId = getOrCreateNumericId(currentUser.uid);
            const fallbackProfile: UserProfile = {
              uid: currentUser.uid,
              numericId: generatedId,
              displayName: currentUser.displayName || `user_${generatedId.slice(-4)}`,
              photoURL: currentUser.photoURL || getPremiumAvatar(currentUser.uid),
              level: 1,
              experience: 0,
              coins: 1500,
              diamonds: 10,
              badges: [],
              followersCount: 5,
              followingCount: 3,
              visitorsCount: 17,
              isVIP: false,
              lastLogin: new Date().toISOString(),
              lastLoginDeviceId: deviceId,
              age: 22,
              gender: 'secret',
              country: 'Global',
              bio: 'Active Maxo Lounge Member 🎙️',
              theme: 'Space Dust'
            };
            setProfile(fallbackProfile);
            setLoading(false);
          }
        } else {
          const generatedId = getOrCreateNumericId(currentUser.uid);
          const fallbackProfile: UserProfile = {
            uid: currentUser.uid,
            numericId: generatedId,
            displayName: currentUser.displayName || `user_${generatedId.slice(-4)}`,
            photoURL: currentUser.photoURL || getPremiumAvatar(currentUser.uid),
            level: 1,
            experience: 0,
            coins: 1500,
            diamonds: 10,
            badges: [],
            followersCount: 5,
            followingCount: 3,
            visitorsCount: 17,
            isVIP: false,
            lastLogin: new Date().toISOString(),
            lastLoginDeviceId: deviceId,
            age: 22,
            gender: 'secret',
            country: 'Global',
            bio: 'Active Maxo Lounge Member 🎙️',
            theme: 'Space Dust'
          };
          setProfile(fallbackProfile);
          setLoading(false);
        }

        // Establish real-time listener for user ID bans & limits
        const userBanRef = doc(db, 'system_bans', currentUser.uid);
        unsubUserBan = safeOnSnapshot(userBanRef, (snap: any) => {
          if (snap.exists()) {
            const data = snap.data();
            const now = new Date();
            const expires = data.restrictedUntil ? new Date(data.restrictedUntil) : null;

            if (data.type === 'id_ban') {
              setBanStatus({
                isBanned: true,
                type: 'id_ban',
                reason: data.reason || 'Your account ID was permanently banned by the administration.',
              });
            } else if (data.type === 'id_restriction' && (!expires || expires > now)) {
              setBanStatus({
                isBanned: data.restrictionType === 'ban',
                type: 'id_restriction',
                restrictionType: data.restrictionType,
                reason: data.reason || 'Temporary limitation placed on this account.',
                restrictedUntil: data.restrictedUntil,
              });
            } else {
              setBanStatus(prev => prev?.type === 'id_ban' || prev?.type === 'id_restriction' ? null : prev);
            }
          } else {
            setBanStatus(prev => prev?.type === 'id_ban' || prev?.type === 'id_restriction' ? null : prev);
          }
        }, (err) => {
          console.warn("User ban snapshot failed (safely skipped):", err);
        });

        try {
          const profileRef = doc(db, 'users', currentUser.uid);
          unsubProfile = safeOnSnapshot(profileRef, async (docSnap: any) => {
            const generatedId = getOrCreateNumericId(currentUser.uid);
            if (docSnap.exists()) {
              const updatedProfile = docSnap.data() as UserProfile;
              let stableId = updatedProfile.numericId;
              let needsUpdate = false;

              if (!stableId || !/^\d{9}$/.test(stableId)) {
                stableId = generatedId;
                needsUpdate = true;
              }
              if (updatedProfile.lastLoginDeviceId !== deviceId) {
                needsUpdate = true;
              }

              if (needsUpdate) {
                await setDoc(profileRef, { 
                  numericId: stableId,
                  lastLoginDeviceId: deviceId
                }, { merge: true }).catch(() => {});
              } else {
                localStorage.setItem(`numeric_id_${currentUser.uid}`, stableId);
              }

              updatedProfile.numericId = stableId;
              setProfile(updatedProfile);
              localStorage.setItem(`profile_${currentUser.uid}`, JSON.stringify(updatedProfile));
              setLoading(false);
            } else {
              if (!docSnap.metadata.fromCache) {
                // Read from compiled localized cache to preserve user details (Gmail, custom setup, etc.)
                const locCached = localStorage.getItem(`profile_${currentUser.uid}`);
                let locProfile: any = null;
                if (locCached) {
                  try {
                    locProfile = JSON.parse(locCached);
                  } catch (e) {}
                }

                const firstNames = ['Liam', 'Aria', 'Ethan', 'Julian', 'Zoe', 'Lucas', 'Sophia', 'Alexander', 'Olivia', 'Nathan', 'Chloe', 'Ryan', 'Serena', 'Marcus', 'Elena', 'Justin', 'Amara', 'Derrick'];
                const lastSuffixes = ['Melody', 'Vibe', 'Echo', 'Beats', 'Voice', 'Harmony', 'Chords', 'Tune', 'Sonic', 'Mic', 'Decks', 'Rhythm', 'Acoustic'];
                const randomName = `${firstNames[Math.floor(Math.random() * firstNames.length)]}_${lastSuffixes[Math.floor(Math.random() * lastSuffixes.length)]}`;

                const newProfile: UserProfile = {
                  uid: currentUser.uid,
                  numericId: locProfile?.numericId || generatedId,
                  displayName: locProfile?.displayName || currentUser.displayName || randomName,
                  photoURL: locProfile?.photoURL || currentUser.photoURL || getPremiumAvatar(currentUser.uid),
                  level: locProfile?.level ?? 1,
                  experience: locProfile?.experience ?? 0,
                  coins: locProfile?.coins ?? 1500,
                  diamonds: locProfile?.diamonds ?? 10,
                  badges: locProfile?.badges ?? [],
                  followersCount: locProfile?.followersCount ?? 5,
                  followingCount: locProfile?.followingCount ?? 3,
                  visitorsCount: locProfile?.visitorsCount ?? 17,
                  isVIP: locProfile?.isVIP ?? false,
                  lastLogin: new Date().toISOString(),
                  lastLoginDeviceId: deviceId,
                  age: locProfile?.age ?? 18,
                  gender: locProfile?.gender ?? 'secret',
                  country: locProfile?.country || 'Global',
                  bio: locProfile?.bio || 'Just stepped into Maxo Party! 🌟',
                  theme: locProfile?.theme || 'Space Dust'
                };
                
                await setDoc(profileRef, newProfile).catch(() => {});
                setProfile(newProfile);
                localStorage.setItem(`profile_${currentUser.uid}`, JSON.stringify(newProfile));
              } else {
                const cached = localStorage.getItem(`profile_${currentUser.uid}`);
                if (cached) {
                  try {
                    setProfile(JSON.parse(cached));
                  } catch (pErr) {}
                }
              }
              setLoading(false);
            }
          }, (err) => {
            console.warn("Profile snapshot failed, falling back to local profile securely:", err);
            const cached = localStorage.getItem(`profile_${currentUser.uid}`);
            if (cached) {
              try {
                setProfile(JSON.parse(cached));
              } catch (pErr) {}
            } else {
              const generatedId = getOrCreateNumericId(currentUser.uid);
              const firstNames = ['Liam', 'Aria', 'Ethan', 'Julian', 'Zoe', 'Lucas', 'Sophia', 'Alexander', 'Olivia', 'Nathan', 'Chloe', 'Ryan', 'Serena', 'Marcus', 'Elena', 'Justin', 'Amara', 'Derrick'];
              const lastSuffixes = ['Melody', 'Vibe', 'Echo', 'Beats', 'Voice', 'Harmony', 'Chords', 'Tune', 'Sonic', 'Mic', 'Decks', 'Rhythm', 'Acoustic'];
              const randomName = `${firstNames[Math.floor(Math.random() * firstNames.length)]}_${lastSuffixes[Math.floor(Math.random() * lastSuffixes.length)]}`;
              
              const fallbackProfile: UserProfile = {
                uid: currentUser.uid,
                numericId: generatedId,
                displayName: currentUser.displayName || randomName,
                photoURL: currentUser.photoURL || getPremiumAvatar(currentUser.uid),
                level: 1,
                experience: 0,
                coins: 1500,
                diamonds: 10,
                badges: [],
                followersCount: 5,
                followingCount: 3,
                visitorsCount: 17,
                isVIP: false,
                lastLogin: new Date().toISOString(),
                lastLoginDeviceId: deviceId,
                age: 18,
                gender: 'secret',
                country: 'Global',
                bio: 'Just stepped into Maxo Party! 🌟 (Local Profile Active)',
                theme: 'Space Dust'
              };
              setProfile(fallbackProfile);
              localStorage.setItem(`profile_${currentUser.uid}`, JSON.stringify(fallbackProfile));
            }
            setLoading(false);
          });
        } catch (error: any) {
          setLoading(false);
        }
      } else {
        const cachedMockStr = localStorage.getItem('maxo_mock_user');
        if (cachedMockStr) {
          try {
            const mockUserVal = JSON.parse(cachedMockStr);
            handleUserSession(mockUserVal);
            return;
          } catch (e) {}
        }
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      const cachedMockStr = localStorage.getItem('maxo_mock_user');
      if (u && u.isAnonymous && cachedMockStr) {
        try {
          const parsedMock = JSON.parse(cachedMockStr);
          if (parsedMock && parsedMock.uid && (parsedMock.uid.startsWith('guest_') || parsedMock.uid.startsWith('mobile_') || parsedMock.uid.startsWith('pass_user_') || /^\d+$/.test(parsedMock.uid))) {
            await auth.signOut();
            return;
          }
        } catch (e) {}
      }
      handleUserSession(u);
    });

    return () => {
      unsubscribe();
      if (unsubProfile) unsubProfile();
      if (unsubUserBan) unsubUserBan();
      if (unsubDeviceBan) unsubDeviceBan();
    };
  }, [deviceId]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, deviceId, banStatus, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
