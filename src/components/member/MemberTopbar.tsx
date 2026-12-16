"use client";

import { Bell, Search, Menu, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

interface MemberTopbarProps {
  onMenuClick?: () => void;
}

export default function MemberTopbar({ onMenuClick }: MemberTopbarProps) {
  const router = useRouter();
  const [streak, setStreak] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/attendance/my-history")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data?.history)) {
          const uniqueDates = Array.from(
            new Set<string>(data.data.history.map((l: any) => l.date))
          ).sort((a, b) => b.localeCompare(a));

          if (uniqueDates.length === 0) {
            setStreak(0);
            return;
          }
          let count = 1;
          for (let i = 1; i < uniqueDates.length; i++) {
            const prev = new Date(uniqueDates[i - 1] + "T00:00:00Z");
            const curr = new Date(uniqueDates[i] + "T00:00:00Z");
            const diffDays = Math.round((prev.getTime() - curr.getTime()) / (1000 * 3600 * 24));
            if (diffDays === 1) count++;
            else break;
          }
          setStreak(count);
        }
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/member/exercises?search=${encodeURIComponent(q)}` : "/member/exercises");
  };

  return (
    <header className="h-20 border-b border-white/10 glass-panel sticky top-0 z-40 flex items-center justify-between px-4 sm:px-8 backdrop-blur-xl bg-[#0B0F19]/80 shrink-0">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          aria-label="Open navigation menu"
          className="lg:hidden p-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground hover:text-white transition-colors cursor-pointer"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </button>

        <form
          onSubmit={handleSearch}
          className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 w-72 lg:w-96 group focus-within:border-primary/50 transition-colors"
        >
          <Search className="w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exercises or muscle groups..."
            className="bg-transparent border-none outline-none text-sm text-white w-full placeholder:text-muted-foreground"
          />
        </form>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs sm:text-sm font-medium neon-glow">
          <Zap className="w-4 h-4 fill-primary" />
          <span>{streak} Day Streak</span>
        </div>

        <Link
          href="/member/notifications"
          aria-label="Notifications"
          className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-white hover:bg-white/10 transition-colors relative group cursor-pointer"
        >
          <Bell className="w-5 h-5 group-hover:scale-110 transition-transform" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full neon-glow animate-pulse"></span>
        </Link>
      </div>
    </header>
  );
}
