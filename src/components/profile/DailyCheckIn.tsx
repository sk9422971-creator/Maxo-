import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Check, Flame, Trophy, Coins, Calendar, Gift, X } from 'lucide-react';
import { doc, getDoc, updateDoc, increment, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/types';
import { toast } from 'sonner';

interface DailyCheckInProps {
  profile: UserProfile;
  onClose: () => void;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
}

const WEEK_REWARDS = [
  { day: 1, coins: 50, xp: 20, item: null, title: 'Starter Spark' },
  { day: 2, coins: 100, xp: 40, item: null, title: 'Vibe Boost' },
  { day: 3, coins: 150, xp: 60, item: null, title: 'Voice Echo' },
  { day: 4, coins: 200, xp: 80, item: null, title: 'Acoustic Box' },
  { day: 5, coins: 300, xp: 100, item: null, title: 'Neon Pulse' },
  { day: 6, coins: 450, xp: 150, item: null, title: 'Starlight Key' },
  { day: 7, coins: 800, xp: 300, item: 'frame_neon', title: 'Grand Noble Crown' },
];

export default function DailyCheckIn({ profile, onClose, onUpdateProfile }: DailyCheckInProps) {
  const [claiming, setClaiming] = useState(false);
  const [successReward, setSuccessReward] = useState<{ coins: number; xp: number; itemName?: string } | null>(null);

  const currentStreak = profile.dailyLoginStreak ?? 0;
  const lastCheckIn = profile.lastCheckInDate;
  const todayStr = new Date().toISOString().split('T')[0];
  const hasCheckedInToday = lastCheckIn === todayStr;

  // Next claimable day: if checked in today, it's (streak % 7). If not, streak % 7 + 1.
  const nextClaimDay = hasCheckedInToday 
    ? (currentStreak === 0 ? 1 : ((currentStreak - 1) % 7) + 1)
    : (currentStreak % 7) + 1;

  const handleClaim = async () => {
    if (hasCheckedInToday) {
      toast.info('You have already claimed today\'s rewards! Come back tomorrow for your next streak bonus. 🔥');
      return;
    }

    setClaiming(true);
    try {
      const activeReward = WEEK_REWARDS[nextClaimDay - 1];
      const newStreak = currentStreak + 1;
      
      let newCoins = (profile.coins ?? 0) + activeReward.coins;
      let newXp = (profile.experience ?? 0) + activeReward.xp;
      let newLevel = profile.level ?? 1;
      let xpNeeded = newLevel * 150;

      // Level upping logic
      let levelUpOccurred = false;
      while (newXp >= xpNeeded) {
        newXp -= xpNeeded;
        newLevel += 1;
        xpNeeded = newLevel * 150;
        levelUpOccurred = true;
      }

      const updates: any = {
        coins: newCoins,
        experience: newXp,
        level: newLevel,
        dailyLoginStreak: newStreak,
        lastCheckInDate: todayStr,
      };

      // If day 7 grand reward, unlock frame
      if (activeReward.item) {
        updates.badges = [...(profile.badges || []), 'frame_neon'];
      }

      await updateDoc(doc(db, 'users', profile.uid), updates);
      
      onUpdateProfile(updates);

      if (levelUpOccurred) {
        toast.success(`🎉 LEVEL UP! You reached Level ${newLevel}! ✨`);
      }

      setSuccessReward({
        coins: activeReward.coins,
        xp: activeReward.xp,
        itemName: activeReward.item ? 'Neon Frame Border' : undefined
      });

      toast.success(`Claimed Day ${nextClaimDay} daily reward! +${activeReward.coins} Coins & +${activeReward.xp} XP`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to claim rewards. Please check your network connection.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="relative w-full max-w-md bg-gradient-to-b from-[#130E26] via-[#100D1F] to-[#0A0714] border border-[#A855F7]/30 rounded-[32px] overflow-hidden shadow-[0_0_50px_rgba(168,85,247,0.15)] p-6"
      >
        {/* Background Glowing Lines */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          type="button"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="text-center space-y-2 mt-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#A855F7]/10 border border-[#A855F7]/20 rounded-full">
            <Flame className="w-4 h-4 text-[#A855F7] animate-pulse" />
            <span className="text-[10px] font-black uppercase text-purple-300 tracking-wider">
              {currentStreak} Day Flame Streak
            </span>
          </div>
          <h3 className="text-lg font-black tracking-tight text-white leading-tight">
            DAILY LOGIN PORTAL
          </h3>
          <p className="text-xs text-zinc-400">
            Keep the spark alive! Secure rare items and boosters daily.
          </p>
        </div>

        {/* 7-Day Grid */}
        <div className="grid grid-cols-4 gap-2 mt-6">
          {WEEK_REWARDS.map((rew) => {
            const isCompleted = currentStreak >= rew.day && (rew.day < nextClaimDay || hasCheckedInToday);
            const isCurrent = rew.day === nextClaimDay && !hasCheckedInToday;
            const isSpecial = rew.day === 7;

            return (
              <div 
                key={rew.day}
                className={`relative flex flex-col items-center justify-between p-2.5 rounded-2xl border transition-all duration-300 ${isSpecial ? 'col-span-2' : ''} ${
                  isCompleted 
                    ? 'bg-purple-950/20 border-emerald-500/20 shadow-[inset_0_0_12px_rgba(16,185,129,0.06)]' 
                    : isCurrent 
                      ? 'bg-gradient-to-b from-[#A855F7]/20 to-purple-950/20 border-[#A855F7]/50 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                      : 'bg-zinc-950/40 border-white/5'
                }`}
              >
                <span className={`text-[9px] font-black tracking-widest uppercase ${isCurrent ? 'text-[#A855F7]' : isCompleted ? 'text-emerald-400' : 'text-zinc-550'}`}>
                  DAY {rew.day}
                </span>

                <div className="my-2.5">
                  {isCompleted ? (
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <Check className="w-4.5 h-4.5 stroke-[3]" />
                    </div>
                  ) : isSpecial ? (
                    <div className="flex gap-1.5 items-center">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 relative">
                        <Gift className="w-5 h-5 animate-bounce" />
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
                      </div>
                      <Coins className="w-4 h-4 text-amber-400" />
                    </div>
                  ) : (
                    <Coins className={`w-6 h-6 ${isCurrent ? 'text-[#A855F7] animate-pulse' : 'text-zinc-600'}`} />
                  )}
                </div>

                <div className="text-center">
                  <span className={`text-[10px] font-bold block ${isCompleted ? 'text-zinc-500 line-through' : 'text-white'}`}>
                    +{rew.coins} XP
                  </span>
                  <span className="text-[8px] text-zinc-400">
                    +{rew.xp} EP
                  </span>
                </div>

                {isCurrent && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500 block"></span>
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Claim Buttons */}
        <div className="mt-6 flex flex-col gap-2">
          {hasCheckedInToday ? (
            <div className="w-full text-center py-3 bg-zinc-900/60 rounded-2xl border border-white/5 text-[11px] font-black uppercase text-zinc-500 tracking-wider">
              CLAIMED TODAY • COME BACK IN 24HRS!
            </div>
          ) : (
            <button
              onClick={handleClaim}
              disabled={claiming}
              className="w-full py-3 rounded-2xl text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-[#A855F7] via-[#D946EF] to-[#8B5CF6] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer text-white shadow-lg shadow-purple-500/10 flex items-center justify-center gap-1.5"
              type="button"
            >
              {claiming ? (
                <div className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-white" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> CLAIM DAY {nextClaimDay} MULTIPLIERS
                </>
              )}
            </button>
          )}
          
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl text-[9px] font-black uppercase tracking-widest text-[#A855F7] hover:bg-purple-500/5 hover:text-white transition-colors cursor-pointer border border-[#A855F7]/10"
            type="button"
          >
            DISMISS MATRIX
          </button>
        </div>

        {/* Success Modal Overlay */}
        <AnimatePresence>
          {successReward && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 bg-[#0A0714] flex flex-col items-center justify-center p-6 text-center space-y-4 z-20"
            >
              <div className="w-16 h-16 bg-gradient-to-tr from-[#A855F7] to-pink-500 rounded-full flex items-center justify-center text-white text-3xl shadow-[0_0_30px_rgba(168,85,247,0.4)] animate-pulse">
                🏆
              </div>
              <div>
                <span className="text-[9px] font-black tracking-widest text-emerald-400 uppercase">TRANSACTION SIGNED</span>
                <h4 className="text-base font-black text-white mt-1 uppercase">ORBITAL REWARDS UNLOCKED!</h4>
                <p className="text-[11px] text-zinc-400 mt-2 max-w-[250px] mx-auto">
                  You secured <span className="text-amber-400 font-extrabold">+{successReward.coins} Gold Coins</span>, <span className="text-purple-400 font-extrabold">+{successReward.xp} User XP</span>
                  {successReward.itemName && (
                    <> and the <span className="text-pink-400 font-extrabold">{successReward.itemName}</span></>
                  )}.
                </p>
              </div>
              <button
                onClick={() => {
                  setSuccessReward(null);
                  onClose();
                }}
                className="px-6 py-2.5 bg-[#A855F7]/20 border border-[#A855F7]/40 rounded-xl text-[10px] font-black uppercase tracking-widest text-purple-300 hover:bg-[#A855F7]/30 transition-colors"
                type="button"
              >
                PROCEED TO THE PORTAL
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
