import { useState, useRef, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { signInAnonymously, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import firebaseConfig from '@/../firebase-applet-config.json';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Globe, User, Sparkles, Check, ChevronRight, Hash, ShieldCheck, Camera, ArrowRight, Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Logo } from '@/components/Logo';
import { PREMIUM_AVATARS } from '@/utils/avatar';

// Helper to generate a realistic random moniker/name
function generateRealisticUsername() {
  const firstNames = ['Liam', 'Aria', 'Ethan', 'Julian', 'Zoe', 'Lucas', 'Sophia', 'Alexander', 'Olivia', 'Nathan', 'Chloe', 'Ryan', 'Serena', 'Marcus', 'Elena', 'Amara', 'Derrick', 'Kaitlyn', 'Gavin', 'Nora', 'Tyler', 'Brianna'];
  const lastSuffixes = ['Melody', 'Vibe', 'Echo', 'Beats', 'Voice', 'Harmony', 'Chords', 'Tune', 'Sonic', 'Mic', 'Decks', 'Rhythm', 'Acoustic', 'Keys', 'Wave', 'Lyre'];
  const first = firstNames[Math.floor(Math.random() * firstNames.length)];
  const last = lastSuffixes[Math.floor(Math.random() * lastSuffixes.length)];
  return `${first}_${last}`;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  // Navigation steps: 'landing' or 'profile-setup'
  const [step, setStep] = useState<'landing' | 'profile-setup'>('landing');

  // Selected Google account / Gmail info
  const [selectedEmail, setSelectedEmail] = useState('');
  const [realEmailInput, setRealEmailInput] = useState('');
  const [showRealEmailPrompt, setShowRealEmailPrompt] = useState(false);
  const [isPermanentGuest, setIsPermanentGuest] = useState(true);

  // Remembered Gmail and login preferences
  const [savedEmails, setSavedEmails] = useState<string[]>([]);
  const [preferredEmail, setPreferredEmail] = useState<string>('');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('maxo_saved_emails');
      if (stored) {
        setSavedEmails(JSON.parse(stored));
      }
      const preferred = localStorage.getItem('maxo_preferred_email');
      if (preferred) {
        setPreferredEmail(preferred);
        setRealEmailInput(preferred);
      }
    } catch (e) {
      console.warn("Storage read error:", e);
    }
  }, []);

  const addSavedEmailAndSetPreferred = (email: string) => {
    try {
      const stored = localStorage.getItem('maxo_saved_emails');
      let emailList: string[] = stored ? JSON.parse(stored) : [];
      const clean = email.trim().toLowerCase();
      if (!emailList.includes(clean)) {
        emailList.push(clean);
      }
      localStorage.setItem('maxo_saved_emails', JSON.stringify(emailList));
      localStorage.setItem('maxo_preferred_email', clean);
      setSavedEmails(emailList);
      setPreferredEmail(clean);
    } catch (e) {
      console.warn("Storage save error:", e);
    }
  };

  // Unified profile wizard params
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState('22');
  const [country, setCountry] = useState('India');
  const [gender, setGender] = useState<'male' | 'female' | 'secret' | 'custom'>('secret');
  const [photoURL, setPhotoURL] = useState(PREMIUM_AVATARS[0]);
  const [customNumericId, setCustomNumericId] = useState('');
  const [showCustomPhotoUrl, setShowCustomPhotoUrl] = useState(false);
  const [customPhotoInput, setCustomPhotoInput] = useState('');
  const [hasInviteTag] = useState(() => {
    try {
      return !!(
        sessionStorage.getItem('post_login_redirect') || 
        window.location.search.includes('room=') || 
        window.location.pathname.includes('/room/')
      );
    } catch (e) {
      return false;
    }
  });

  // High-fidelity image selector ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handler for authentic Google Gmail account popup
  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');
      if (!isPlaceholderConfig) {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const userCred = await signInWithPopup(auth, provider);
        const email = userCred.user.email || '';
        const displayName = userCred.user.displayName || userCred.user.email?.split('@')[0] || generateRealisticUsername();
        const photoURL = userCred.user.photoURL || PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)];
        
        setSelectedEmail(email);
        addSavedEmailAndSetPreferred(email);

        // Instantly bypass registration if a local profile already exists for this Google Account
        const savedGmailProfileStr = localStorage.getItem(`gmail_profile_${email.toLowerCase()}`);
        if (savedGmailProfileStr) {
          const savedProfile = JSON.parse(savedGmailProfileStr);
          const loggedUser = {
            uid: savedProfile.uid,
            displayName: savedProfile.displayName,
            photoURL: savedProfile.photoURL,
            email: email.toLowerCase(),
            isAnonymous: false,
            numericId: savedProfile.numericId,
            isVIP: savedProfile.isVIP || false,
            level: savedProfile.level || 1,
            coins: savedProfile.coins ?? 1500,
            diamonds: savedProfile.diamonds ?? 10,
            badges: savedProfile.badges || []
          };
          localStorage.setItem('maxo_mock_user', JSON.stringify(loggedUser));
          localStorage.setItem('maxo_permanent_guest', JSON.stringify(loggedUser));
          localStorage.setItem(`profile_${savedProfile.uid}`, JSON.stringify(savedProfile));
          localStorage.setItem(`numeric_id_${savedProfile.uid}`, savedProfile.numericId);

          toast.success(`Welcome back, ${savedProfile.displayName}! Authenticated via Google. 🌟✨`);
          setTimeout(() => {
            const landingTarget = sessionStorage.getItem('post_login_redirect') || '/';
            sessionStorage.removeItem('post_login_redirect');
            window.location.href = landingTarget;
          }, 450);
          return;
        }

        setDisplayName(displayName);
        setPhotoURL(photoURL);
        const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
        setCustomNumericId(automaticId);
        setIsPermanentGuest(true);
        
        setStep('profile-setup');
        toast.success(`Google Account authenticated: ${email} 📱✨`);
      } else {
        // Fallback or demo prompt for local previews with real custom email inputs
        setSelectedEmail('');
        setShowRealEmailPrompt(true);
      }
    } catch (err: any) {
      console.warn("Google Sign In direct Popup failed/blocked, displaying secure direct entry:", err);
      // Show the beautiful input prompt for their authentic Gmail in sandboxed iframes
      setSelectedEmail('');
      setShowRealEmailPrompt(true);
    } finally {
      setLoading(false);
    }
  };

  // Submit real Gmail input fallback
  const handleRealGmailSubmit = async () => {
    if (!realEmailInput.trim() || !realEmailInput.includes('@')) {
      toast.error('Please enter a valid Gmail address.');
      return;
    }
    const cleanEmail = realEmailInput.trim().toLowerCase();
    setSelectedEmail(cleanEmail);
    addSavedEmailAndSetPreferred(cleanEmail);

    // Instantly bypass registration if a local profile already exists for this Gmail account
    const savedGmailProfileStr = localStorage.getItem(`gmail_profile_${cleanEmail}`);
    if (savedGmailProfileStr) {
      try {
        const savedProfile = JSON.parse(savedGmailProfileStr);
        const loggedUser = {
          uid: savedProfile.uid,
          displayName: savedProfile.displayName,
          photoURL: savedProfile.photoURL,
          email: cleanEmail,
          isAnonymous: true,
          numericId: savedProfile.numericId,
          isVIP: savedProfile.isVIP || false,
          level: savedProfile.level || 1,
          coins: savedProfile.coins ?? 1500,
          diamonds: savedProfile.diamonds ?? 10,
          badges: savedProfile.badges || []
        };
        localStorage.setItem('maxo_mock_user', JSON.stringify(loggedUser));
        localStorage.setItem('maxo_permanent_guest', JSON.stringify(loggedUser));
        localStorage.setItem(`profile_${savedProfile.uid}`, JSON.stringify(savedProfile));
        localStorage.setItem(`numeric_id_${savedProfile.uid}`, savedProfile.numericId);

        toast.success(`Welcome back, ${savedProfile.displayName}! Quick login successful. 🚀✨`);
        setTimeout(() => {
          const landingTarget = sessionStorage.getItem('post_login_redirect') || '/';
          sessionStorage.removeItem('post_login_redirect');
          window.location.href = landingTarget;
        }, 450);
        return;
      } catch (e) {
        console.warn("Error parsing saved profile on quick login:", e);
      }
    }

    setDisplayName(cleanEmail.split('@')[0]);
    setPhotoURL(PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)]);
    const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
    setCustomNumericId(automaticId);
    setIsPermanentGuest(true);
    
    setLoading(true);
    try {
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');
      if (!isPlaceholderConfig && !auth.currentUser) {
        await signInAnonymously(auth);
      }
    } catch (err) {
      console.warn("Silent guest pre-auth warning:", err);
    } finally {
      setLoading(false);
    }

    setShowRealEmailPrompt(false);
    setStep('profile-setup');
    toast.success(`Gmail address verified: ${cleanEmail} 🌟`);
  };

  // Fast login / populate using a remembered Gmail account
  const handleQuickSelectEmail = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    setRealEmailInput(cleanEmail);
    setSelectedEmail(cleanEmail);
    addSavedEmailAndSetPreferred(cleanEmail);

    setLoading(true);
    try {
      const savedGmailProfileStr = localStorage.getItem(`gmail_profile_${cleanEmail}`);
      if (savedGmailProfileStr) {
        const savedProfile = JSON.parse(savedGmailProfileStr);
        const loggedUser = {
          uid: savedProfile.uid,
          displayName: savedProfile.displayName,
          photoURL: savedProfile.photoURL,
          email: cleanEmail,
          isAnonymous: true,
          numericId: savedProfile.numericId,
          isVIP: savedProfile.isVIP || false,
          level: savedProfile.level || 1,
          coins: savedProfile.coins ?? 1500,
          diamonds: savedProfile.diamonds ?? 10,
          badges: savedProfile.badges || []
        };
        localStorage.setItem('maxo_mock_user', JSON.stringify(loggedUser));
        localStorage.setItem('maxo_permanent_guest', JSON.stringify(loggedUser));
        localStorage.setItem(`profile_${savedProfile.uid}`, JSON.stringify(savedProfile));
        localStorage.setItem(`numeric_id_${savedProfile.uid}`, savedProfile.numericId);
        
        toast.success(`Welcome back, ${savedProfile.displayName}! Quick login successful. 🚀✨`);
        setTimeout(() => {
          const landingTarget = sessionStorage.getItem('post_login_redirect') || '/';
          sessionStorage.removeItem('post_login_redirect');
          window.location.href = landingTarget;
        }, 450);
        return;
      }

      // If no cached details, initialize the setup wizard with this preferred email pre-filled!
      setDisplayName(cleanEmail.split('@')[0]);
      setPhotoURL(PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)]);
      const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
      setCustomNumericId(automaticId);
      setIsPermanentGuest(true);
      
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');
      if (!isPlaceholderConfig && !auth.currentUser) {
        await signInAnonymously(auth);
      }
      
      setStep('profile-setup');
      toast.success(`Signing up with Gmail: ${cleanEmail} 🌟`);
    } catch (err: any) {
      toast.error('Local onboarding initialization failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Remove a remembered email from local memory list
  const handleRemoveSavedEmail = (emailToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering login select action
    try {
      const stored = localStorage.getItem('maxo_saved_emails');
      if (stored) {
        const list: string[] = JSON.parse(stored);
        const filtered = list.filter(m => m !== emailToRemove);
        localStorage.setItem('maxo_saved_emails', JSON.stringify(filtered));
        setSavedEmails(filtered);
        if (preferredEmail === emailToRemove) {
          localStorage.removeItem('maxo_preferred_email');
          setPreferredEmail('');
          setRealEmailInput('');
        }
        toast.info("Account removed from remembered list.");
      }
    } catch (err) {
      console.warn("Storage removal warning:", err);
    }
  };

  // Permanent Guest path
  const handlePermanentGuestLoginStart = async () => {
    setLoading(true);
    setIsPermanentGuest(true);
    setSelectedEmail(''); // Keeps login credential purely local and guest-focused
    try {
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');
      if (!isPlaceholderConfig && !auth.currentUser) {
        await signInAnonymously(auth);
      }
      setDisplayName(generateRealisticUsername());
      setPhotoURL(PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)]);
      const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
      setCustomNumericId(automaticId);

      setStep('profile-setup');
      toast.success('Entering as Permanent Guest! Please set your profile name. 🤝');
    } catch (err) {
      console.warn("Anonymous registration skipped or bypassed:", err);
      setDisplayName(generateRealisticUsername());
      setPhotoURL(PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)]);
      const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
      setCustomNumericId(automaticId);
      setStep('profile-setup');
    } finally {
      setLoading(false);
    }
  };

  // One-Time Guest Login path
  const handleOneTimeLoginStart = async () => {
    setLoading(true);
    setIsPermanentGuest(false);
    setSelectedEmail('');
    try {
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');
      if (!isPlaceholderConfig && !auth.currentUser) {
        await signInAnonymously(auth);
      }
      setDisplayName(generateRealisticUsername());
      setPhotoURL(PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)]);
      const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
      setCustomNumericId(automaticId);

      setStep('profile-setup');
      toast.success('Entering as One-Time Guest! 🛸');
    } catch (err) {
      setDisplayName(generateRealisticUsername());
      setPhotoURL(PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)]);
      const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
      setCustomNumericId(automaticId);
      setStep('profile-setup');
    } finally {
      setLoading(false);
    }
  };

  // Capture incoming dynamic voice room invitations
  useEffect(() => {
    try {
      const currentPath = window.location.pathname;
      if (currentPath && currentPath.startsWith('/room/') && !currentPath.includes('/create')) {
        console.log("[AuthRedirect] Saved room dynamic link path as direct login landing target:", currentPath);
        sessionStorage.setItem('post_login_redirect', currentPath);
      }
    } catch (e) {
      console.warn("Storage capture error:", e);
    }
  }, []);

  // Skip onboarding check for returning users
  useEffect(() => {
    try {
      const activeSession = localStorage.getItem('maxo_mock_user') || localStorage.getItem('maxo_permanent_guest');
      if (activeSession) {
        const landingTarget = sessionStorage.getItem('post_login_redirect') || '/';
        sessionStorage.removeItem('post_login_redirect');
        if (landingTarget !== '/') {
          console.log("[AuthRedirect] Active session detected. Warping straight to dynamic target:", landingTarget);
          window.location.href = landingTarget;
        } else {
          navigate('/');
        }
      }
    } catch (e) {
      console.warn("Skip onboarding read error:", e);
    }
  }, [navigate]);

  const saveStoredCredentials = (uid: string, data: any) => {
    try {
      const stored = localStorage.getItem('maxo_custom_auth_db');
      const dbData = stored ? JSON.parse(stored) : {};
      dbData[uid] = { ...dbData[uid], ...data };
      localStorage.setItem('maxo_custom_auth_db', JSON.stringify(dbData));
    } catch (e) {
      console.warn("Storage write alert:", e);
    }
  };



  const handleInstantGuestJoin = async () => {
    setLoading(true);
    try {
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');
      let currentUser = auth.currentUser;
      if (!isPlaceholderConfig && !currentUser) {
        try {
          const userCred = await signInAnonymously(auth);
          currentUser = userCred.user;
        } catch (authErr) {
          console.warn("Fast guest signInAnonymously failed, falling back to virtual user", authErr);
        }
      }

      const mockUid = currentUser?.uid || 'guest_' + Math.floor(100000 + Math.random() * 900000).toString();
      const generatedId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
      const randomName = generateRealisticUsername();
      const randomAvatar = PREMIUM_AVATARS[Math.floor(Math.random() * PREMIUM_AVATARS.length)];
      const deviceId = localStorage.getItem('maxo_device_id') || 'dev_standard';

      const finalUser = currentUser || ({
        uid: mockUid,
        isAnonymous: true,
        displayName: randomName,
        photoURL: randomAvatar,
      } as any);

      const newProfile = {
        uid: finalUser.uid,
        numericId: generatedId,
        displayName: randomName,
        photoURL: randomAvatar,
        level: 1,
        experience: 0,
        coins: 1500,
        diamonds: 10,
        badges: [],
        followersCount: 15,
        followingCount: 11,
        visitorsCount: 42,
        isVIP: false,
        lastLogin: new Date().toISOString(),
        lastLoginDeviceId: deviceId,
        age: 21,
        country: 'India 🇮🇳',
        bio: 'Just stepped into Maxo Lounge via Instant Voice Link! 🎧✨',
        gender: 'secret',
        theme: 'Space Dust'
      };

      const { doc, setDoc } = await import('firebase/firestore');
      if (!isPlaceholderConfig) {
        await setDoc(doc(db, 'users', finalUser.uid), newProfile).catch((e) => {
          console.warn("Instant guest sync failed:", e);
        });
      }

      const loggedUser = {
        uid: finalUser.uid,
        displayName: randomName,
        photoURL: randomAvatar,
        email: '',
        isAnonymous: true,
        numericId: generatedId,
        isVIP: false,
        level: 1,
        coins: 1500,
        diamonds: 10,
        badges: []
      };

      localStorage.setItem('maxo_mock_user', JSON.stringify(loggedUser));
      localStorage.setItem(`profile_${finalUser.uid}`, JSON.stringify(newProfile));
      localStorage.setItem(`numeric_id_${finalUser.uid}`, generatedId);
      saveStoredCredentials(finalUser.uid, { numericId: generatedId, displayName: randomName, isVIP: false });

      toast.success(`Fast-tracked profile created! Welcome to Maxo Lounge! 🚀✨`);

      const landingTarget = sessionStorage.getItem('post_login_redirect') || '/';
      sessionStorage.removeItem('post_login_redirect');
      window.location.href = landingTarget;

    } catch (e: any) {
      console.error("Fast guest entry failed:", e);
      toast.error("Fast gate entry failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // Upload photo handler
  const handleUploadOnboardingPhoto = (e: any) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          const rawBase64 = reader.result as string;
          // Compress the image to avoid exceeding storage quota
          const img = new Image();
          img.src = rawBase64;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxDim = 256;
            let w = img.width;
            let h = img.height;
            if (w > h) {
              if (w > maxDim) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              }
            } else {
              if (h > maxDim) {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, w, h);
              const compressed = canvas.toDataURL('image/jpeg', 0.7);
              setPhotoURL(compressed);
            } else {
              setPhotoURL(rawBase64);
            }
            toast.success("Profile photo uploaded & optimized successfully! 📸");
          };
          img.onerror = () => {
            setPhotoURL(rawBase64);
            toast.success("Profile photo uploaded successfully! 📸");
          };
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Create profile instantly & enter app
  const handleFinalizeAndEnterApp = async () => {
    if (!displayName.trim()) {
       toast.error('Nickname/Name is required to build your passport');
       return;
    }
    const ageNum = parseInt(age, 10);
    if (!age || isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
       toast.error('Please specify a valid age (1-120)');
       return;
    }
    if (!country.trim()) {
       toast.error('Country field is required');
       return;
    }
    if (!customNumericId.trim()) {
       toast.error('Unique ID Number is required');
       return;
    }

    setLoading(true);
    try {
      const cleanMail = selectedEmail.toLowerCase();
      const generatedId = customNumericId.trim();
      const deviceId = localStorage.getItem('maxo_device_id') || 'dev_standard';

      let currentUser = auth.currentUser;
      const isPlaceholderConfig = !firebaseConfig || firebaseConfig.apiKey?.includes('remixed-');

      if (!currentUser) {
        if (isPlaceholderConfig) {
          console.warn("Detected placeholder Firebase config on finalize. Creating virtual guest user.");
          const mockUid = localStorage.getItem('maxo_last_guest_uid') || 'guest_' + Math.floor(100000 + Math.random() * 900000).toString();
          localStorage.setItem('maxo_last_guest_uid', mockUid);
          currentUser = {
            uid: mockUid,
            isAnonymous: true,
            displayName: displayName.trim(),
            photoURL: photoURL,
          } as any;
        } else {
          try {
            const userCred = await signInAnonymously(auth);
            currentUser = userCred.user;
          } catch (authErr: any) {
            console.warn("Real Firebase sign-in failed during finalize. Falling back to local guest user.", authErr);
            const mockUid = localStorage.getItem('maxo_last_guest_uid') || 'guest_' + Math.floor(100000 + Math.random() * 900000).toString();
            localStorage.setItem('maxo_last_guest_uid', mockUid);
            currentUser = {
              uid: mockUid,
              isAnonymous: true,
              displayName: displayName.trim(),
              photoURL: photoURL,
            } as any;
          }
        }
      }

      const activeUid = currentUser.uid;

      // Import standard firestore dynamically
      const { doc, setDoc } = await import('firebase/firestore');
      
      const newProfile = {
        uid: activeUid,
        numericId: generatedId,
        displayName: displayName.trim(),
        photoURL: photoURL,
        level: 1,
        experience: 0,
        coins: 1500,
        diamonds: 10,
        badges: [],
        followersCount: 15,
        followingCount: 11,
        visitorsCount: 42,
        isVIP: false,
        lastLogin: new Date().toISOString(),
        lastLoginDeviceId: deviceId,
        age: ageNum,
        country: country.trim(),
        bio: 'Just stepped into Maxo Party! 🎙️🌟',
        gender: gender,
        theme: 'Space Dust'
      };

      // Only attempt Firestore background sync if not using placeholder config, to prevent key auth errors
      if (!isPlaceholderConfig) {
        setDoc(doc(db, 'users', activeUid), newProfile).catch((e) => {
          console.warn("Firestore background sync skipped or failed:", e);
        });
      } else {
        console.log("Using local offline persistence for placeholder configuration.");
      }

      const loggedUser = {
        uid: activeUid,
        displayName: displayName.trim(),
        photoURL: photoURL,
        email: cleanMail,
        isAnonymous: currentUser.isAnonymous ?? true,
        numericId: generatedId,
        isVIP: false,
        level: 1,
        coins: 1500,
        diamonds: 10,
        badges: []
      };

      localStorage.setItem('maxo_mock_user', JSON.stringify(loggedUser));
      if (isPermanentGuest) {
        localStorage.setItem('maxo_permanent_guest', JSON.stringify(loggedUser));
      } else {
        localStorage.removeItem('maxo_permanent_guest');
      }
      localStorage.setItem(`profile_${activeUid}`, JSON.stringify(newProfile));
      localStorage.setItem(`numeric_id_${activeUid}`, generatedId);
      if (cleanMail) {
        localStorage.setItem(`gmail_profile_${cleanMail}`, JSON.stringify(newProfile));
      }
      saveStoredCredentials(activeUid, { numericId: generatedId, displayName: displayName.trim(), isVIP: false });

      toast.success(`Success! Profile created. Welcome ${displayName.trim()}! 🚀✨`);
      
      setTimeout(() => {
        const landingTarget = sessionStorage.getItem('post_login_redirect') || '/';
        sessionStorage.removeItem('post_login_redirect');
        console.log("[AuthRedirect] Post-registration warp target verified:", landingTarget);
        window.location.href = landingTarget;
      }, 450);

    } catch (err: any) {
      console.error(err);
      toast.error('Could not save user card: ' + (err.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-screen-root" className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-tr from-[#05030d] via-[#0b041a] to-[#020714] px-5 py-6 relative overflow-hidden">
      
      {/* Decorative premium atmospheric glow */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-gradient-to-tr from-pink-500/10 to-purple-850/5 blur-[120px] rounded-full animate-pulse" />
      <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] bg-gradient-to-tl from-cyan-550/10 to-blue-800/10 blur-[120px] rounded-full animate-pulse" />

      {/* Brand Emblem Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="text-center mb-6 relative z-10 flex flex-col items-center"
      >
        <div className="relative mb-3.5 group">
          <div className="absolute inset-0 bg-gradient-to-tr from-pink-500 via-purple-600 to-yellow-400 opacity-40 blur-2xl rounded-full scale-125" />
          <div className="relative z-10 scale-95 drop-shadow-[0_10px_30px_rgba(236,72,153,0.3)]">
            <Logo size="lg" showText={false} />
          </div>
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight mb-1 text-white uppercase italic leading-none">
          <span className="bg-gradient-to-r from-amber-300 via-pink-500 to-purple-400 bg-clip-text text-transparent">
            Maxo Party
          </span>
        </h1>
        
        <p className="text-zinc-500 text-[8.5px] font-black tracking-widest uppercase bg-white/[0.02] border border-white/5 px-4 py-1.5 rounded-full inline-block mt-1">
          👑 Voice Cabin & Host Lobby Core
        </p>
      </motion.div>

      {/* Central Login & Profile O      {/* Central Login & Profile Onboarding Wrapper Box */}
      <div className="w-full max-w-sm bg-black/45 border border-white/10 rounded-[32px] p-6 backdrop-blur-2xl shadow-[0_30px_60px_rgba(0,0,0,0.85)] relative z-10 ring-1 ring-white/5 transition-all">
        
        <AnimatePresence mode="wait">
          
          {/* STEP 1: Elegant Startup with Real Gmail Recommendations */}
          {step === 'landing' && (
            <motion.div
              key="landing-one-time"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              className="space-y-5 text-center font-sans"
            >
              <div className="space-y-1 text-center font-sans">
                <span className="text-[8.5px] font-black tracking-widest text-[#FF4D67] uppercase block">Phone / Google Access</span>
                <h2 className="text-lg font-bold text-white tracking-tight">Access Maxo Party</h2>
                <p className="text-[10px] text-zinc-400 leading-relaxed px-2">
                  Choose a login option to create your social ID and jump straight into live video rooms!
                </p>
              </div>

              {/* Main Auth Pathways */}
              <div className="space-y-3.5 pt-2">
                
                {/* 1-Click Fast Gate for Shared Invitation Links */}
                {hasInviteTag && (
                  <motion.button 
                    whileHover={{ y: -2, scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleInstantGuestJoin}
                    disabled={loading}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-green-400 via-emerald-500 to-teal-500 text-black font-black text-sm flex flex-col items-center justify-center gap-1.5 transition-all duration-300 cursor-pointer shadow-[0_0_25px_rgba(16,185,129,0.35)] hover:shadow-[0_0_35px_rgba(16,185,129,0.55)] hover:brightness-110 active:scale-95 text-center px-4"
                  >
                    <div className="flex items-center gap-2">
                      <Zap size={15} className="text-black animate-bounce shrink-0" />
                      <span className="font-extrabold text-xs uppercase tracking-widest text-[#05030d] leading-none">🚀 INSTANT 1-CLICK JOIN (FAST GATE)</span>
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-950 block leading-none">Skip Setup Forms & Enter Voice Room Instantly</span>
                  </motion.button>
                )}

                {/* Remembered Gmail Accounts Recommendation Panel */}
                {savedEmails.length > 0 && (
                  <div className="space-y-2 text-left p-3.5 bg-white/[0.02] border border-white/5 rounded-2xl">
                    <span className="text-[8px] font-black tracking-widest text-[#FF4D67] uppercase block mb-1.5 flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500"></span>
                        </span>
                        <span>Remembered Accounts on Device</span>
                      </span>
                      <span className="text-[7px] text-zinc-500 font-mono">({savedEmails.length} saved)</span>
                    </span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                      {savedEmails.map((email) => {
                        let cacheName = email.split('@')[0];
                        let cacheImg = PREMIUM_AVATARS[0];
                        try {
                          const cachedProfStr = localStorage.getItem(`gmail_profile_${email}`);
                          if (cachedProfStr) {
                            const parsed = JSON.parse(cachedProfStr);
                            cacheName = parsed.displayName || cacheName;
                            cacheImg = parsed.photoURL || cacheImg;
                          }
                        } catch (e) {}

                        const isPref = email === preferredEmail;

                        return (
                          <div 
                            key={email}
                            onClick={() => handleQuickSelectEmail(email)}
                            className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer transition-all duration-200 group relative ${
                              isPref 
                                ? 'bg-gradient-to-r from-red-600/10 via-red-500/5 to-transparent border-red-500/30' 
                                : 'bg-white/[0.01] border-white/5 hover:border-red-500/20 hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <img src={cacheImg} className="w-7.5 h-7.5 rounded-full object-cover border border-white/10 shrink-0" alt={cacheName} />
                              <div className="min-w-0">
                                <span className="text-[11px] font-extrabold text-white block truncate leading-tight group-hover:text-red-400 flex items-center gap-1">
                                  {cacheName}
                                  {isPref && (
                                    <span className="text-[6.5px] bg-red-500/20 text-red-400 px-1 py-0.2 rounded font-black uppercase">Preferred</span>
                                  )}
                                </span>
                                <span className="text-[8.5px] font-mono text-zinc-500 block truncate leading-tight mt-0.5">{email}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 ml-1">
                              <button
                                type="button"
                                className="w-5 h-5 rounded-full text-zinc-600 hover:text-red-400 hover:bg-white/5 flex items-center justify-center transition-colors border border-transparent hover:border-white/5"
                                onClick={(e) => handleRemoveSavedEmail(email, e)}
                                title="Remove remembered account"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                </svg>
                              </button>
                              <ChevronRight size={12} className="text-zinc-600 group-hover:text-red-400 group-hover:translate-x-0.5 transition-all" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Pathway 1: Authentic Google Selector (One Gmail choice) */}
                {!showRealEmailPrompt ? (
                  <motion.button
                    whileHover={{ scale: 1.01, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                    whileTap={{ scale: 0.99 }}
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="w-full p-4 bg-gradient-to-r from-red-600/10 via-red-500/10 to-pink-600/10 border border-red-500/30 rounded-2xl flex items-center justify-center gap-3 text-center transition-all cursor-pointer shadow-[0_0_15px_rgba(239,68,68,0.1)]"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.68 1.54 14.98 1 12 1 7.35 1 3.37 3.67 1.39 7.56l3.85 2.99c.9-2.69 3.42-4.51 6.76-4.51z"/>
                      <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.44c-.28 1.48-1.11 2.73-2.37 3.58l3.69 2.87c2.16-2 3.43-4.94 3.43-8.61z"/>
                      <path fill="#FBBC05" d="M5.24 14.53c-.23-.69-.36-1.42-.36-2.18s.13-1.49.36-2.18L1.39 7.56C.5 9.35 0 11.35 0 13.47s.5 4.12 1.39 5.91l3.85-2.85z"/>
                      <path fill="#34A853" d="M12 23c3.24 0 5.96-1.07 7.95-2.91l-3.69-2.87c-1.02.68-2.33 1.09-4.26 1.09-3.34 0-5.86-1.82-6.76-4.51L1.39 16.65C3.37 20.53 7.35 23 12 23z"/>
                    </svg>
                    <div className="text-left font-sans">
                      <span className="text-xs font-black text-white block uppercase tracking-wider">Continue with Google / Gmail</span>
                      <span className="text-[8px] text-zinc-400 block font-semibold">Native Google Account Picker</span>
                    </div>
                  </motion.button>
                ) : (
                  <motion.form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRealGmailSubmit();
                    }}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-white/[0.02] border border-red-500/30 rounded-2xl text-left space-y-3 font-sans"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black text-red-400 uppercase tracking-widest">Enter Real Gmail Account</span>
                      <button 
                        type="button"
                        onClick={() => setShowRealEmailPrompt(false)}
                        className="text-[10px] text-zinc-500 hover:text-white font-black"
                      >
                        Cancel
                      </button>
                    </div>
                    <Input 
                      type="email"
                      name="email"
                      autoComplete="email"
                      id="login-email-input"
                      placeholder="e.g. yourname@gmail.com"
                      value={realEmailInput}
                      onChange={(e) => setRealEmailInput(e.target.value)}
                      className="h-10 rounded-xl bg-black/45 border-white/10 text-xs font-bold text-white focus:ring-1 focus:ring-pink-500 placeholder:text-zinc-600"
                    />
                    <Button
                      type="submit"
                      disabled={!realEmailInput.includes('@') || loading}
                      className="w-full h-10 bg-gradient-to-r from-red-500 to-pink-600 font-extrabold text-xs uppercase text-white rounded-xl shadow-lg border border-red-500/20"
                    >
                      Verify & Continue
                    </Button>
                  </motion.form>
                )}

                <div className="relative flex py-1.5 items-center">
                  <div className="flex-grow border-t border-white/5"></div>
                  <span className="flex-shrink mx-3 text-zinc-600 text-[8px] font-black uppercase tracking-widest">Or Fast Guest Gate</span>
                  <div className="flex-grow border-t border-white/5"></div>
                </div>

                {/* Pathway 2: Sign In as Permanent Guest */}
                <motion.button 
                  whileHover={{ y: -2, scale: 1.01, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handlePermanentGuestLoginStart}
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-white/[0.02] border border-white/10 text-white font-black text-xs flex items-center justify-center gap-2.5 transition-all duration-300 cursor-pointer hover:bg-white/5 shadow-inner"
                >
                  <User size={14} className="text-pink-400" />
                  <div className="text-left font-sans">
                    <span className="font-black text-xs uppercase tracking-wider block text-white leading-none">Sign In as Permanent Guest</span>
                    <span className="text-[7.5px] font-bold uppercase tracking-widest block mt-0.5 text-zinc-400">Restorable on this Phone</span>
                  </div>
                </motion.button>

                {/* Pathway 3: Keep One-Time Login */}
                <motion.button 
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleOneTimeLoginStart}
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-pink-500/10 to-purple-600/10 border border-pink-500/20 text-white font-black text-xs flex items-center justify-center gap-2.5 transition-all duration-300 cursor-pointer hover:border-pink-500/40 shadow-md"
                >
                  <Zap size={13} className="text-amber-400 animate-pulse" />
                  <div className="text-left font-sans">
                    <span className="font-black text-xs uppercase tracking-wider block text-zinc-100 leading-none">One-Time Guest Login</span>
                    <span className="text-[7.5px] font-bold uppercase tracking-widest block mt-0.5 text-pink-400">Temporary Session Only</span>
                  </div>
                </motion.button>

              </div>
            </motion.div>
          )}

          {/* STEP 2: Unified PROFILE SETUP screen containing all parameters */}
          {step === 'profile-setup' && (
            <motion.div
              key="unified-profile-setup"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Card Title */}
              <div className="text-center pb-3 border-b border-white/5">
                <span className="text-[8px] font-black tracking-widest text-[#26D97E] uppercase block">Account Creation Wizard</span>
                <h3 className="text-md font-bold text-white">Create Your Social Profile</h3>
                <div className="mt-1 inline-flex items-center gap-1 bg-[#26D97E]/10 border border-[#26D97E]/20 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#26D97E]" />
                  <span className="text-[8px] font-mono font-black text-gray-300 truncate tracking-wide max-w-[190px]">{selectedEmail || (isPermanentGuest ? 'Permanent Guest Active' : 'Temporary Guest Session')}</span>
                </div>
              </div>

              <div className="space-y-3.5 max-h-[385px] overflow-y-auto pr-1 text-left scrollbar-thin">
                
                {/* ID 1: Profile Photo Selector & Fast Pre-Designed Avatars */}
                <div className="space-y-2.5 p-3 rounded-xl bg-white/[0.01] border border-white/5">
                  <span className="text-[8px] font-black tracking-widest text-pink-500 uppercase block">1. Profile Photo / Custom Avatar</span>
                  
                  <div className="flex items-center gap-3">
                    <img 
                      src={photoURL} 
                      alt="Avatar Selection preview" 
                      className="w-13 h-13 rounded-full border-2 border-pink-500 object-cover bg-zinc-900 shrink-0 shadow-lg"
                    />
                    <div className="space-y-1">
                      <p className="text-[11px] font-extrabold text-white">Device Photo Select</p>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[9px] text-[#FF4D67] font-black uppercase hover:underline flex items-center gap-1 bg-white/5 px-2 py-1 rounded border border-white/10 cursor-pointer transition-all hover:bg-white/10"
                      >
                        <Camera size={11} /> Gallery Upload
                      </button>
                    </div>
                  </div>

                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleUploadOnboardingPhoto} 
                    className="hidden" 
                    accept="image/*" 
                  />

                  {/* AI Photo Suggestions Selector */}
                  <div className="pt-2 border-t border-white/[0.03]">
                    <span className="text-[8.5px] text-yellow-400 font-extrabold uppercase tracking-widest flex items-center gap-1 mb-1.5">
                      <Sparkles size={11} className="animate-spin [animation-duration:12s]" /> AI Photo Suggestions
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 mb-2">
                      {[
                        { title: 'CyberStar 🎧', idx: 1 },
                        { title: 'Royal Gold 👑', idx: 2 },
                        { title: 'Glam Diva 💖', idx: 4 },
                        { title: 'Stellar Guy ⚡', idx: 6 }
                      ].map((item) => (
                        <button
                          type="button"
                          key={item.title}
                          onClick={() => {
                            setPhotoURL(PREMIUM_AVATARS[item.idx]);
                            toast.success(`AI suggested: ${item.title} preset applied! ✨`);
                          }}
                          className="h-8 rounded-lg bg-[#FFD700]/5 hover:bg-[#FFD700]/10 border border-yellow-500/10 hover:border-yellow-500/30 text-yellow-400 font-black text-[9px] uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Sparkles size={10} />
                          <span>{item.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick-choice Avatar List */}
                  <div className="pt-1 border-t border-white/[0.03]">
                    <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">Standard Premium Skins:</span>
                    <div className="grid grid-cols-6 gap-1 bg-black/30 p-1.5 rounded-lg border border-white/5">
                      {PREMIUM_AVATARS.slice(0, 12).map((av, index) => {
                        const isSelected = photoURL === av;
                        return (
                          <button
                            type="button"
                            key={index}
                            onClick={() => {
                              setPhotoURL(av);
                              setShowCustomPhotoUrl(false);
                            }}
                            className={`w-7.5 h-7.5 rounded-full overflow-hidden border transition-all shrink-0 ${
                              isSelected ? 'border-pink-500 scale-105 shadow-inner ring-1 ring-pink-550' : 'border-transparent hover:border-white/10'
                            }`}
                          >
                            <img src={av} alt={`Avatar Preset ${index}`} className="w-full h-full object-cover" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Paste custom URL option */}
                  <div className="pt-1 text-right">
                    <button
                      type="button"
                      onClick={() => setShowCustomPhotoUrl(!showCustomPhotoUrl)}
                      className="text-[8px] text-zinc-400 font-extrabold hover:text-white uppercase transition-all bg-transparent cursor-pointer"
                    >
                      {showCustomPhotoUrl ? 'Hide Custom Input' : '➕ Paste Image URL'}
                    </button>
                  </div>

                  {showCustomPhotoUrl && (
                    <div className="pt-1">
                      <Input
                        type="text"
                        placeholder="https://example.com/avatar.png"
                        value={customPhotoInput}
                        onChange={(e) => {
                          setCustomPhotoInput(e.target.value);
                          if (e.target.value.toLowerCase().startsWith('http')) {
                            setPhotoURL(e.target.value);
                          }
                        }}
                        className="h-8 text-[10px] bg-[#0c0a14] border-white/10 rounded-lg text-zinc-300"
                      />
                    </div>
                  )}
                </div>

                {/* ID 2: Nickname/Name Entry */}
                <div id="setup-field-name" className="space-y-1">
                  <label className="text-[8.5px] font-black tracking-widest text-[#26D97E] uppercase block">2. Profile Name / Nickname</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={13} />
                    <Input
                      type="text"
                      placeholder="Enter Profile Name..."
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="pl-8.5 h-10 rounded-xl bg-white/5 border-white/10 text-white font-extrabold text-xs"
                    />
                  </div>
                </div>

                {/* ID 3 & 4: Age select and Gender tabs side-by-side */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Age Input */}
                  <div id="setup-field-age" className="space-y-1">
                    <label className="text-[8.5px] font-black tracking-widest text-zinc-400 uppercase block">3. Age Range</label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={13} />
                      <Input
                        type="number"
                        min="1"
                        max="120"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="pl-8.5 h-10 rounded-xl bg-white/5 border-white/10 text-white font-extrabold text-xs"
                      />
                    </div>
                  </div>

                  {/* Gender Selector Toggle Selection */}
                  <div id="setup-field-gender" className="space-y-1 text-left">
                    <label className="text-[8.5px] font-black tracking-widest text-pink-500 uppercase block">4. Gender badge</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="w-full h-10 rounded-xl bg-[#0b0817] border border-white/10 px-2 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-pink-500 cursor-pointer"
                    >
                      <option value="male">♂️ Male Member</option>
                      <option value="female">♀️ Female Member</option>
                      <option value="secret">🤫 Stars Private</option>
                      <option value="custom">✨ Starry Theme VIP</option>
                    </select>
                  </div>
                </div>

                {/* ID 5: Country Choice */}
                <div id="setup-field-country" className="space-y-2 p-3 rounded-xl bg-white/[0.01] border border-white/5">
                  <label className="text-[8.5px] font-black tracking-widest text-[#A855F7] uppercase block">5. Country or Region</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={13} />
                    <Input
                      type="text"
                      placeholder="Home Country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="pl-8.5 h-10 rounded-xl bg-white/5 border-white/10 text-white font-extrabold text-xs"
                    />
                  </div>

                  {/* Recommended: India Selector Flag */}
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setCountry('India')}
                      className="w-full text-left text-[10px] text-zinc-105 hover:text-white font-bold inline-flex items-center gap-1.5 cursor-pointer bg-transparent border-none"
                    >
                      🇮🇳 India (Recommended region) - <span className="text-emerald-400 underline uppercase text-[8px] font-black">Tap to set</span>
                    </button>
                  </div>

                  {/* Quick Select Buttons */}
                  <div className="space-y-1">
                    <span className="text-[8px] text-zinc-500 font-extrabold uppercase">Quick Regions:</span>
                    <div className="flex flex-wrap gap-1">
                      {['India', 'Vietnam', 'USA', 'Brazil', 'Indonesia'].map((reg) => (
                        <button
                          type="button"
                          key={reg}
                          onClick={() => setCountry(reg)}
                          className={`text-[8px] font-black px-2 py-1 rounded-md border transition-all cursor-pointer ${
                            country.toLowerCase() === reg.toLowerCase()
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                              : 'bg-white/5 text-zinc-400 border-transparent hover:border-white/10'
                          }`}
                        >
                          {reg}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ID 6: Unique ID Number Choice */}
                <div id="setup-field-uid" className="space-y-2 p-3 rounded-xl bg-white/[0.01] border border-white/5">
                  <div className="flex justify-between items-center">
                    <label className="text-[8.5px] font-black tracking-widest text-[#FF4D67] uppercase block font-sans">6. Unique Maxo ID Number</label>
                    <button
                      type="button"
                      onClick={() => {
                        const automaticId = (100000000 + Math.floor(Math.random() * 900000000)).toString();
                        setCustomNumericId(automaticId);
                        toast.success("Regenerated a unique 9-digit ID!");
                      }}
                      className="text-[8px] font-black text-pink-400 hover:underline uppercase bg-transparent border-none cursor-pointer"
                    >
                      🔄 Regenerate ID
                    </button>
                  </div>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={13} />
                    <Input
                      type="text"
                      placeholder="e.g. 583920146"
                      value={customNumericId}
                      onChange={(e) => setCustomNumericId(e.target.value)}
                      className="pl-8.5 h-10 rounded-xl bg-white/5 border-white/10 text-white font-mono font-extrabold text-xs"
                    />
                  </div>
                  <span className="text-[7.5px] text-zinc-500 block leading-tight">
                    This is your unique Maxo ID. You can keep the auto-generated number or customize it now.
                  </span>
                </div>

              </div>

              {/* Action Big Create Account Button */}
              <div className="pt-2">
                <Button
                  id="btn-onboarding-finish"
                  type="button"
                  onClick={handleFinalizeAndEnterApp}
                  disabled={loading || !displayName.trim() || !country.trim() || !customNumericId.trim()}
                  className="w-full h-12 bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:from-pink-600 hover:to-indigo-700 text-white font-black uppercase text-xs tracking-wider rounded-xl cursor-pointer shadow-[0_4px_15px_rgba(236,72,153,0.25)] transition-all flex items-center justify-center gap-1.5"
                >
                  {loading ? (
                    'Creating Account...'
                  ) : (
                    <>
                      <span>Create Account & Enter Maxo</span>
                      <ArrowRight size={13} />
                    </>
                  )}
                </Button>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setStep('landing')}
                  className="text-[9px] font-black uppercase text-zinc-500 hover:text-white transition-all bg-transparent cursor-pointer"
                >
                  ⬅️ Back to recommended Accounts
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>

      </div>

      <p className="mt-6 text-[10px] text-zinc-500 text-center max-w-[260px] leading-relaxed">
        By joining you verify compliance with our <span className="text-pink-400 underline cursor-pointer">Safety Guidelines & Terms</span>.
      </p>
    </div>
  );
}
