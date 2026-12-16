"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Clock, CreditCard, Activity, Flame, Dumbbell, Receipt } from "lucide-react";
import QRCode from "qrcode";
import SafeImage from "@/components/ui/SafeImage";

interface Member {
  _id: string;
  fullName: string;
  name?: string;
  phoneNumber: string;
  email?: string;
  membershipStatus: "Active" | "Expiring Soon" | "Expired" | "Suspended" | "Pending";
  membershipExpiry: string;
  remainingAmount: number;
  joinDate: string;
}

interface AttendanceLog {
  _id: string;
  date: string;
  time: string;
  status: string;
  createdAt: string;
}

interface PaymentLog {
  _id: string;
  amount: number;
  date: string;
  invoiceId: string;
  status: string;
}

function computeStreak(logs: AttendanceLog[]): number {
  if (logs.length === 0) return 0;
  const uniqueDates = Array.from(new Set(logs.map((l) => l.date))).sort((a, b) =>
    b.localeCompare(a)
  );
  if (uniqueDates.length === 0) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i - 1] + "T00:00:00Z");
    const curr = new Date(uniqueDates[i] + "T00:00:00Z");
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / (1000 * 3600 * 24));
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export default function MemberDashboard() {
  const [member, setMember] = useState<Member | null>(null);
  const [attendance, setAttendance] = useState<AttendanceLog[]>([]);
  const [payments, setPayments] = useState<PaymentLog[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const profileRes = await fetch("/api/member/profile");
      const profileData = await profileRes.json();
      if (profileData.success && profileData.data?.member) {
        const m = profileData.data.member;
        setMember(m);

        // Generate local QR code cleanly without depending on external image servers
        try {
          const qr = await QRCode.toDataURL(m._id, {
            width: 240,
            margin: 1,
            color: { dark: "#0B0F19", light: "#FFFFFF" },
          });
          setQrDataUrl(qr);
        } catch (qrErr) {
          console.error("Failed to generate local QR:", qrErr);
        }

        const [attRes, payRes] = await Promise.all([
          fetch("/api/attendance/my-history"),
          fetch(`/api/payments/${m._id}`),
        ]);

        const attData = await attRes.json();
        if (attData.success && attData.data?.history) {
          setAttendance(attData.data.history);
        }

        const payData = await payRes.json();
        if (payData.success && payData.data?.payments) {
          setPayments(payData.data.payments);
        }
      }
    } catch (error) {
      console.error("Failed to load member dashboard", error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysRemaining = (expiryDateStr?: string) => {
    if (!expiryDateStr) return 0;
    const expiry = new Date(expiryDateStr);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Loading your fitness portfolio...</p>
      </div>
    );
  }

  const daysRemaining = getDaysRemaining(member?.membershipExpiry);
  const totalVisits = attendance.length;
  const lastVisit = attendance[0];
  const streak = computeStreak(attendance);
  const displayName = member ? (member.fullName || member.name || "Champion").split(" ")[0] : "Champion";

  return (
    <div className="space-y-8 pb-10">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">
            Welcome back, <span className="text-primary text-gradient">{displayName}!</span>
          </h1>
          <p className="text-muted-foreground text-sm sm:text-lg">
            Ready to crush your workout goals today?
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-3 bg-white/5 border border-white/10 px-5 py-3 rounded-2xl glass-panel self-start md:self-auto"
        >
          <div className="w-11 h-11 rounded-full bg-primary/20 flex items-center justify-center neon-glow shrink-0">
            <Flame className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-xs sm:text-sm text-muted-foreground">Current Streak</p>
            <p className="text-lg sm:text-xl font-bold text-white">
              {streak} {streak === 1 ? "Day" : "Days"}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Key Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Membership Status"
          value={member ? member.membershipStatus : "Inactive"}
          subtitle={daysRemaining > 0 ? `Expires in ${daysRemaining} days` : "Expired / Expiring"}
          icon={<Activity className="w-6 h-6 text-emerald-400" />}
          delay={0.1}
          glowColor="rgba(16, 185, 129, 0.2)"
        />
        <StatCard
          title="Pending Dues"
          value={member ? `₹${member.remainingAmount.toLocaleString()}` : "₹0"}
          subtitle={member && member.remainingAmount > 0 ? "Outstanding balance" : "All caught up!"}
          icon={<CreditCard className="w-6 h-6 text-primary" />}
          delay={0.2}
          glowColor="rgba(0, 255, 178, 0.2)"
        />
        <StatCard
          title="Total Visits"
          value={totalVisits.toString()}
          subtitle="Lifetime workout logs"
          icon={<CalendarDays className="w-6 h-6 text-blue-500" />}
          delay={0.3}
          glowColor="rgba(59, 130, 246, 0.2)"
        />
        <StatCard
          title="Last Gym Visit"
          value={
            lastVisit
              ? new Date(lastVisit.date + "T00:00:00").toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                })
              : "Never"
          }
          subtitle={lastVisit ? `Checked in at ${lastVisit.time}` : "No workouts logged"}
          icon={<Clock className="w-6 h-6 text-purple-500" />}
          delay={0.4}
          glowColor="rgba(168, 85, 247, 0.2)"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Quick Actions / Today's Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 glass-panel rounded-3xl p-5 sm:p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white">Recommended for You</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="group relative overflow-hidden rounded-2xl aspect-[4/3] cursor-pointer border border-white/10 bg-black/50">
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
              <SafeImage
                src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1470&auto=format&fit=crop"
                fallbackSrc="/images/owner/owner_posing.webp"
                alt="Full Body Power"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute bottom-0 left-0 p-5 z-20">
                <span className="px-3 py-1 bg-primary/20 text-primary text-xs font-bold rounded-full mb-2 inline-block backdrop-blur-md border border-primary/30">
                  Strength
                </span>
                <h3 className="text-lg font-bold text-white mb-1">Full Body Power</h3>
                <p className="text-sm text-gray-300 flex items-center gap-2">
                  <Clock className="w-3 h-3" /> 45 mins • Advanced
                </p>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-2xl aspect-[4/3] cursor-pointer border border-white/10 bg-black/50">
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
              <SafeImage
                src="https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=1470&auto=format&fit=crop"
                fallbackSrc="/images/gym/coach_stairs.webp"
                alt="HIIT Fat Burn"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute bottom-0 left-0 p-5 z-20">
                <span className="px-3 py-1 bg-secondary/20 text-secondary text-xs font-bold rounded-full mb-2 inline-block backdrop-blur-md border border-secondary/30">
                  Cardio
                </span>
                <h3 className="text-lg font-bold text-white mb-1">HIIT Fat Burn</h3>
                <p className="text-sm text-gray-300 flex items-center gap-2">
                  <Clock className="w-3 h-3" /> 30 mins • Intermediate
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Gym Pass & Recent Activity */}
        <div className="space-y-6 sm:space-y-8 lg:col-span-1">
          {/* Gym Pass QR Code */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col items-center justify-center text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-red-500/10 to-transparent opacity-50 pointer-events-none" />
            <h2 className="text-xl font-bold text-white mb-2 relative z-10">Your Gym Pass</h2>
            <p className="text-xs text-muted-foreground mb-4 relative z-10">
              Scan at the reception to check-in
            </p>

            <div className="relative p-3 bg-white rounded-2xl flex items-center justify-center mb-4 z-10 w-40 h-40 sm:w-44 sm:h-44 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Gym Pass QR Code"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-xs text-slate-500 font-semibold">Generating QR...</div>
              )}
            </div>

            <div className="text-xs font-mono text-gray-400 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg z-10 max-w-full truncate">
              ID: {member?._id}
            </div>
          </motion.div>

          {/* Recent Activity Log */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-panel rounded-3xl p-6 border border-white/10 flex flex-col h-[380px] sm:h-[400px]"
          >
            <h2 className="text-xl font-bold text-white mb-6">Recent Activity</h2>

            <div className="flex-1 overflow-y-auto space-y-6 pr-1 custom-scrollbar">
              {attendance.length === 0 && payments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                  <Dumbbell className="w-8 h-8 text-muted-foreground/30" />
                  <p className="text-xs text-muted-foreground">
                    No recent fitness or payment activity logged
                  </p>
                </div>
              ) : (
                [
                  ...attendance.map((log) => ({
                    type: "checkin",
                    title: "Gym Check-In",
                    subtitle: `Status: ${log.status} • ${log.time}`,
                    date: new Date(log.createdAt || `${log.date}T${log.time}`),
                    icon: <Activity className="w-4 h-4 text-emerald-400" />,
                  })),
                  ...payments.map((p) => ({
                    type: "payment",
                    title: `Payment: ₹${p.amount.toLocaleString()}`,
                    subtitle: `Invoice: ${p.invoiceId}`,
                    date: new Date(p.date),
                    icon: <Receipt className="w-4 h-4 text-purple-400" />,
                  })),
                ]
                  .sort((a, b) => b.date.getTime() - a.date.getTime())
                  .slice(0, 6)
                  .map((activity, i, arr) => (
                    <div key={i} className="flex gap-4 relative">
                      {i !== arr.length - 1 && (
                        <div className="absolute left-[19px] top-8 bottom-[-16px] w-0.5 bg-white/10"></div>
                      )}
                      <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 z-10">
                        {activity.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-white truncate">{activity.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{activity.subtitle}</p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">
                          {isNaN(activity.date.getTime())
                            ? "Recent"
                            : activity.date.toLocaleString([], {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, delay, glowColor }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass-panel rounded-3xl p-5 sm:p-6 border border-white/10 relative overflow-hidden group hover:border-primary/50 transition-colors duration-500"
    >
      <div
        className="absolute -right-10 -top-10 w-32 h-32 rounded-full blur-[50px] opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{ backgroundColor: glowColor }}
      />

      <div className="flex justify-between items-start gap-3 relative z-10">
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs sm:text-sm font-medium mb-1">{title}</p>
          <h3 className="text-xl sm:text-2xl font-black text-white mb-1 tracking-tight truncate">{value}</h3>
          <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
        </div>
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
          {icon}
        </div>
      </div>
    </motion.div>
  );
}
