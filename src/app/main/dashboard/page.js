"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AdvertisementBanner from "@/components/dashboard/AdvertisementBanner";
import SideCalendar from "@/components/dashboard/SideCalendar";
import QuickActions from "@/components/dashboard/QuickActions";
import ActivityPanel from "@/components/dashboard/ActivityPanel";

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
  const [hearingsList, setHearingsList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // --------------------------------------------------------------------------
  // 1. FETCH LIVE STATS, RECENT RECORDS & HEARINGS FROM SUPABASE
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
        setHearingsList([]);
        return;
      }

      setUserName(
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Counsel"
      );

      // Fetch Case records strictly for current user
      const { data: cases } = await supabase
        .from("case_records")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const totalCases = cases?.length || 0;
      const pendingCases = cases?.filter((c) => c.status === "pending").length || 0;
      const completedCases = cases?.filter((c) => c.status === "completed").length || 0;
      setRecentCases(cases?.slice(0, 5) || []);

      // Fetch Hearings strictly for current user
      const { data: hearingsData } = await supabase
        .from("hearing_dates")
        .select("*")
        .eq("user_id", user.id)
        .order("hearing_date", { ascending: true });

      const combinedHearings = (hearingsData || []).map((h) => {
        const dateObj = new Date(h.hearing_date);
        const formattedTime = !isNaN(dateObj.getTime())
          ? dateObj.toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }) +
            ", " +
            dateObj.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })
          : "Scheduled";

        return {
          id: h.id,
          caseTitle: h.case_title || "Court Hearing",
          caseNumber: h.case_number || "Awaited",
          court: h.court || "High Court of Delhi",
          courtroom: h.courtroom || "Courtroom 1",
          itemNo: h.item_no || "Regular Cause List",
          time: formattedTime,
          rawDate: h.hearing_date,
        };
      });

      // Merge cases with scheduled upcoming hearing dates
      (cases || []).forEach((c) => {
        const rawDate = (c.next_hearing_date || "").trim();
        if (
          !rawDate ||
          rawDate.toLowerCase().includes("await") ||
          rawDate.toLowerCase().includes("disposed")
        ) {
          return;
        }

        const exists = combinedHearings.some(
          (h) =>
            (h.caseNumber && h.caseNumber === c.case_number) ||
            h.caseTitle === c.case_title
        );

        if (!exists) {
          const dateObj = new Date(rawDate);
          combinedHearings.push({
            id: `case-${c.id}`,
            caseTitle: c.case_title || "Client Matter",
            caseNumber: c.case_number || "Awaited",
            court: c.court || "Supreme Court of India / High Court",
            courtroom: "Courtroom 1",
            itemNo: "Listed from Case Records",
            time: !isNaN(dateObj.getTime())
              ? dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) +
                ", 10:30 AM"
              : rawDate,
            rawDate: rawDate.includes("T") ? rawDate : `${rawDate}T10:30:00.000Z`,
          });
        }
      });

      // Sort combined hearings chronologically
      combinedHearings.sort((a, b) => {
        const timeA = new Date(a.rawDate).getTime();
        const timeB = new Date(b.rawDate).getTime();
        if (isNaN(timeA)) return 1;
        if (isNaN(timeB)) return -1;
        return timeA - timeB;
      });

      setHearingsList(combinedHearings);

      let nextHearingText = "None Scheduled";
      let nextHearingCourt = "Add to Hearing Diary";

      if (combinedHearings.length > 0) {
        const nextH = combinedHearings[0];
        const dateObj = new Date(nextH.rawDate);
        nextHearingText = !isNaN(dateObj)
          ? dateObj.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
          : "Scheduled";
        nextHearingCourt = `${nextH.court} • ${nextH.courtroom || "Hall 1"}`;
      }

      setStats({
        totalCases,
        pendingCases,
        completedCases,
        upcomingHearingsCount: combinedHearings.length,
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

    // Live subscriptions for case_records and hearing_dates
    const channel1 = supabase
      .channel(`dash_cases_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => loadDashboardData()
      )
      .subscribe();

    const channel2 = supabase
      .channel(`dash_hearings_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hearing_dates" },
        () => loadDashboardData()
      )
      .subscribe();

    return () => {
      channel1.unsubscribe();
      supabase.removeChannel(channel1);
      channel2.unsubscribe();
      supabase.removeChannel(channel2);
    };
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* ==================================================================== */}
      {/* 2-COLUMN CLARIO LAYOUT: Main Content Left + Side Calendar/Activity   */}
      {/* ==================================================================== */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        
        {/* ================================================================== */}
        {/* LEFT / CENTER COLUMN (Approx 70% width)                            */}
        {/* ================================================================== */}
        <div className="flex-1 min-w-0 space-y-6 w-full">
          
          {/* 1. Sliding Advertisement / Carousel Banner Box matching Clario */}
          <AdvertisementBanner />

          {/* 2. Welcome Row */}
          <div className="pt-1">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome, {userName}
            </h2>
          </div>

          {/* 3. Quick Actions Component matching Clario (3 color-accented cards) */}
          <QuickActions />

          {/* 4. Real-Time Metric Badges */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <Link
              href="/main/cases"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-sm transition-all block cursor-pointer group"
            >
              <span className="text-[11px] font-semibold text-slate-500 block uppercase tracking-wider">
                Total Matters
              </span>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 group-hover:text-blue-600 transition-colors">
                {isLoading ? "..." : stats.totalCases}
              </p>
              <span className="text-[10px] text-blue-600 font-bold mt-1 block">
                Live Case Records →
              </span>
            </Link>

            <Link
              href="/main/cases"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-amber-400 hover:shadow-sm transition-all block cursor-pointer group"
            >
              <span className="text-[11px] font-semibold text-slate-500 block uppercase tracking-wider">
                Under Proceedings
              </span>
              <p className="text-2xl sm:text-3xl font-black text-amber-600 mt-1">
                {isLoading ? "..." : stats.pendingCases}
              </p>
              <span className="text-[10px] text-amber-600 font-bold mt-1 block">
                ⏳ Active in Court →
              </span>
            </Link>

            <Link
              href="/main/cases"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-400 hover:shadow-sm transition-all block cursor-pointer group"
            >
              <span className="text-[11px] font-semibold text-slate-500 block uppercase tracking-wider">
                Disposed / Closed
              </span>
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">
                {isLoading ? "..." : stats.completedCases}
              </p>
              <span className="text-[10px] text-emerald-600 font-bold mt-1 block">
                ✓ Judgments Final →
              </span>
            </Link>

            <Link
              href="/main/hearings"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-rose-400 hover:shadow-sm transition-all block cursor-pointer group"
            >
              <span className="text-[11px] font-semibold text-slate-500 block uppercase tracking-wider">
                Next Court Hearing
              </span>
              <p className="text-2xl sm:text-3xl font-black text-rose-600 mt-1 truncate">
                {isLoading ? "..." : stats.nextHearingText}
              </p>
              <span className="text-[10px] text-rose-600 font-bold mt-1 block truncate">
                {stats.nextHearingCourt} →
              </span>
            </Link>
          </div>

          {/* 5. Recent Client Case Records Table / Feed */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base tracking-tight">
                  Recent Client Case Filings
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Synchronized live with your personal case dossier
                </p>
              </div>
              <Link
                href="/main/cases"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                View All Matters ({stats.totalCases}) →
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {recentCases.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                  <p>No client case records created yet.</p>
                  <Link
                    href="/main/cases"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 text-white rounded-xl font-semibold text-xs shadow-xs"
                  >
                    <span>+ Register First Case</span>
                  </Link>
                </div>
              ) : (
                recentCases.map((c) => (
                  <div
                    key={c.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 border border-blue-100">
                        ⚖️
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {c.case_title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded font-mono">
                            {c.case_number}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Client: <strong>{c.client_name}</strong>
                          </span>
                          {c.client_phone && (
                            <span className="text-[10px] text-slate-400">
                              📞 {c.client_phone}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              c.status === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            ● {c.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <Link
                        href={`/main/advisor?caseNumber=${encodeURIComponent(c.case_number || "")}&title=${encodeURIComponent(c.case_title || "")}`}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        AI Brief
                      </Link>
                      <Link
                        href="/main/cases"
                        className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* ================================================================== */}
        {/* RIGHT COLUMN matching Clario (Calendar + Activity Panel)           */}
        {/* ================================================================== */}
        <div className="w-full xl:w-[350px] 2xl:w-[380px] shrink-0 space-y-6">
          
          {/* 1. Side Calendar matching Clario with day matrix & today badge */}
          <SideCalendar hearings={hearingsList} />

          {/* 2. Activity Panel matching Clario with tabs & search */}
          <ActivityPanel hearings={hearingsList} recentCases={recentCases} />

        </div>

      </div>

    </div>
  );
}
