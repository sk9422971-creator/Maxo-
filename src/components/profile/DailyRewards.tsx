import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Check, Flame, Trophy, Coins, Calendar, Gift, X, Star, CalendarDays, CoinsIcon } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserProfile } from '@/types';
import { toast } from 'sonner';

interface DailyRewardsProps {
  profile: UserProfile;
  onClose: () => void;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
}

const REWARDS_PLAN = [
  { day: 1, coins: 50, title: 'Day 1 Spark', desc: 'Kickstart your adventure!' },
  { day: 2, coins: 100, title: 'Day 2 Amplify', desc: 'Echo your audio presence.' },
  { day: 3, coins: 180, title: 'Day 3 Premium', desc: 'Step up with patrons.' },
  { day: 4, coins: 250, title: 'Day 4 Sonic', desc: 'Acoustic booster pack.' },
  { day: 5, coins: 350, title: 'Day 5 Royale', desc: 'Nobility tier of speech.' },
  { day: 6, coins: 500, title: 'Day 6 Astral', desc: 'Starlight cosmos blessing.' },
  { day: 7, coins: 1200, title: 'Day 7 Sovereign Grand', desc: 'Ultimate Voice patron crown!' },
];

export default function DailyRewards({ profile, onClose, onUpdateProfile }: DailyRewardsProps) {
  const [claiming, setClaiming] = useState(false);
  const [celebrationReward, setCelebrationReward] = useState<number | null>(null);

  // Elegant local ISO formatting that is safe across timezones
  const getLocalDateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = getLocalDateString(new Date());
  
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = getLocalDateString(yesterdayDate);

  const lastCheckIn = profile.lastCheckInDate || '';
  const currentStreak = profile.dailyLoginStreak ?? 0;

  // Determine current active status
  const hasClaimedToday = lastCheckIn === todayStr;
  
  // Calculate if the streak is healthy (either today check-in or yesterday check-in)
  const isStreakActive = lastCheckIn === todayStr || lastCheckIn === yesterdayStr;
  
  // Active streak shown to user (falls down to 0 if they missed a day!)
  const displayStreak = isStreakActive ? currentStreak : 0;

  // Next claimable consecutive day index (1-based, loops over 7)
  let nextClaimDay = 1;
  if (isStreakActive) {
    if (hasClaimedToday) {
      nextClaimDay = ((currentStreak - 1) % 7) + 1;
    } else {
      nextClaimDay = (currentStreak % 7) + 1;
    }
  } else {
    // Streak broken or never initiated
    nextClaimDay = 1;
  }

  const handleClaimReward = async () => {
    if (hasClaimedToday) {
      toast.info('You have already claimed today\'s consecutive attendance reward! Come back tomorrow. 💎');
      return;
    }

    setClaiming(true);
    try {
      const activeReward = REWARDS_PLAN[nextClaimDay - 1];
      const rewardCoins = activeReward.coins;

      // Consecutive streak logic:
      // If was active yesterday, increment streak. Otherwise, reset/start streak at 1.
      const newStreak = lastCheckIn === yesterdayStr ? currentStreak + 1 : 1;

      // Award premium user XP so check-in contributes to profile levels as well
      const gainedXp = Math.min(200, 20 + nextClaimDay * 15);
      let newCoins = (profile.coins ?? 0) + rewardCoins;
      let newXp = (profile.experience ?? 0) + gainedXp;
      let newLevel = profile.level ?? 1;
      let xpNeeded = newLevel * 150;

      let levelUpOccurred = false;
      while (newXp >= xpNeeded) {
        newXp -= xpNeeded;
        newLevel += 1;
        xpNeeded = newLevel * 150;
        levelUpOccurred = true;
      }

      const updates: Partial<UserProfile> = {
        coins: newCoins,
        experience: newXp,
        level: newLevel,
        dailyLoginStreak: newStreak,
        lastCheckInDate: todayStr,
      };

      // Add a cool starlight badge on full 7-day streak completion
      if (newStreak % 7 === 0) {
        const currentBadges = profile.badges || [];
        if (!currentBadges.includes('streak_star_noble')) {
          updates.badges = [...currentBadges, 'streak_star_noble'];
        }
      }

      const mergedProfile = { ...profile, ...updates };
      localStorage.setItem(`profile_${profile.uid}`, JSON.stringify(mergedProfile));
      localStorage.setItem('maxo_mock_user', JSON.stringify({ ...JSON.parse(localStorage.getItem('maxo_mock_user') || '{}'), ...updates }));

      await updateDoc(doc(db, 'users', profile.uid), updates).catch(err => {
        console.warn("Firestore update postponed / offline, but local profile claims saved instantly:", err);
      });

      onUpdateProfile(updates);
      window.dispatchEvent(new Event('storage'));

      if (levelUpOccurred) {
        toast.success(`🎉 LEVEL UP! You reached Level ${newLevel}! ✨`);
      }

      setCelebrationReward(rewardCoins);
      toast.success(`Day ${nextClaimDay} Rewards Activated! +${rewardCoins} Coins & +${gainedXp} XP added!`);
    } catch (e) {
      console.error('Check-in claiming error:', e);
      toast.error('Failed to update ledger on current network status. Try again.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
    >
      <motion.div 
        initial={{ scale: 0.92, y: 15 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 15 }}
        className="relative w-full max-w-lg bg-gradient-to-b from-[#140F2D] via-[#100D1F] to-[#08060F] border border-[#FFD700]/15 rounded-[36px] overflow-hidden shadow-[0_0_60px_rgba(251,191,36,0.12)] p-6 font-sans select-none"
      >
        {/* Animated Background Highlights */}
        <div className="absolute top-0 left-1/4 w-32 h-32 bg-[#FFD700]/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-36 h-36 bg-[#A855F7]/5 rounded-full blur-3xl pointer-events-none" />

        {/* Close trigger */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white"
          type="button"
        >
          <X size={16} />
        </button>

        {/* Header Segment */}
        <div className="text-center space-y-2 mt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-yellow-400/10 border border-yellow-400/20 rounded-full text-yellow-400">
            {displayStreak > 0 ? (
              <Flame className="w-4 h-4 text-orange-400 animate-pulse fill-orange-400/20" />
            ) : (
              <CalendarDays className="w-4 h-4 text-yellow-400" />
            )}
            <span className="text-[10px] font-black uppercase tracking-wider">
              {displayStreak > 0 ? `${displayStreak} Day Streak 🔥` : 'No Active Streak'}
            </span>
          </div>

          <h3 className="text-xl font-black text-white italic tracking-tight uppercase">
            CONSECUTIVE ATTENDANCE SYSTEM
          </h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-normal">
            Check-in daily without missing a single day to ramp up multiplier coin rewards. Missing a day resets streak progress to day 1!
          </p>
        </div>

        {/* Warning Badge if Streak Reset */}
        {!isStreakActive && lastCheckIn !== '' && (
          <div className="mt-4 p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-center text-[10px] text-red-400 font-bold uppercase tracking-wide">
            ⚠️ Streak expired! Check-in today to rebuild your attendance flame streak!
          </div>
        )}

        {/* 7-Day Interactive Progress Cards */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mt-6">
          {REWARDS_PLAN.map((rew) => {
            // Determine display status of each day card
            const isClaimed = isStreakActive && (
              // If claimed today, then anything <= streak counts.
              // If not claimed today, anything < streak counts.
              hasClaimedToday ? rew.day <= ((currentStreak - 1) % 7) + 1 : rew.day < (currentStreak % 7) + 1
            );
            
            // Current target card that needs to be claimable today
            const isCurrent = !hasClaimedToday && rew.day === nextClaimDay;
            const isJackpot = rew.day === 7;

            return (
              <div 
                key={rew.day}
                className={`relative flex flex-col items-center justify-between p-3 rounded-2.5xl border transition-all duration-300 ${
                  isJackpot ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  isClaimed 
                    ? 'bg-emerald-950/15 border-emerald-500/20 shadow-[inset_0_0_12px_rgba(16,185,129,0.06)]' 
                    : isCurrent 
                      ? 'bg-gradient-to-b from-yellow-400/20 to-zinc-950/20 border-yellow-400/50 shadow-[0_0_15px_rgba(234,179,8,0.2)]'
                      : 'bg-[#121424] border-white/5 opacity-80'
                }`}
              >
                <span className={`text-[8px] font-black tracking-widest uppercase block ${isCurrent ? 'text-yellow-400' : isClaimed ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  DAY {rew.day}
                </span>

                <div className="my-3">
                  {isClaimed ? (
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                      <Check className="w-4.5 h-4.5 stroke-[3]" />
                    </div>
                  ) : isJackpot ? (
                    <div className="relative">
                      <Gift className={`w-7 h-7 text-yellow-400 ${isCurrent ? 'animate-bounce' : ''}`} />
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-pink-500 rounded-full animate-ping" />
                    </div>
                  ) : (
                    <CoinsIcon className={`w-5 h-5 ${isCurrent ? 'text-yellow-400 animate-pulse' : 'text-zinc-650'}`} />
                  )}
                </div>

                <div className="text-center font-mono">
                  <span className={`text-[10px] font-black block leading-none ${isClaimed ? 'text-zinc-550 line-through' : isCurrent ? 'text-yellow-400' : 'text-white'}`}>
                    +{rew.coins}
                  </span>
                  <span className="text-[7.5px] text-zinc-500 uppercase font-sans mt-0.5 block leading-none font-medium">coins</span>
                </div>

                {isCurrent && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-500"></span>
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* LUXURY LEVEL LIGHT STAR & XP PROGRESS */}
        <div className="mt-5 p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2.5">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5">
              <Star size={12} className="text-yellow-400 fill-yellow-400 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-wider text-yellow-400">Level Light Star Progress</span>
            </div>
            <span className="font-mono text-[10px] text-zinc-400 font-extrabold">
              Level {profile.level ?? 1} • {profile.experience ?? 0}/{ (profile.level ?? 1) * 150 } XP
            </span>
          </div>

          {/* Golden starry track representing progression stars */}
          <div className="flex items-center justify-between gap-1 bg-black/40 p-2.5 rounded-xl border border-white/5">
            {Array.from({ length: 5 }).map((_, i) => {
              const currentLvl = profile.level ?? 1;
              const curXp = profile.experience ?? 0;
              const threshold = currentLvl * 150;
              const percent = Math.min(100, Math.floor((curXp / threshold) * 100));
              const starThreshold = (i + 1) * 20; // 20% interval per star
              const isLit = percent >= starThreshold;

              return (
                <div 
                  key={i} 
                  className={`flex flex-col items-center gap-1 transition-all duration-300 ${isLit ? 'scale-110' : 'opacity-40'}`}
                >
                  <Star 
                    size={16} 
                    className={`stroke-[2.5] ${
                      isLit 
                        ? 'text-yellow-400 fill-yellow-400 drop-shadow-[0_0_10px_rgba(234,179,8,0.8)] animate-pulse' 
                        : 'text-zinc-600'
                    }`} 
                  />
                  <span className="text-[7px] font-mono text-zinc-500">{starThreshold}%</span>
                </div>
              );
            })}
          </div>

          {/* Quick interactive sub-booster */}
          <button
            type="button"
            onClick={() => {
              const currentLvl = profile.level ?? 1;
              const curXp = profile.experience ?? 0;
              const threshold = currentLvl * 150;
              const percent = Math.min(100, Math.floor((curXp / threshold) * 100));

              if (percent >= 100) {
                toast.success("Proceeding level up triggers! Attendance boosts your tier 🎙️⭐");
                return;
              }
              
              toast.info(`Vibe in rooms with mic active to gain experience & light up all 5 stars! Currently ${percent}% complete. 🎙️🌌`);
            }}
            className="w-full text-center py-1.5 rounded-xl bg-yellow-400/15 border border-yellow-400/25 text-[8.5px] font-black uppercase text-yellow-400 tracking-widest hover:bg-yellow-400/20 active:scale-95 transition-all"
          >
            BOOST WITH ACTIVE MICROPHONE (+2X SPEED)
          </button>
        </div>

        {/* Claim actions controls */}
        <div className="mt-6 space-y-3">
          {hasClaimedToday ? (
            <div className="w-full text-center py-3 bg-zinc-950/60 rounded-2xl border border-white/5 text-[10px] font-black uppercase text-zinc-550 tracking-wider">
              Rewards Acquired • Come Back Tomorrow! 🔥
            </div>
          ) : (
            <button
              onClick={handleClaimReward}
              disabled={claiming}
              className="w-full py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer text-black shadow-lg shadow-yellow-500/15 flex items-center justify-center gap-1.5"
              type="button"
            >
              {claiming ? (
                <div className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-black" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4 fill-black/10" /> SECURE DAY {nextClaimDay} REWARDS (+{REWARDS_PLAN[nextClaimDay - 1].coins} Coins)
                </>
              )}
            </button>
          )}

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-2xl text-[9px] font-black uppercase tracking-widest text-[#FFD700] hover:bg-yellow-500/5 transition-colors cursor-pointer border border-[#FFD700]/15"
              type="button"
            >
              DISMISS MATRIX
            </button>
          </div>
        </div>

        {/* Success Modal Overlay */}
        <AnimatePresence>
          {celebrationReward !== null && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 bg-[#0A0713] flex flex-col items-center justify-center p-6 text-center space-y-4 z-20"
            >
              <div className="w-20 h-20 bg-gradient-to-tr from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-black text-4xl shadow-[0_0_35px_rgba(234,179,8,0.35)] animate-pulse">
                🏆
              </div>
              <div>
                <span className="text-[9px] font-black tracking-widest text-emerald-400 uppercase tracking-widest">TRANSACTION SUCCESS</span>
                <h4 className="text-md font-black text-white mt-1 uppercase">Gold Coins Deposited!</h4>
                <p className="text-[11px] text-zinc-400 mt-2 max-w-[280px] mx-auto leading-relaxed">
                  Congratulations! You secure <span className="text-yellow-400 font-extrabold">+{celebrationReward} Gold Coins</span> into your active Royal Wallet balance! Stay consecutive to reach the grand day 7 multiplier!
                </p>
              </div>
              <button
                onClick={() => {
                  setCelebrationReward(null);
                  onClose();
                }}
                className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-black rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer font-sans"
                type="button"
              >
                PROCEED TO DISCOVER
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
