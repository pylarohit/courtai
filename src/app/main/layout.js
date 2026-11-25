"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Highlighter } from "@/components/ui/highlighter";

export default function MainLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [caseCount, setCaseCount] = useState(0);

  // Authentication & session detection + real-time case count
  useEffect(() => {
    async function loadUser() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUser(user);
        }
      } catch (err) {
        console.error("Error loading user:", err);
      }
    }

    async function loadCaseCount() {
      try {
        const { count, error } = await supabase
          .from("case_records")
          .select("*", { count: "exact", head: true });
        if (!error && typeof count === "number") {
          setCaseCount(count);
        }
      } catch (e) {
        console.error("Error loading case count:", e);
      }
    }

    loadUser();
    loadCaseCount();

    const channel = supabase
      .channel(`sidebar_cases_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => loadCaseCount()
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          // Reconnect silently if network or tab suspended
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
      } else {
        setUser(session.user);
      }
    });

    return () => {
      subscription?.unsubscribe();
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
  };

  const displayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "Rohit Pyla";
  const displayEmail = user?.email || "pylarohit123@gmail.com";

  // Determine active breadcrumb name from pathname
  const getBreadcrumbTitle = () => {
    if (pathname.includes("/dashboard")) return "Dashboard";
    if (pathname.includes("/advisor")) return "Legal Advisor Chat";
    if (pathname.includes("/cases")) return "Client Case Records";
    if (pathname.includes("/hearings")) return "Upcoming Court Hearings";
    if (pathname.includes("/library")) return "Judgment Library";
    if (pathname.includes("/profile")) return "Lawyer Profile";
    return "Overview";
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#f4f7fb] text-slate-800 font-sans antialiased">
      
      {/* ================================================================== */}
      {/* SIDEBAR                                                            */}
      {/* ================================================================== */}
      <aside
        className={`${
          isSidebarOpen ? "w-[280px]" : "w-0 -translate-x-full"
        } transition-all duration-300 ease-in-out bg-[#0B132B] text-slate-300 flex flex-col justify-between shrink-0 h-full relative z-30 select-none overflow-hidden border-r border-[#1C2541]`}
      >
        {/* Top: Brand Header */}
        <div className="p-5 pb-3">
          <Link href="/main/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] flex items-center justify-center text-white font-bold text-lg shadow-md shadow-blue-900/40 border border-white/10 shrink-0">
              ⚖️
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight leading-none">
                CourtAI
              </h1>
            </div>
          </Link>

          {/* Centered & Enlarged Tagline with Highlighter Component */}
          <div className="mt-4 mb-2 w-full flex items-center justify-center gap-2 text-[15px] sm:text-base font-medium text-slate-100 tracking-wide text-center">
            <span>From</span>
            <Highlighter
              action="underline"
              color="#ff7a00"
              strokeWidth={2.5}
              animationDuration={800}
            >
              <span className="text-white font-semibold">analysis</span>
            </Highlighter>
            <span>to</span>
            <Highlighter
              action="highlight"
              color="#0284c7"
              padding={4}
              animationDuration={800}
            >
              <span className="text-white font-bold">verdict</span>
            </Highlighter>
          </div>
        </div>

        {/* Middle: Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5 scrollbar-none text-sm">
          
          {/* Dashboard */}
          <Link
            href="/main/dashboard"
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              pathname === "/main/dashboard"
                ? "bg-[#1d4ed8] text-white shadow-md shadow-blue-700/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Dashboard</span>
          </Link>

          {/* Legal AI Chat Advisor */}
          <Link
            href="/main/advisor"
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              pathname === "/main/advisor"
                ? "bg-[#1d4ed8] text-white shadow-md shadow-blue-700/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span>Legal Advisor Chat</span>
          </Link>

          {/* Section Divider: Court Advisor Services */}
          <div className="pt-4 pb-1">
            <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase px-3">
              Court Advisor Services
            </p>
          </div>

          {/* Case Records */}
          <Link
            href="/main/cases"
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              pathname === "/main/cases"
                ? "bg-[#1d4ed8] text-white shadow-md shadow-blue-700/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <div className="flex items-center gap-3">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <span>Case Records</span>
            </div>
            <span className="text-[10px] bg-blue-500/20 text-blue-300 font-mono font-bold px-1.5 py-0.5 rounded">
              {caseCount}
            </span>
          </Link>

          {/* Hearing Information */}
          <Link
            href="/main/hearings"
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              pathname === "/main/hearings"
                ? "bg-[#1d4ed8] text-white shadow-md shadow-blue-700/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <div className="flex items-center gap-3">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>Hearing Calendar</span>
            </div>
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          </Link>

          {/* Document Library & Search */}
          <Link
            href="/main/library"
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              pathname === "/main/library"
                ? "bg-[#1d4ed8] text-white shadow-md shadow-blue-700/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <span>Judgment Library</span>
          </Link>

          {/* Profile Tab */}
          <Link
            href="/main/profile"
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              pathname === "/main/profile"
                ? "bg-[#1d4ed8] text-white shadow-md shadow-blue-700/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span>Profile</span>
          </Link>

        </div>

        {/* Bottom User Card */}
        <div className="p-3">
          <div className="bg-white text-slate-900 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between shadow-lg">
            <Link
              href="/main/profile"
              className="flex items-center gap-2.5 min-w-0 flex-1 mr-2 hover:opacity-80 transition-opacity"
              title="View & Edit Lawyer Profile"
            >
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 truncate leading-tight">
                  {displayEmail}
                </p>
              </div>
            </Link>

            {/* Logout button */}
            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>

      </aside>

      {/* ================================================================== */}
      {/* MAIN LAYOUT (Header + Dynamic Content Area)                        */}
      {/* ================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-5 sm:px-8 flex items-center justify-between shrink-0 shadow-xs z-10">
          
          {/* Left: Sidebar Toggle Button [ | ] + Breadcrumb */}
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer flex items-center justify-center"
            >
              <svg className="w-5 h-5 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>

            <span className="text-slate-300 font-light select-none">|</span>

            {/* Active Breadcrumb */}
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700 capitalize">
              <span className="text-blue-600 font-bold capitalize">
                {getBreadcrumbTitle()}
              </span>
            </div>
          </div>

          {/* Right: Notification Bell & Profile Avatar */}
          <div className="flex items-center gap-3.5 sm:gap-4 relative">
            
            {/* Notification Bell with Red Badge "1" */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors relative cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="absolute 1.5 top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                  1
                </span>
              </button>

              {/* Notification Dropdown */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-50">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h4 className="text-xs font-bold text-slate-800">Notifications</h4>
                    <span className="text-[10px] text-blue-600 font-semibold cursor-pointer">Mark all as read</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100/80">
                      <p className="text-xs font-semibold text-blue-900">Hearing Scheduled Tomorrow</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">High Court Bench 4: Case #CRL-4921/2026 at 10:30 AM.</p>
                      <span className="text-[9px] text-blue-500 font-medium mt-1 block">2 hours ago</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Avatar */}
            <Link
              href="/main/profile"
              title="View Lawyer Profile"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900 border-2 border-slate-200 text-white flex items-center justify-center font-bold text-xs select-none shadow-xs hover:ring-2 hover:ring-blue-500 transition-all cursor-pointer"
            >
              {displayName.charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>

        {/* Dynamic Nested Content */}
        <main className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10">
          {children}
        </main>
      </div>

    </div>
  );
}

