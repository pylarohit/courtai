"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  // --------------------------------------------------------------------------
  // STATE
  // --------------------------------------------------------------------------
  const [currentUser, setCurrentUser] = useState(null);
  const [lawyerName, setLawyerName] = useState("");
  const [lawyerEmail, setLawyerEmail] = useState("");
  const [memberSince, setMemberSince] = useState("");
  const [lastSignIn, setLastSignIn] = useState("");

  const [caseList, setCaseList] = useState([]);
  const [advisorSessions, setAdvisorSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("cases"); // "cases" | "advisor"
  const [filterStatus, setFilterStatus] = useState("all"); // "all" | "pending" | "completed"
  const [searchQuery, setSearchQuery] = useState("");

  const [caseStats, setCaseStats] = useState({
    total: 0,
    pending: 0,
    completed: 0,
    hearingsCount: 0,
  });

  // --------------------------------------------------------------------------
  // 1. FETCH AUTHENTICATED USER & CASE HISTORY
  // --------------------------------------------------------------------------
  const loadProfileAndHistory = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth");
        return;
      }

      setCurrentUser(user);

      // Extract real name and email
      const realName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Advocate";
      const email = user.email || "";

      setLawyerName(realName);
      setLawyerEmail(email);

      if (user.created_at) {
        const d = new Date(user.created_at);
        if (!isNaN(d.getTime())) {
          setMemberSince(
            d.toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          );
        }
      }

      if (user.last_sign_in_at) {
        const d = new Date(user.last_sign_in_at);
        if (!isNaN(d.getTime())) {
          setLastSignIn(
            d.toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          );
        }
      }

      // 1. Fetch Case Records strictly for this user
      const { data: casesData, error: casesErr } = await supabase
        .from("case_records")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (casesErr) {
        console.warn("Notice loading cases for profile:", casesErr.message);
      }

      const formattedCases = (casesData || []).map((item) => ({
        id: item.id,
        caseTitle: item.case_title || "Court Matter",
        caseNumber: item.case_number || "Awaited",
        clientName: item.client_name || "Client",
        clientPhone: item.client_phone || "",
        clientEmail: item.client_email || "",
        court: item.court || "High Court / Supreme Court",
        category: item.category || "General Litigation",
        status: item.status || "pending",
        stage: item.stage || "Under Proceedings",
        bench: item.bench || "Assigned Bench",
        filingDate: item.filing_date || item.created_at?.split("T")[0] || "",
        nextHearing: item.next_hearing_date || "",
        summary: item.summary || "",
      }));

      setCaseList(formattedCases);

      // Calculate stats
      const total = formattedCases.length;
      const pending = formattedCases.filter((c) => c.status === "pending").length;
      const completed = formattedCases.filter((c) => c.status === "completed").length;
      const hearingsCount = formattedCases.filter(
        (c) =>
          c.nextHearing &&
          !c.nextHearing.toLowerCase().includes("await") &&
          !c.nextHearing.toLowerCase().includes("disposed")
      ).length;

      setCaseStats({ total, pending, completed, hearingsCount });

      // 2. Fetch Advisor Intelligence Sessions strictly for this user
      const { data: advData, error: advErr } = await supabase
        .from("advisor_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(25);

      if (advErr) {
        console.warn("Notice loading advisor sessions:", advErr.message);
      }

      const formattedAdv = (advData || []).map((item) => {
        let parsedSummary = item.summary;
        if (typeof item.summary === "string" && item.summary.trim().startsWith("{")) {
          try {
            parsedSummary = JSON.parse(item.summary);
          } catch {
            parsedSummary = item.summary;
          }
        }
        const hInfo = item.hearing_info || {};

        return {
          id: item.id,
          title: item.title || "AI Case Brief",
          category: item.category || "Legal Research",
          caseNumber: hInfo.caseNumber || item.caseNumber || "Awaited",
          court: hInfo.court || item.court || "Supreme Court of India / High Court",
          clientName: (hInfo.parties && hInfo.parties.appellantOrPetitioner) || "Client",
          clientPhone: (hInfo.parties && hInfo.parties.clientPhone) || "",
          nextHearing: hInfo.nextHearingDate || "",
          summary: parsedSummary,
          createdAt: item.created_at
            ? new Date(item.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "",
        };
      });

      setAdvisorSessions(formattedAdv);
    } catch (err) {
      console.error("Error loading lawyer profile data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfileAndHistory();

    // Listen to real-time updates for case_records and advisor_sessions
    const channel1 = supabase
      .channel(`profile_cases_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => loadProfileAndHistory()
      )
      .subscribe();

    const channel2 = supabase
      .channel(`profile_adv_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "advisor_sessions" },
        () => loadProfileAndHistory()
      )
      .subscribe();

    return () => {
      channel1.unsubscribe();
      supabase.removeChannel(channel1);
      channel2.unsubscribe();
      supabase.removeChannel(channel2);
    };
  }, []);

  // --------------------------------------------------------------------------
  // LOG OUT HANDLER
  // --------------------------------------------------------------------------
  const handleSignOut = async () => {
    if (confirm("Are you sure you want to sign out from CourtAI?")) {
      try {
        await supabase.auth.signOut();
        router.push("/auth");
      } catch (err) {
        console.error("Error signing out:", err);
        router.push("/auth");
      }
    }
  };

  // --------------------------------------------------------------------------
  // FILTERING LOGIC
  // --------------------------------------------------------------------------
  const filteredCases = caseList.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      c.caseTitle.toLowerCase().includes(q) ||
      c.caseNumber.toLowerCase().includes(q) ||
      c.clientName.toLowerCase().includes(q) ||
      c.court.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (filterStatus === "pending") return c.status === "pending";
    if (filterStatus === "completed") return c.status === "completed";
    return true;
  });

  const filteredAdvisor = advisorSessions.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    return (
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.caseNumber.toLowerCase().includes(q) ||
      s.court.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* ==================================================================== */}
      {/* 1. HEADER: Title & Prominent Logout Button                          */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Lawyer Profile & Portfolio
            </h2>
            <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Production Verified
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Authenticated advocate credentials, contact details, and complete history of client matters.
          </p>
        </div>

        <button
          onClick={handleSignOut}
          className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-200/90 rounded-2xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 shadow-xs cursor-pointer self-start sm:self-auto hover:shadow-md"
        >
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>Log Out</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* 2. LAWYER IDENTITY HERO BANNER                                       */}
      {/* ==================================================================== */}
      <div className="bg-[#0B132B] text-white rounded-3xl p-6 sm:p-8 border border-[#1C2541] shadow-xl relative overflow-hidden">
        {/* Subtle decorative background glow */}
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          
          {/* Real Lawyer Name and Email */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 p-0.5 shadow-lg shadow-blue-900/50 shrink-0">
              <div className="w-full h-full bg-[#0B132B] rounded-2xl flex items-center justify-center font-bold text-2xl sm:text-3xl text-white">
                {(lawyerName || "A").charAt(0).toUpperCase()}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {lawyerName || "Advocate"}
                </h3>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Authenticated Counsel</span>
                </span>
              </div>

              {/* Real Email */}
              <p className="text-xs sm:text-sm text-slate-200 flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="font-mono">{lawyerEmail || "No email detected"}</span>
              </p>

              <p className="text-[11px] text-slate-400 pt-0.5">
                Practicing Advocate & Legal Researcher • {memberSince ? `Registered on ${memberSince}` : "CourtAI Verified"}
              </p>
            </div>
          </div>

          {/* Quick Real-Time Performance Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 self-stretch lg:self-auto">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-black text-white">{caseStats.total}</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Total Matters</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-black text-amber-400">{caseStats.pending}</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Pending</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-black text-emerald-400">{caseStats.completed}</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Disposed</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-black text-sky-400">{caseStats.hearingsCount}</p>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Scheduled</p>
            </div>
          </div>

        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. CASE HISTORY & RECORDS SECTION                                    */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
        
        {/* Section Top Controls: Portfolio Tabs & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>📁</span>
              <span>Case History & Records Portfolio</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review and navigate through all judicial cases logged under your account.
            </p>
          </div>

          {/* Tab Switcher between Client Case Records and AI Advisor Sessions */}
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl">
            <button
              onClick={() => {
                setActiveTab("cases");
                setFilterStatus("all");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "cases"
                  ? "bg-white text-blue-700 shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Case Records ({caseList.length})
            </button>
            <button
              onClick={() => {
                setActiveTab("advisor");
                setFilterStatus("all");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "advisor"
                  ? "bg-white text-blue-700 shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              AI Briefs ({advisorSessions.length})
            </button>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Status Filters (Only for Case Records tab) */}
          {activeTab === "cases" ? (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setFilterStatus("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filterStatus === "all"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Matters ({caseList.length})
              </button>
              <button
                onClick={() => setFilterStatus("pending")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filterStatus === "pending"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Under Proceedings ({caseStats.pending})
              </button>
              <button
                onClick={() => setFilterStatus("completed")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filterStatus === "completed"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Disposed ({caseStats.completed})
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-500 font-medium">
              Showing AI analysis sessions and courtroom intelligence briefs
            </div>
          )}

          {/* Search Box */}
          <div className="relative min-w-[220px] sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search case title, number, client..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 transition-all placeholder:text-slate-400"
            />
            <span className="absolute left-2.5 top-2 text-slate-400 text-xs">🔍</span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* ================================================================== */}
        {/* CASES LIST VIEW                                                    */}
        {/* ================================================================== */}
        {isLoading ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-medium">Loading case history from database...</p>
          </div>
        ) : activeTab === "cases" ? (
          filteredCases.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl mx-auto">
                📂
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                {searchQuery || filterStatus !== "all" ? "No matching cases found" : "No cases logged yet"}
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery || filterStatus !== "all"
                  ? "Try resetting your search query or selecting 'All Matters'."
                  : "You have not registered any client case records yet. Cases added via Case Records or saved from the AI Advisor will automatically appear here."}
              </p>
              <Link
                href="/main/cases"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-xs"
              >
                <span>+ Add Case to Records</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredCases.map((c) => (
                <div
                  key={c.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-blue-300 hover:shadow-xs transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full font-mono">
                          {c.caseNumber}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            c.status === "completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {c.status === "completed" ? "Disposed" : "Pending"}
                        </span>
                        <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                          {c.category}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900 mt-1">
                        {c.caseTitle}
                      </h4>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-semibold text-slate-600 block">
                        🏛️ {c.court}
                      </span>
                      {c.bench && (
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {c.bench}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-600">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Client</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block truncate">
                        {c.clientName}
                        {c.clientPhone && (
                          <span className="text-slate-500 font-normal ml-1">📞 {c.clientPhone}</span>
                        )}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Stage</span>
                      <span className="font-semibold text-slate-800 mt-0.5 block truncate">
                        {c.stage}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Next Hearing</span>
                      <span className="font-semibold text-blue-700 mt-0.5 block truncate">
                        {c.nextHearing || "Date Awaited"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-slate-400 text-[11px]">
                      {c.filingDate ? `Filed on ${c.filingDate}` : "Active Record"}
                    </span>
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/main/advisor?caseNumber=${encodeURIComponent(c.caseNumber)}&title=${encodeURIComponent(c.caseTitle)}`}
                        className="font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                      >
                        💬 View Case Chat & Brief →
                      </Link>
                      <Link
                        href="/main/cases"
                        className="font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        Edit in Records ↗
                      </Link>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )
        ) : (
          /* AI ADVISOR SESSIONS TAB */
          filteredAdvisor.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xl mx-auto">
                ⚖️
              </div>
              <h4 className="text-sm font-bold text-slate-800">No AI analysis sessions found</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery
                  ? "No analyses match your search query."
                  : "You haven't run any judicial intelligence analyses yet. Upload judgments in AI Advisor to build case intelligence briefs."}
              </p>
              <Link
                href="/main/advisor"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-xs"
              >
                <span>+ Launch Legal AI Advisor</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredAdvisor.map((s) => (
                <div
                  key={s.id}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-300 hover:shadow-xs transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {s.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">{s.createdAt}</span>
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-1">
                      {s.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {typeof s.summary === "object"
                        ? s.summary?.background || s.summary?.facts || "Judicial analysis and precedent research generated."
                        : s.summary || "Case intelligence brief generated."}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-[11px] text-slate-400 truncate max-w-[150px]">
                      {s.court}
                    </span>
                    <Link
                      href={`/main/advisor?title=${encodeURIComponent(s.title)}`}
                      className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Brief</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* ==================================================================== */}
      {/* 4. SECURITY & SESSION FOOTER CARD                                    */}
      {/* ==================================================================== */}
      <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-700 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Security Status: Authenticated Session Active</span>
          </p>
          <p className="text-[11px] text-slate-400">
            Account ID: <code className="font-mono text-slate-600">{currentUser?.id || "Encrypted"}</code>
            {lastSignIn && ` • Last active: ${lastSignIn}`}
          </p>
        </div>

        <button
          onClick={handleSignOut}
          className="text-xs font-semibold text-rose-600 hover:text-rose-800 transition-colors self-start sm:self-auto cursor-pointer"
        >
          Sign Out of CourtAI →
        </button>
      </div>

    </div>
  );
}
