"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, AlertTriangle, ShieldCheck, History, X, Loader2 } from "lucide-react";

interface MemberRecord {
  _id: string;
  fullName: string;
  name?: string;
  joinDate: string;
  membershipExpiry: string;
  membershipStatus: "Active" | "Expiring Soon" | "Expired" | "Suspended" | "Pending";
  membershipDuration: number;
}

export default function MembershipsPage() {
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<"expiring" | "all">("expiring");
  const [renewMember, setRenewMember] = useState<MemberRecord | null>(null);
  const [renewMonths, setRenewMonths] = useState("3");
  const [renewFee, setRenewFee] = useState("");
  const [renewPaid, setRenewPaid] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/members?limit=200");
      const data = await res.json();
      if (data.success && data.data?.members) {
        setMembers(data.data.members);
        setNowMs(Date.now());
      }
    } catch (err) {
      console.error("Failed to fetch memberships:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const activeCount = members.filter((m) => m.membershipStatus === "Active").length;
  const expiringCount = members.filter((m) => m.membershipStatus === "Expiring Soon").length;
  const expiredCount = members.filter((m) => m.membershipStatus === "Expired").length;

  const displayedMembers =
    filterTab === "expiring"
      ? members.filter((m) => m.membershipStatus === "Expiring Soon" || m.membershipStatus === "Expired")
      : members.filter((m) => m.membershipStatus !== "Pending");

  const getProgressInfo = (joinDateStr: string, expiryStr: string, status: string) => {
    const start = new Date(joinDateStr).getTime();
    const end = new Date(expiryStr).getTime();
    const now = nowMs;
    const daysLeft = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    const total = Math.max(1, end - start);
    const pct = Math.min(100, Math.max(0, Math.round(((now - start) / total) * 100)));

    if (status === "Expired" || daysLeft < 0) {
      return { progress: 100, days: "Expired", color: "bg-destructive", textClass: "text-destructive" };
    }
    if (status === "Expiring Soon" || daysLeft <= 10) {
      return { progress: pct, days: `${daysLeft}d left`, color: "bg-warning", textClass: "text-warning" };
    }
    return { progress: pct, days: `${daysLeft}d left`, color: "bg-primary", textClass: "text-primary" };
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewMember) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/members/${renewMember._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          renewMonths: parseInt(renewMonths),
          renewFee: parseFloat(renewFee || "0"),
          renewPaid: parseFloat(renewPaid || "0"),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRenewMember(null);
        await fetchMembers();
      }
    } catch (err) {
      console.error("Failed to renew:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-5 sm:p-6 rounded-2xl border border-white/10 relative overflow-hidden"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/20">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Active Memberships</p>
              <h3 className="text-2xl font-bold text-white">{activeCount}</h3>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-panel p-5 sm:p-6 rounded-2xl border border-warning/20 bg-warning/5 relative overflow-hidden"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-warning/20">
              <AlertTriangle className="w-6 h-6 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Expiring Soon</p>
              <h3 className="text-2xl font-bold text-warning">{expiringCount}</h3>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-panel p-5 sm:p-6 rounded-2xl border border-destructive/20 bg-destructive/5 relative overflow-hidden"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-destructive/20">
              <History className="w-6 h-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Expired</p>
              <h3 className="text-2xl font-bold text-destructive">{expiredCount}</h3>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-panel rounded-2xl border border-white/10 flex flex-col overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/5">
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary shrink-0" />
            Membership Renewals & Expiry
          </h3>
          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => setFilterTab("expiring")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                filterTab === "expiring"
                  ? "bg-white/15 text-white"
                  : "bg-transparent text-muted-foreground hover:bg-white/5"
              }`}
            >
              Expiring / Expired
            </button>
            <button
              onClick={() => setFilterTab("all")}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                filterTab === "all"
                  ? "bg-white/15 text-white"
                  : "bg-transparent text-muted-foreground hover:bg-white/5"
              }`}
            >
              All Records
            </button>
          </div>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : displayedMembers.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No matching membership records found.
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="p-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Member</th>
                      <th className="p-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Join Date</th>
                      <th className="p-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Expiry Date</th>
                      <th className="p-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">Progress</th>
                      <th className="p-4 text-xs font-medium text-muted-foreground uppercase tracking-wider text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {displayedMembers.map((m) => {
                      const info = getProgressInfo(m.joinDate, m.membershipExpiry, m.membershipStatus);
                      return (
                        <tr key={m._id} className="hover:bg-white/5 transition-colors">
                          <td className="p-4">
                            <p className="text-sm font-bold text-white">{m.fullName || m.name}</p>
                          </td>
                          <td className="p-4 text-sm text-muted-foreground">
                            {new Date(m.joinDate).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-sm text-white font-medium">
                            {new Date(m.membershipExpiry).toLocaleDateString()}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden w-32">
                                <div className={`h-full ${info.color}`} style={{ width: `${info.progress}%` }} />
                              </div>
                              <span className={`text-xs font-medium ${info.textClass}`}>{info.days}</span>
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => {
                                setRenewMember(m);
                                setRenewMonths("3");
                                setRenewFee("");
                                setRenewPaid("");
                              }}
                              className="px-4 py-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-black transition-all text-sm font-medium cursor-pointer"
                            >
                              Renew
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Card View */}
              <div className="block md:hidden space-y-4">
                {displayedMembers.map((m) => {
                  const info = getProgressInfo(m.joinDate, m.membershipExpiry, m.membershipStatus);
                  return (
                    <div key={m._id} className="p-4 rounded-2xl border border-white/10 bg-white/5 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="font-bold text-white text-base truncate">{m.fullName || m.name}</h4>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded shrink-0 bg-white/5 ${info.textClass}`}>
                          {info.days}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs border-t border-white/5 pt-2">
                        <div>
                          <p className="text-slate-500 text-[10px] uppercase font-bold">Join Date</p>
                          <p className="font-medium text-white">{new Date(m.joinDate).toLocaleDateString()}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 text-[10px] uppercase font-bold">Expiry Date</p>
                          <p className="font-medium text-white">{new Date(m.membershipExpiry).toLocaleDateString()}</p>
                        </div>
                      </div>

                      <div className="space-y-1 pt-1">
                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                          <div className={`h-full ${info.color}`} style={{ width: `${info.progress}%` }} />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/5">
                        <button
                          onClick={() => {
                            setRenewMember(m);
                            setRenewMonths("3");
                            setRenewFee("");
                            setRenewPaid("");
                          }}
                          className="w-full py-2.5 bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-black rounded-xl font-bold text-xs transition-colors cursor-pointer"
                        >
                          Renew Membership
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {renewMember && (
          <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-[#0B0F19] border border-white/10 rounded-3xl p-6 sm:p-8 relative my-8"
            >
              <button
                onClick={() => setRenewMember(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-1">
                Renew Membership
              </h3>
              <p className="text-sm text-muted-foreground mb-5">
                Renew contract for {renewMember.fullName || renewMember.name}
              </p>
              <form onSubmit={handleRenewSubmit} className="space-y-4">
                <div>
                  <label className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-2 block">
                    Duration
                  </label>
                  <select
                    value={renewMonths}
                    onChange={(e) => setRenewMonths(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm"
                  >
                    <option value="1" className="bg-[#0B0F19]">1 Month</option>
                    <option value="3" className="bg-[#0B0F19]">3 Months</option>
                    <option value="6" className="bg-[#0B0F19]">6 Months</option>
                    <option value="12" className="bg-[#0B0F19]">12 Months</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-2 block">
                    Renewal Fee (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={renewFee}
                    onChange={(e) => setRenewFee(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase font-bold tracking-wider mb-2 block">
                    Amount Paid (₹)
                  </label>
                  <input
                    type="number"
                    value={renewPaid}
                    onChange={(e) => setRenewPaid(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-primary text-black font-bold uppercase tracking-wider rounded-xl hover:bg-primary/95 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Processing..." : "Confirm Renewal"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
