"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const [userName, setUserName] = useState("Counsel");
  const [stats, setStats] = useState({
    totalCases: 0,
    pendingCases: 0,
    completedCases: 0,
    upcomingHearingsCount: 0,
    nextHearingText: "None Scheduled",
    nextHearingCourt: "No pending hearings",
  });
  const [recentCases, setRecentCases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // --------------------------------------------------------------------------
  // 1. FETCH LIVE STATS & RECENT RECORDS FROM SUPABASE
  // --------------------------------------------------------------------------
  const loadDashboardData = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUserName("Counsel");
        setStats({
          totalCases: 0,
          pendingCases: 0,
          completedCases: 0,
          upcomingHearingsCount: 0,
          nextHearingText: "None Scheduled",
          nextHearingCourt: "Add to Hearing Diary",
        });
        setRecentCases([]);
        return;
      }

      setUserName(
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Counsel"
      );

      // Fetch Case counts strictly for current user
      const { data: cases } = await supabase
        .from("case_records")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const totalCases = cases?.length || 0;
      const pendingCases = cases?.filter((c) => c.status === "pending").length || 0;
      const completedCases = cases?.filter((c) => c.status === "completed").length || 0;
      setRecentCases(cases?.slice(0, 3) || []);

      // Fetch Next Hearing strictly for current user
      const { data: hearings } = await supabase
        .from("hearing_dates")
        .select("*")
        .eq("user_id", user.id)
        .order("hearing_date", { ascending: true })
        .limit(1);

      let nextHearingText = "None Scheduled";
      let nextHearingCourt = "Add to Hearing Diary";

      if (hearings && hearings.length > 0) {
        const nextH = hearings[0];
        const dateObj = new Date(nextH.hearing_date);
        nextHearingText = !isNaN(dateObj)
          ? dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
          : "Scheduled";
        nextHearingCourt = `${nextH.court} • ${nextH.courtroom || "Hall 1"}`;
      }

      setStats({
        totalCases,
        pendingCases,
        completedCases,
        upcomingHearingsCount: hearings?.length || 0,
        nextHearingText,
        nextHearingCourt,
      });
    } catch (err) {
      console.error("Error loading dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();

    // Setup real-time listener for live updates across tables
    const channel = supabase
      .channel(`dashboard_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => loadDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hearing_dates" },
        () => loadDashboardData()
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          // Reconnect gracefully
        }
      });

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1e40af] via-[#2563eb] to-[#38bdf8] p-8 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-medium text-white mb-3 backdrop-blur-md border border-white/20 shadow-xs">
            <span>⚖️</span>
            <span>AI Court Judgment Advisor Platform</span>
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
            Welcome back, {userName}!
          </h2>
          <p className="text-blue-100 mt-2.5 text-xs sm:text-sm leading-relaxed">
            Real-time court intelligence platform. Summarize judgments, extract citations, track client case files, and manage your courtroom calendar with Supabase.
          </p>
          
          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/main/cases"
              className="px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              📁 View Client Cases ({stats.totalCases})
            </Link>
            <Link
              href="/main/hearings"
              className="px-5 py-2.5 bg-blue-800/80 hover:bg-blue-800 text-white border border-white/20 rounded-xl font-semibold text-xs sm:text-sm backdrop-blur-md transition-all cursor-pointer"
            >
              Hearing Calendar
            </Link>
            <Link
              href="/main/advisor"
              className="px-5 py-2.5 bg-blue-900/60 hover:bg-blue-900 text-white border border-white/10 rounded-xl font-semibold text-xs sm:text-sm backdrop-blur-md transition-all cursor-pointer"
            >
              Ask Legal Advisor
            </Link>
          </div>
        </div>

        {/* Decorative background blurs */}
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-sky-300/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 4 Feature Metrics - Real-time from Supabase */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <Link
          href="/main/cases"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs cursor-pointer hover:border-blue-500 transition-all block"
        >
          <span className="text-xs font-medium text-slate-500">Total Client Cases</span>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {isLoading ? "..." : stats.totalCases}
          </p>
          <span className="text-[11px] text-blue-600 font-semibold mt-1 block">Live Case Records →</span>
        </Link>
        <Link
          href="/main/cases"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs cursor-pointer hover:border-amber-500 transition-all block"
        >
          <span className="text-xs font-medium text-slate-500">Pending Matters</span>
          <p className="text-2xl sm:text-3xl font-bold text-amber-600 mt-1">
            {isLoading ? "..." : stats.pendingCases}
          </p>
          <span className="text-[11px] text-amber-500 font-semibold mt-1 block">⏳ Active in Court</span>
        </Link>
        <Link
          href="/main/cases"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs cursor-pointer hover:border-emerald-500 transition-all block"
        >
          <span className="text-xs font-medium text-slate-500">Completed Cases</span>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-600 mt-1">
            {isLoading ? "..." : stats.completedCases}
          </p>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">✓ Disposed / Final</span>
        </Link>
        <Link
          href="/main/hearings"
          className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs cursor-pointer hover:border-rose-500 transition-all block"
        >
          <span className="text-xs font-medium text-slate-500">Next Hearing</span>
          <p className="text-2xl sm:text-3xl font-bold text-rose-600 mt-1">
            {isLoading ? "..." : stats.nextHearingText}
          </p>
          <span className="text-[11px] text-rose-500 font-semibold mt-1 block truncate">
            {stats.nextHearingCourt}
          </span>
        </Link>
      </div>

      {/* Recent Cases & Quick Upload Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 2-Cols: Recent Case Records */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base sm:text-lg">Recent Client Case Records</h3>
              <p className="text-xs text-slate-400 mt-0.5">Real-time synchronized with Supabase</p>
            </div>
            <Link
              href="/main/cases"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              View All ({stats.totalCases}) →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentCases.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No client cases logged yet. Click &quot;+ Add New Case&quot; to begin.
              </div>
            ) : (
              recentCases.map((c) => (
                <div key={c.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5 border border-blue-100">
                      ⚖️
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 hover:text-blue-600 cursor-pointer">
                        {c.case_title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded font-mono">
                          {c.case_number}
                        </span>
                        <span className="text-[10px] text-slate-500">Client: {c.client_name}</span>
                        <span className={`text-[10px] font-semibold ${c.status === "completed" ? "text-emerald-600" : "text-amber-600"}`}>
                          ● {c.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    href="/main/cases"
                    className="px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-blue-600 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
                  >
                    View Details
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 1-Col: Quick Advisor Actions */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Legal AI Advisor</h3>
            <p className="text-xs text-slate-400 mt-1">Analyze judgments, extract citations & prep arguments</p>

            <Link
              href="/main/advisor"
              className="mt-4 border-2 border-dashed border-blue-200 hover:border-blue-500 rounded-2xl p-6 text-center bg-blue-50/40 hover:bg-blue-50 transition-colors cursor-pointer group block"
            >
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                🤖
              </div>
              <p className="text-xs font-bold text-blue-900">Launch Interactive Advisor</p>
              <p className="text-[10px] text-slate-400 mt-1">Voice record, judgment summaries & citations</p>
            </Link>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-[11px] text-slate-500">
              🔒 Real-time sync with Supabase and Gemini Flash AI models.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
