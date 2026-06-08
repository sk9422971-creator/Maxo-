import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingBag, CreditCard, Landmark, ArrowDownCircle, ArrowUpCircle, Crown, X, ShieldCheck, Mail, Receipt, CircleDollarSign } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/hooks/useAuth';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { toast } from 'sonner';
import React, { useState } from 'react';

export default function WalletPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [withdrawDiamonds, setWithdrawDiamonds] = useState(1000);
  const [paymentMethod, setPaymentMethod] = useState<'paypal' | 'bank' | 'stripe'>('paypal');
  const [accountDetail, setAccountDetail] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState<'form' | 'success'>('form');

  const plans = [
    { coins: 1000, price: '$0.99', badge: '' },
    { coins: 5500, price: '$4.99', badge: 'Popular' },
    { coins: 12000, price: '$9.99', badge: 'Value' },
    { coins: 65000, price: '$49.99', badge: 'Mega' },
  ];

  const handleRecharge = async (coinsToAdd: number, priceStr: string) => {
    if (!profile?.uid) {
      toast.error('Log in first to recharge your wallet!');
      return;
    }
    try {
      const userRef = doc(db, 'users', profile.uid);
      await updateDoc(userRef, {
        coins: (profile.coins || 0) + coinsToAdd
      });
      toast.success(`Purchase of ${priceStr} successful! Added ${coinsToAdd.toLocaleString()} Coins to your account. 🪙`);
    } catch (err) {
      console.error("Wallet recharge failed:", err);
      toast.error('Failed to process recharge');
    }
  };

  const handleExchange = async () => {
    if (!profile?.uid) return;
    const diamonds = profile.diamonds || 0;
    if (diamonds < 1000) {
      toast.error('Minimum amount to exchange is 1,000 Diamonds!');
      return;
    }
    try {
      const userRef = doc(db, 'users', profile.uid);
      await updateDoc(userRef, {
        diamonds: 0,
        coins: (profile.coins || 0) + Math.floor(diamonds * 1) // 1-to-1 conversation rate
      });
      toast.success(`Exchanged ${diamonds.toLocaleString()} Diamonds for ${diamonds.toLocaleString()} Coins! 🪙`);
    } catch (err) {
      console.error("Wallet diamond exchange failed:", err);
      toast.error('Failed to exchange diamonds');
    }
  };

  const handleWithdrawalSubmit = async () => {
    if (!profile?.uid) return;
    const availableDiamonds = profile.diamonds || 0;

    if (withdrawDiamonds < 1000) {
      toast.error('Minimum withdrawal is 1,000 Diamonds ($10 USD)!');
      return;
    }
    if (availableDiamonds < withdrawDiamonds) {
      toast.error(`Insufficient balance. You only have ${availableDiamonds.toLocaleString()} Diamonds.`);
      return;
    }
    if (!accountDetail.trim()) {
      toast.error(`Please provide your payout receiving details!`);
      return;
    }

    setWithdrawing(true);
    try {
      const userRef = doc(db, 'users', profile.uid);
      await updateDoc(userRef, {
        diamonds: availableDiamonds - withdrawDiamonds
      });

      setWithdrawStep('success');
      toast.success(`Withdrew ${withdrawDiamonds.toLocaleString()} Diamonds ($${(withdrawDiamonds / 100).toFixed(2)} USD) successfully!`);
    } catch (err) {
      console.error("Wallet withdraw error:", err);
      toast.error('Bank gateway rejected the voucher code transfer log.');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="py-6 space-y-8 pb-32 bg-bg-dark min-h-screen text-white select-none">
      <div className="flex flex-col items-center py-6">
        <h2 className="text-gray-500 text-sm uppercase tracking-widest mb-1 font-bold">Coin Balance</h2>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-black text-white">{(profile?.coins || 0).toLocaleString()}</span>
          <img src="https://cdn-icons-png.flaticon.com/512/11502/11502424.png" className="w-6 h-6" alt="coin" />
        </div>
        <p className="text-[10px] text-purple-400 font-extrabold uppercase tracking-widest mt-1.5 flex items-center gap-1">
          💎 Diamond Balance: {(profile?.diamonds || 0).toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 px-6">
        <Button 
          variant="outline" 
          onClick={() => {
            window.scrollTo({ top: 220, behavior: 'smooth' });
            toast.info('Select a top-up plan below to recharge coins!', { duration: 3000 });
          }}
          className="h-20 flex flex-col gap-1 border-white/5 bg-white/5 text-white hover:bg-white/10 rounded-2xl cursor-pointer"
        >
          <ArrowDownCircle size={20} className="text-emerald-400" />
          <span className="text-xs font-bold uppercase tracking-tighter">Recharge</span>
        </Button>
        <Button 
          variant="outline" 
          onClick={() => setIsWithdrawOpen(true)}
          className="h-20 flex flex-col gap-1 border-white/5 bg-white/5 text-white hover:bg-white/10 rounded-2xl cursor-pointer font-sans"
        >
          <ArrowUpCircle size={20} className="text-blue-400" />
          <span className="text-xs font-bold uppercase tracking-tighter">Withdraw</span>
        </Button>
      </div>

      <div className="space-y-4 px-6">
        <h3 className="font-black text-lg flex items-center gap-2 px-2 uppercase tracking-tight">
           <ShoppingBag size={18} className="text-blue-400" />
           Top Up Coins
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {plans.map((plan, i) => (
            <Card 
              key={i} 
              onClick={() => handleRecharge(plan.coins, plan.price)}
              className="bg-white/5 border-white/10 overflow-hidden hover:border-blue-500/50 transition-colors cursor-pointer rounded-3xl"
            >
              <CardContent className="p-6 text-center space-y-3 relative">
                {plan.badge && (
                  <div className="absolute top-0 right-0 bg-blue-500 text-[8px] font-black px-2 py-1 rounded-bl-xl uppercase tracking-tighter text-white">
                    {plan.badge}
                  </div>
                )}
                <div className="flex items-center justify-center gap-2">
                   <span className="font-black text-2xl text-white">{plan.coins.toLocaleString()}</span>
                   <img src="https://cdn-icons-png.flaticon.com/512/11502/11502424.png" className="w-5 h-5" alt="coin" />
                </div>
                <div className="bg-white text-black h-12 rounded-2xl flex items-center justify-center font-black text-sm active:scale-95 transition-transform hover:bg-gray-200">
                  {plan.price}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="px-6">
        <div className="bg-white/5 border border-white/5 p-6 rounded-[32px] space-y-4 shadow-xl">
          <div className="flex items-center gap-4">
             <Landmark size={24} className="text-blue-400" />
             <div className="flex-1">
               <p className="font-black text-white">Diamond Exchange</p>
               <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Rate: 1000 = 1,000 Coins</p>
             </div>
             <Button 
               size="sm" 
               onClick={handleExchange}
               className="bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full font-black px-4 cursor-pointer"
             >
               Exchange
             </Button>
          </div>
        </div>
      </div>

      {/* VIP Promo */}
      <div className="px-6 pb-12">
        <motion.div 
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/vip')}
          className="bg-white p-6 rounded-[36px] flex items-center justify-between cursor-pointer group shadow-2xl shadow-blue-500/10"
        >
          <div className="flex items-center gap-4">
             <div className="bg-black p-3 rounded-2xl">
                <Crown size={32} className="text-white" />
             </div>
             <div>
                <p className="text-xl font-black text-black leading-tight">Join VIP</p>
                <p className="text-[10px] font-bold text-black/40 uppercase tracking-widest">Exclusive Rewards</p>
             </div>
          </div>
          <div className="bg-black text-white px-6 py-2.5 rounded-full font-black text-sm group-hover:scale-105 transition-transform">
            View
          </div>
        </motion.div>
      </div>

      {/* WITHDRAWAL ENGINE COMPONENT MODAL */}
      <AnimatePresence>
        {isWithdrawOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.93, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.93, y: 20 }}
              className="bg-[#0f0a1d] border border-blue-500/25 rounded-[32px] w-full max-w-md p-6 overflow-hidden relative shadow-2xl relative font-sans"
            >
              <button 
                onClick={() => setIsWithdrawOpen(false)}
                className="absolute top-4 right-4 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white"
              >
                <X size={16} />
              </button>

              {/* Title Header */}
              <div className="text-center space-y-1 mb-6 mt-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[8.5px] font-extrabold text-blue-300 uppercase tracking-widest leading-none">
                  <CircleDollarSign size={11} className="text-blue-400" /> Host Cashout Portal
                </div>
                <h3 className="text-md font-black text-white uppercase italic tracking-tight">Withdraw Earnings</h3>
                <p className="text-[10px] text-zinc-400 font-medium">Turn diamonds received from audience gifts into actual cash!</p>
              </div>

              {withdrawStep === 'form' ? (
                <div className="space-y-5">
                  {/* Diamonds display and exchange info */}
                  <div className="bg-white/[0.03] border border-white/5 p-4 rounded-2xl flex items-center justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-extrabold text-zinc-400 tracking-wider">Your Balance</p>
                      <p className="text-xl font-black text-white mt-1">💎 {(profile?.diamonds || 0).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase font-extrabold text-blue-400 tracking-wider">US Dollar equivalent</p>
                      <p className="text-xl font-black text-emerald-400 mt-1">${((profile?.diamonds || 0)/100).toFixed(2)} USD</p>
                    </div>
                  </div>

                  {/* Cashout options slider */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Diamonds to Withdraw</label>
                    <input 
                      type="range"
                      min={1000}
                      max={Math.max(1000, profile?.diamonds || 0)}
                      step={500}
                      value={withdrawDiamonds}
                      onChange={(e) => setWithdrawDiamonds(Number(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <div className="flex justify-between items-center text-[9px] text-[#A78BFA] font-black uppercase tracking-tight">
                      <span>Min: 1,000 Diamonds</span>
                      <span>Convert: 💎 {withdrawDiamonds.toLocaleString()} ➔ ${(withdrawDiamonds/100).toFixed(2)} USD</span>
                    </div>
                  </div>

                  {/* Receiving Method Choice */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Transfer Method</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'paypal', label: 'PayPal', icon: Mail },
                        { id: 'stripe', label: 'Stripe', icon: CreditCard },
                        { id: 'bank', label: 'Local Bank', icon: Landmark }
                      ].map(method => (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setPaymentMethod(method.id as any)}
                          className={`py-2 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                            paymentMethod === method.id 
                              ? 'bg-blue-500/10 border-blue-500 text-blue-300' 
                              : 'bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10'
                          }`}
                        >
                          <method.icon size={14} />
                          <span className="text-[8px] font-black uppercase tracking-wider">{method.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Input receiver fields details */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                      {paymentMethod === 'paypal' ? 'PayPal Payout Email' : paymentMethod === 'stripe' ? 'Stripe Connected Account ID' : 'IBAN or Routing Bank Code'}
                    </label>
                    <input 
                      type="text"
                      value={accountDetail}
                      onChange={(e) => setAccountDetail(e.target.value)}
                      placeholder={paymentMethod === 'paypal' ? 'e.g. host_star101@payouts.com' : paymentMethod === 'stripe' ? 'e.g. acct_1Nf872...' : 'e.g. Routing / Account Details'}
                      className="w-full h-10 px-3 bg-white/5 border border-white/5 text-white placeholder-zinc-550 border-white/5 rounded-xl text-xs focus:border-blue-500 font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Proceed trigger */}
                  <Button
                    onClick={handleWithdrawalSubmit}
                    disabled={withdrawing || (profile?.diamonds || 0) < 1000}
                    className="w-full h-11 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg active:scale-98 transition-all"
                  >
                    {withdrawing ? 'Validating Transfer...' : `COMPUTE & WITHDRAW $${(withdrawDiamonds / 100).toFixed(2)} USD`}
                  </Button>
                </div>
              ) : (
                <div className="space-y-6 py-4 text-center">
                  <div className="w-16 h-16 bg-emerald-500/10 border-2 border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400 animate-pulse">
                    <ShieldCheck size={32} />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-black text-white uppercase italic">Cashout Vouchers Created!</h4>
                    <p className="text-[10px] text-zinc-400 leading-normal font-sans max-w-xs mx-auto">
                      Voucher ID <span className="font-mono text-[#A78BFA]">#TXN-VOICESTAR-{Math.floor(Math.random() * 900000 + 100000)}</span> submitted to central voice room networks. Funds represent PayPal settlement!
                    </p>
                  </div>

                  {/* Submission Steps Progress Timeline */}
                  <div className="bg-zinc-950/40 border border-white/5 rounded-2xl p-4 text-left space-y-3 font-sans">
                    <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5 pb-1">Real-time Settlement Timeline</p>
                    <div className="space-y-2">
                      <div className="flex items-start gap-2.5">
                        <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 text-[8px] flex items-center justify-center text-black font-black">✓</span>
                        <div>
                          <p className="text-[9px] font-black text-white leading-none">Diamond Deduct Completed</p>
                          <p className="text-[7.5px] text-zinc-500 font-medium">Successfully processed the withdrawal of 💎 {withdrawDiamonds.toLocaleString()} Diamonds.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-3.5 h-3.5 rounded-full bg-blue-500 text-[8px] flex items-center justify-center text-black font-black animate-pulse">⚙</span>
                        <div>
                          <p className="text-[9px] font-black text-white leading-none">Settlement processing queue</p>
                          <p className="text-[7.5px] text-zinc-500 font-medium">Funds route of ${(withdrawDiamonds/100).toFixed(2)} USD to: {accountDetail}.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-3.5 h-3.5 rounded-full bg-zinc-800 text-[8px] flex items-center justify-center text-zinc-500 font-black">⌚</span>
                        <div>
                          <p className="text-[9px] font-black text-zinc-500 leading-none">Complete & email receipt</p>
                          <p className="text-[7.5px] text-zinc-600 font-medium">Auto mail log receipt when bank system updates.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dismiss buttons */}
                  <Button
                    onClick={() => {
                      setIsWithdrawOpen(false);
                      setWithdrawStep('form');
                    }}
                    className="w-full h-10 bg-white/5 hover:bg-white/10 text-white border border-white/5 rounded-xl text-[9px] uppercase font-black tracking-widest"
                  >
                    CONTINUE WALLET
                  </Button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
