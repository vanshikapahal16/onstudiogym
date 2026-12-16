"use client";

import { Bell, Search, Menu, Check, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";

interface TopbarProps {
  onMenuClick?: () => void;
}

interface AdminNotification {
  _id: string;
  title: string;
  message: string;
  unread: boolean;
  createdAt: string;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickSearch, setQuickSearch] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNotifications();
  }, [pathname]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifications(data.data.notifications || []);
      }
    } catch {
      // Ignore silent fetch failures on unauthenticated screens
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", { method: "PUT" });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
      }
    } catch {
      // Ignore
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    router.push(q ? `/admin/members?search=${encodeURIComponent(q)}` : "/admin/members");
  };

  const getPageTitle = () => {
    switch (pathname) {
      case "/admin":
        return "Dashboard overview";
      case "/admin/requests":
        return "Pending member approvals";
      case "/admin/members":
        return "Manage members";
      case "/admin/attendance":
        return "Live attendance";
      case "/admin/common-qr":
        return "Entrance check-in poster";
      case "/admin/payments":
        return "Financial overview";
      case "/admin/memberships":
        return "Membership tracking";
      case "/admin/gallery":
        return "Manage public gallery";
      case "/admin/settings":
        return "Gym settings";
      default:
        return "Overview";
    }
  };

  const getPageHeading = () => {
    if (pathname === "/admin") return "Dashboard";
    if (pathname === "/admin/common-qr") return "Common QR";
    const path = pathname.split("/").pop() || "";
    return path.charAt(0).toUpperCase() + path.slice(1);
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="h-20 border-b border-white/10 glass-panel sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between bg-[#0B0F19]/90 backdrop-blur-md shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors lg:hidden text-white cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl font-bold text-white tracking-tight truncate">
            {getPageHeading()}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground truncate">{getPageTitle()}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-5 shrink-0">
        <form onSubmit={handleSearchSubmit} className="relative group hidden md:block">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-primary transition-colors pointer-events-none" />
          <input
            type="text"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Quick search member..."
            className="bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all w-56 lg:w-64 glass-panel"
          />
        </form>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Toggle notifications"
            className="relative p-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group cursor-pointer"
          >
            <Bell className="w-5 h-5 text-muted-foreground group-hover:text-white transition-colors" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-destructive rounded-full border-2 border-background animate-pulse" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-3 w-72 sm:w-80 rounded-2xl bg-[#0B0F19] border border-white/15 shadow-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/5">
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                </span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" /> Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-muted-foreground hover:text-white cursor-pointer"
                    aria-label="Close notifications"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-xs text-muted-foreground">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <div
                      key={n._id}
                      className={`p-3.5 text-xs space-y-1 ${n.unread ? "bg-primary/5" : ""}`}
                    >
                      <p className="font-bold text-white">{n.title}</p>
                      <p className="text-muted-foreground leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
