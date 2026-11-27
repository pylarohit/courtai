"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function HearingsPage() {
  const [hearings, setHearings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddHearingOpen, setIsAddHearingOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all"); // "all" | "upcoming" | "this-month"
  const [searchQuery, setSearchQuery] = useState("");

  const [newHearing, setNewHearing] = useState({
    caseTitle: "",
    caseNumber: "",
    clientName: "",
    court: "High Court of Delhi",
    courtroom: "Courtroom 4",
    bench: "",
    hearingDate: "",
    hearingTime: "10:30",
    itemNo: "",
    stage: "Final Arguments",
    citations: "",
    isUrgent: false,
  });

  // --------------------------------------------------------------------------
  // 1. FETCH HEARINGS (COMBINING HEARING_DATES & CASE_RECORDS) & LIVE LISTENERS
  // --------------------------------------------------------------------------
  const fetchHearings = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setHearings([]);
        return;
      }

      // 1. Fetch from hearing_dates strictly for current user
      const { data: hData, error: hError } = await supabase
        .from("hearing_dates")
        .select("*")
        .eq("user_id", user.id)
        .order("hearing_date", { ascending: true });

      // 2. Fetch from case_records strictly for current user that have a next_hearing_date
      const { data: cData, error: cError } = await supabase
        .from("case_records")
        .select("*")
        .eq("user_id", user.id)
        .not("next_hearing_date", "is", null);

      if (hError) console.warn("Notice: hearing_dates query returned:", hError.message);
      if (cError) console.warn("Notice: case_records query returned:", cError.message);

      const combined = [];
      const seenCases = new Set();

      // Process direct hearing_dates entries
      (hData || []).forEach((item) => {
        const key = (item.case_number || item.case_title || "").trim().toLowerCase();
        if (key) seenCases.add(key);

        const dateObj = new Date(item.hearing_date);
        const isValidDate = !isNaN(dateObj.getTime());

        const dayNum = isValidDate ? dateObj.getDate() : "--";
        const monthStr = isValidDate
          ? dateObj.toLocaleDateString("en-US", { month: "short" })
          : "TBD";
        const yearNum = isValidDate ? dateObj.getFullYear() : "";

        const formattedTime = isValidDate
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

        combined.push({
          id: item.id,
          caseTitle: item.case_title,
          caseNumber: item.case_number || "Awaited",
          clientName: item.client_name || "Client",
          clientPhone: item.client_phone || "",
          court: item.court,
          courtroom: item.courtroom || "Courtroom 1",
          bench: item.bench || "Hon. Bench",
          time: formattedTime,
          rawDate: item.hearing_date,
          dayNum,
          monthStr,
          yearNum,
          itemNo: item.item_no || "Listed in Regular Cause List",
          stage: item.stage || "Hearing",
          citations: item.citations || "",
          urgent: item.is_urgent || false,
          status: item.status || "scheduled",
          source: "hearing_dates",
        });
      });

      // Process case_records entries that have upcoming hearing dates
      (cData || []).forEach((c) => {
        const rawDateStr = c.next_hearing_date;
        if (
          !rawDateStr ||
          rawDateStr === "Date Awaited" ||
          rawDateStr === "Disposed" ||
          rawDateStr.toLowerCase().includes("not mentioned") ||
          c.status === "completed"
        ) {
          return;
        }

        const caseKey = (c.case_number || c.case_title || "").trim().toLowerCase();
        if (seenCases.has(caseKey)) {
          // If already in seenCases, update client_phone or other fields if missing
          const existing = combined.find(
            (h) =>
              (h.caseNumber && h.caseNumber.trim().toLowerCase() === caseKey) ||
              (h.caseTitle && h.caseTitle.trim().toLowerCase() === caseKey)
          );
          if (existing) {
            if (c.client_phone && !existing.clientPhone) existing.clientPhone = c.client_phone;
            if (c.client_name && existing.clientName === "Client") existing.clientName = c.client_name;
          }
          return;
        }

        seenCases.add(caseKey);

        const dateIso = rawDateStr.includes("T") ? rawDateStr : `${rawDateStr}T10:30:00`;
        const dateObj = new Date(dateIso);
        const isValidDate = !isNaN(dateObj.getTime());

        const dayNum = isValidDate ? dateObj.getDate() : "--";
        const monthStr = isValidDate
          ? dateObj.toLocaleDateString("en-US", { month: "short" })
          : "TBD";
        const yearNum = isValidDate ? dateObj.getFullYear() : "";

        const formattedTime = isValidDate
          ? dateObj.toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }) + ", 10:30 AM"
          : rawDateStr;

        combined.push({
          id: `case-${c.id}`,
          caseTitle: c.case_title,
          caseNumber: c.case_number || "Awaited",
          clientName: c.client_name || "Client",
          clientPhone: c.client_phone || "",
          court: c.court,
          courtroom: "Courtroom 1",
          bench: c.bench || "Assigned Bench",
          time: formattedTime,
          rawDate: dateIso,
          dayNum,
          monthStr,
          yearNum,
          itemNo: "Listed from Client Case Records",
          stage: c.stage || "Under Proceedings",
          citations: "",
          urgent: false,
          status: "scheduled",
          source: "case_records",
        });
      });

      // Sort all hearings chronologically according to hearing date
      combined.sort((a, b) => {
        const timeA = new Date(a.rawDate).getTime();
        const timeB = new Date(b.rawDate).getTime();
        if (isNaN(timeA)) return 1;
        if (isNaN(timeB)) return -1;
        return timeA - timeB;
      });

      setHearings(combined);
    } catch (err) {
      console.error("Error fetching hearings:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHearings();

    // Live subscriptions for both hearing_dates and case_records
    const channel1 = supabase
      .channel(`hearing_dates_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hearing_dates" },
        () => fetchHearings()
      )
      .subscribe();

    const channel2 = supabase
      .channel(`case_records_hearings_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => fetchHearings()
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
  // 2. ADD NEW HEARING TO SUPABASE
  // --------------------------------------------------------------------------
  const handleAddHearing = async (e) => {
    e.preventDefault();
    if (!newHearing.caseTitle || !newHearing.hearingDate) {
      alert("Please enter at least Case Title and Hearing Date.");
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const combinedDateTime = new Date(`${newHearing.hearingDate}T${newHearing.hearingTime || "10:30"}:00`).toISOString();

      const insertPayload = {
        user_id: user?.id || null,
        case_title: newHearing.caseTitle.trim(),
        case_number: newHearing.caseNumber.trim() || null,
        client_name: newHearing.clientName.trim() || null,
        court: newHearing.court,
        courtroom: newHearing.courtroom.trim() || "Courtroom 1",
        bench: newHearing.bench.trim() || "Assigned Bench",
        hearing_date: combinedDateTime,
        item_no: newHearing.itemNo.trim() || "Item No. Scheduled",
        stage: newHearing.stage.trim() || "Regular Hearing",
        citations: newHearing.citations.trim() || null,
        is_urgent: newHearing.isUrgent,
        status: "scheduled",
      };

      const { data, error } = await supabase
        .from("hearing_dates")
        .insert([insertPayload])
        .select()
        .single();

      if (error) {
        console.error("Error creating hearing in Supabase:", error);
        // Fallback local update
        const localRecord = {
          id: `H-${Date.now()}`,
          caseTitle: newHearing.caseTitle,
          caseNumber: newHearing.caseNumber || "Awaited",
          clientName: newHearing.clientName || "Client",
          court: newHearing.court,
          courtroom: newHearing.courtroom,
          bench: newHearing.bench || "Hon. Bench",
          time: `${newHearing.hearingDate}, ${newHearing.hearingTime}`,
          rawDate: combinedDateTime,
          itemNo: newHearing.itemNo || "Scheduled",
          stage: newHearing.stage,
          citations: newHearing.citations,
          urgent: newHearing.isUrgent,
          status: "scheduled",
        };
        setHearings((prev) => [localRecord, ...prev]);
      } else if (data) {
        fetchHearings();
      }

      setIsAddHearingOpen(false);
      setNewHearing({
        caseTitle: "",
        caseNumber: "",
        clientName: "",
        court: "High Court of Delhi",
        courtroom: "Courtroom 4",
        bench: "",
        hearingDate: "",
        hearingTime: "10:30",
        itemNo: "",
        stage: "Final Arguments",
        citations: "",
        isUrgent: false,
      });

      setSuccessMsg(`Hearing for "${newHearing.caseTitle}" scheduled in real time!`);
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Error adding hearing:", err);
      alert("Error scheduling court hearing.");
    }
  };

  // --------------------------------------------------------------------------
  // 3. DELETE / REMOVE HEARING
  // --------------------------------------------------------------------------
  const handleDeleteHearing = async (hearingId, title, source) => {
    if (!confirm(`Are you sure you want to remove the hearing for "${title}"?`)) return;

    setHearings((prev) => prev.filter((h) => h.id !== hearingId));

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      if (source === "case_records" && typeof hearingId === "string" && hearingId.startsWith("case-")) {
        const realId = hearingId.replace("case-", "");
        await supabase
          .from("case_records")
          .update({ next_hearing_date: null })
          .eq("id", realId)
          .eq("user_id", user.id);
      } else {
        await supabase
          .from("hearing_dates")
          .delete()
          .eq("id", hearingId)
          .eq("user_id", user.id);
      }
    } catch (err) {
      console.error("Error removing hearing:", err);
    }
  };

  // Filter hearings by period and search query
  const filteredHearings = hearings.filter((h) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (h.caseTitle || "").toLowerCase().includes(q) ||
      (h.caseNumber || "").toLowerCase().includes(q) ||
      (h.clientName || "").toLowerCase().includes(q) ||
      (h.clientPhone || "").toLowerCase().includes(q) ||
      (h.court || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (filterPeriod === "this-month") {
      const now = new Date();
      const hDate = new Date(h.rawDate);
      return (
        !isNaN(hDate.getTime()) &&
        hDate.getMonth() === now.getMonth() &&
        hDate.getFullYear() === now.getFullYear()
      );
    }

    if (filterPeriod === "upcoming") {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const hDate = new Date(h.rawDate);
      return !isNaN(hDate.getTime()) && hDate.getTime() >= now.getTime();
    }

    return true;
  });

  const upcomingCount = hearings.filter((h) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const hDate = new Date(h.rawDate);
    return !isNaN(hDate.getTime()) && hDate.getTime() >= now.getTime();
  }).length;

  const thisMonthCount = hearings.filter((h) => {
    const now = new Date();
    const hDate = new Date(h.rawDate);
    return (
      !isNaN(hDate.getTime()) &&
      hDate.getMonth() === now.getMonth() &&
      hDate.getFullYear() === now.getFullYear()
    );
  }).length;

  // Find most urgent or next upcoming hearing
  const urgentHearing = filteredHearings.find((h) => h.urgent);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Upcoming Court Hearings</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time cause list with courtroom number, bench, item numbers, and case briefing status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddHearingOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>+ Schedule Hearing</span>
          </button>
        </div>
      </div>

      {/* Success Toast */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs sm:text-sm font-semibold animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 font-bold">✓</span>
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg("")}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Urgent Alert Banner (shown only if an urgent matter exists) */}
      {urgentHearing && (
        <div className="p-5 rounded-3xl bg-rose-50 border border-rose-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-md shadow-rose-600/30">
              🔔
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded uppercase tracking-wider">
                  Urgent Listing
                </span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {urgentHearing.caseTitle}
                </h3>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {urgentHearing.court} • {urgentHearing.courtroom} • {urgentHearing.bench} • Scheduled for <strong>{urgentHearing.time}</strong> ({urgentHearing.itemNo}).
              </p>
            </div>
          </div>

          <Link
            href="/main/cases"
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm self-start md:self-auto cursor-pointer"
          >
            View Cases
          </Link>
        </div>
      )}

      {/* Hearings Schedule List & Controls */}
      <div className="space-y-4">
        {/* Controls Bar: Search & Filter Tabs */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setFilterPeriod("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterPeriod === "all"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Hearings ({hearings.length})
            </button>
            <button
              onClick={() => setFilterPeriod("upcoming")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterPeriod === "upcoming"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Upcoming ({upcomingCount})
            </button>
            <button
              onClick={() => setFilterPeriod("this-month")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterPeriod === "this-month"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              This Month ({thisMonthCount})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative min-w-[220px] sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search case, number, client..."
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

        {/* Schedule List */}
        {isLoading ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-medium">Loading court hearings from Supabase...</p>
          </div>
        ) : filteredHearings.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mx-auto">
              📅
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-800">
                {searchQuery || filterPeriod !== "all" ? "No hearings match your filter" : "No scheduled hearings"}
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {searchQuery || filterPeriod !== "all"
                  ? "Try resetting your search query or selecting 'All Hearings' tab."
                  : "You have no upcoming court hearings logged. Cases added or updated in Advisor and Case Records with hearing dates will automatically display here."}
              </p>
            </div>
            {searchQuery || filterPeriod !== "all" ? (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setFilterPeriod("all");
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                Clear Filters
              </button>
            ) : (
              <button
                onClick={() => setIsAddHearingOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
              >
                <span>+ Schedule Hearing</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredHearings.map((h) => (
              <div
                key={h.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-3.5">
                  <div className="flex items-start gap-3.5">
                    {/* Calendar Date Badge */}
                    <div className="flex flex-col items-center justify-center w-14 h-16 rounded-2xl bg-gradient-to-b from-blue-50 to-indigo-50 border border-blue-200/80 text-blue-700 shrink-0 text-center shadow-xs">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 leading-tight">
                        {h.monthStr}
                      </span>
                      <span className="text-xl font-black text-slate-900 leading-none my-0.5">
                        {h.dayNum}
                      </span>
                      <span className="text-[9px] text-slate-500 font-semibold leading-tight">
                        {h.yearNum}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                          {h.caseNumber}
                        </span>
                        <span className="text-xs text-slate-600 font-medium">
                          Client: <strong>{h.clientName}</strong>
                          {h.clientPhone && (
                            <span className="text-slate-500 font-normal ml-1">📞 {h.clientPhone}</span>
                          )}
                        </span>
                        {h.source === "case_records" && (
                          <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2 py-0.5 rounded-full">
                            📁 Case Records
                          </span>
                        )}
                        {h.urgent && (
                          <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-2 py-0.5 rounded uppercase">
                            Urgent
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-bold text-slate-900">
                        {h.caseTitle}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-start">
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-900 block bg-slate-100 px-3 py-1 rounded-xl">
                        {h.time}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        {h.itemNo}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteHearing(h.id, h.caseTitle, h.source)}
                      title="Remove hearing"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer text-xs"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Court & Room</span>
                    <span className="font-bold text-slate-800 mt-0.5 block">{h.court}</span>
                    <span className="text-slate-500 text-[11px]">{h.courtroom}</span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Bench</span>
                    <span className="font-bold text-slate-800 mt-0.5 block">{h.bench}</span>
                    <span className="text-slate-500 text-[11px]">Assigned Division / Court</span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Stage of Hearing</span>
                    <span className="font-bold text-blue-700 mt-0.5 block">{h.stage}</span>
                    <span className="text-slate-500 text-[11px] truncate block">{h.citations || "Citations logged"}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400">
                    ⚖️ Real-time hearing schedule indexed with AI Advisor
                  </span>
                  <Link
                    href={`/main/advisor?caseNumber=${encodeURIComponent(h.caseNumber || "")}&title=${encodeURIComponent(h.caseTitle || "")}`}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>💬 View Case Chat & Brief</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* SCHEDULE HEARINGS MODAL                                              */}
      {/* ==================================================================== */}
      {isAddHearingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                + Schedule Court Hearing
              </h3>
              <button
                onClick={() => setIsAddHearingOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddHearing} className="space-y-4 text-xs">
              
              {/* Case Title & Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case Title *</label>
                  <input
                    type="text"
                    required
                    value={newHearing.caseTitle}
                    onChange={(e) => setNewHearing({ ...newHearing, caseTitle: e.target.value })}
                    placeholder="e.g. State of Delhi v. Arvind"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case Number</label>
                  <input
                    type="text"
                    value={newHearing.caseNumber}
                    onChange={(e) => setNewHearing({ ...newHearing, caseNumber: e.target.value })}
                    placeholder="e.g. BAIL-APP/1190/2026"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Client Name & Court */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Name</label>
                  <input
                    type="text"
                    value={newHearing.clientName}
                    onChange={(e) => setNewHearing({ ...newHearing, clientName: e.target.value })}
                    placeholder="e.g. Arvind Kumar"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Court</label>
                  <select
                    value={newHearing.court}
                    onChange={(e) => setNewHearing({ ...newHearing, court: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Supreme Court of India">Supreme Court of India</option>
                    <option value="High Court of Delhi">High Court of Delhi</option>
                    <option value="Bombay High Court">Bombay High Court</option>
                    <option value="Principal Family Court">Principal Family Court</option>
                    <option value="Arbitration Tribunal">Arbitration Tribunal</option>
                  </select>
                </div>
              </div>

              {/* Courtroom & Bench */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Courtroom No.</label>
                  <input
                    type="text"
                    value={newHearing.courtroom}
                    onChange={(e) => setNewHearing({ ...newHearing, courtroom: e.target.value })}
                    placeholder="e.g. Courtroom 4"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Presiding Bench / Judges</label>
                  <input
                    type="text"
                    value={newHearing.bench}
                    onChange={(e) => setNewHearing({ ...newHearing, bench: e.target.value })}
                    placeholder="e.g. Hon. Justice Singhal"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hearing Date *</label>
                  <input
                    type="date"
                    required
                    value={newHearing.hearingDate}
                    onChange={(e) => setNewHearing({ ...newHearing, hearingDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Time</label>
                  <input
                    type="time"
                    value={newHearing.hearingTime}
                    onChange={(e) => setNewHearing({ ...newHearing, hearingTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Stage & Item No */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cause List Item No.</label>
                  <input
                    type="text"
                    value={newHearing.itemNo}
                    onChange={(e) => setNewHearing({ ...newHearing, itemNo: e.target.value })}
                    placeholder="e.g. Item No. 12 (Supplementary List)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stage of Hearing</label>
                  <input
                    type="text"
                    value={newHearing.stage}
                    onChange={(e) => setNewHearing({ ...newHearing, stage: e.target.value })}
                    placeholder="e.g. Final Arguments on Bail"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Urgent Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="urgentCheck"
                  checked={newHearing.isUrgent}
                  onChange={(e) => setNewHearing({ ...newHearing, isUrgent: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <label htmlFor="urgentCheck" className="text-slate-700 font-semibold cursor-pointer">
                  Mark as Urgent Matter (Bail / Stay / Injunction)
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddHearingOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Schedule Hearing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
