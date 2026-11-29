"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import CourtCalendar from "@/components/hearings/CourtCalendar";

export default function HearingsPage() {
  const [hearings, setHearings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddHearingOpen, setIsAddHearingOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all"); // "all" | "upcoming" | "this-month"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);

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

  // --------------------------------------------------------------------------
  // 4. FILTERING LOGIC
  // --------------------------------------------------------------------------
  const filteredHearings = hearings.filter((h) => {
    // 1. Text Search Filter
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (h.caseTitle || "").toLowerCase().includes(q) ||
      (h.caseNumber || "").toLowerCase().includes(q) ||
      (h.clientName || "").toLowerCase().includes(q) ||
      (h.clientPhone || "").toLowerCase().includes(q) ||
      (h.court || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;

    // 2. Specific Date Selected on Calendar Filter
    if (selectedCalendarDate) {
      if (!h.rawDate) return false;
      const hDate = new Date(h.rawDate);
      if (isNaN(hDate.getTime())) return false;
      return (
        hDate.getDate() === selectedCalendarDate.getDate() &&
        hDate.getMonth() === selectedCalendarDate.getMonth() &&
        hDate.getFullYear() === selectedCalendarDate.getFullYear()
      );
    }

    // 3. Period Tabs Filter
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

  const urgentHearing = filteredHearings.find((h) => h.urgent);

  const formattedSelectedDate = selectedCalendarDate
    ? selectedCalendarDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Page Header */}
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

      {/* ==================================================================== */}
      {/* 2-COLUMN LAYOUT: MAIN CALENDAR (LEFT) & CAUSE LIST (RIGHT)           */}
      {/* ==================================================================== */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        
        {/* MAIN / LEFT COLUMN: Court Calendar */}
        <div className="flex-1 w-full min-w-0 space-y-4">
          <CourtCalendar
            hearings={hearings}
            selectedDate={selectedCalendarDate}
            onSelectDate={(date) => {
              setSelectedCalendarDate(date);
            }}
            onClearDate={() => {
              setSelectedCalendarDate(null);
            }}
          />

          {/* Quick Summary Bar below Calendar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Cause List
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-bold text-slate-900">{hearings.length}</span>
                <span className="text-xs text-blue-600 font-medium">Logged cases</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Hearings This Month
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-bold text-slate-900">{thisMonthCount}</span>
                <span className="text-xs text-emerald-600 font-medium">Active month</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Upcoming Pending
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-xl font-bold text-slate-900">{upcomingCount}</span>
                <span className="text-xs text-indigo-600 font-medium">To be heard</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Cause List & Filters */}
        <div className="w-full lg:w-[450px] xl:w-[480px] shrink-0 space-y-4">
          
          {/* Controls Bar: Search & Filter Tabs */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-xs space-y-3">
            
            {/* Search Input */}
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search case, number, client..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 transition-all placeholder:text-slate-400"
              />
              <span className="absolute left-2.5 top-2.5 text-slate-400 text-xs">🔍</span>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Period Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                onClick={() => {
                  setFilterPeriod("all");
                  setSelectedCalendarDate(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filterPeriod === "all" && !selectedCalendarDate
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Hearings ({hearings.length})
              </button>
              <button
                onClick={() => {
                  setFilterPeriod("upcoming");
                  setSelectedCalendarDate(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filterPeriod === "upcoming" && !selectedCalendarDate
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Upcoming ({upcomingCount})
              </button>
              <button
                onClick={() => {
                  setFilterPeriod("this-month");
                  setSelectedCalendarDate(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filterPeriod === "this-month" && !selectedCalendarDate
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                This Month ({thisMonthCount})
              </button>
            </div>

            {/* Active Date Banner if selected on calendar */}
            {selectedCalendarDate && (
              <div className="pt-1 flex items-center justify-between text-xs bg-blue-50/70 border border-blue-200/80 rounded-xl px-3 py-1.5 text-blue-900">
                <span className="font-semibold flex items-center gap-1.5">
                  <span>📅</span>
                  <span>Filtered: {formattedSelectedDate} ({filteredHearings.length})</span>
                </span>
                <button
                  onClick={() => setSelectedCalendarDate(null)}
                  className="text-blue-700 hover:text-blue-900 font-bold text-xs cursor-pointer ml-2"
                >
                  Show all
                </button>
              </div>
            )}
          </div>

          {/* Schedule List */}
          {isLoading ? (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-10 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Loading court hearings from Supabase...</p>
            </div>
          ) : filteredHearings.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl mx-auto">
                📅
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-800">
                  {selectedCalendarDate
                    ? `No hearings on ${formattedSelectedDate}`
                    : searchQuery || filterPeriod !== "all"
                    ? "No hearings match your filter"
                    : "No scheduled hearings"}
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  {selectedCalendarDate
                    ? "Click another date on the calendar or click 'Show all dates'."
                    : searchQuery || filterPeriod !== "all"
                    ? "Try resetting your search query or selecting 'All Hearings' tab."
                    : "You have no upcoming court hearings logged."}
                </p>
              </div>
              {selectedCalendarDate ? (
                <button
                  onClick={() => setSelectedCalendarDate(null)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Show All Dates
                </button>
              ) : searchQuery || filterPeriod !== "all" ? (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setFilterPeriod("all");
                  }}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  onClick={() => setIsAddHearingOpen(true)}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-xs"
                >
                  <span>+ Schedule Hearing</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHearings.map((h) => (
                <div
                  key={h.id}
                  className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Calendar Date Badge */}
                      <div className="flex flex-col items-center justify-center w-12 h-14 rounded-2xl bg-gradient-to-b from-blue-50 to-indigo-50 border border-blue-200/80 text-blue-700 shrink-0 text-center shadow-xs">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-blue-600 leading-tight">
                          {h.monthStr}
                        </span>
                        <span className="text-lg font-black text-slate-900 leading-none my-0.5">
                          {h.dayNum}
                        </span>
                        <span className="text-[8px] text-slate-500 font-semibold leading-tight">
                          {h.yearNum}
                        </span>
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full truncate max-w-[190px]">
                            {h.caseNumber}
                          </span>
                          {h.source === "case_records" && (
                            <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-1.5 py-0.5 rounded-full">
                              📁 Case Records
                            </span>
                          )}
                          {h.urgent && (
                            <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded uppercase">
                              Urgent
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600 font-medium truncate">
                          Client: <strong>{h.clientName}</strong>
                          {h.clientPhone && (
                            <span className="text-slate-500 font-normal ml-1">📞 {h.clientPhone}</span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 leading-snug">
                          {h.caseTitle}
                        </h4>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <div className="text-right">
                        <span className="text-[11px] font-bold text-slate-900 block bg-slate-100 px-2.5 py-0.5 rounded-lg whitespace-nowrap">
                          {h.time}
                        </span>
                        <span className="text-[10px] text-slate-500 mt-0.5 block whitespace-nowrap truncate max-w-[130px]">
                          {h.itemNo}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteHearing(h.id, h.caseTitle, h.source)}
                        title="Remove hearing"
                        className="w-6 h-6 mt-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer text-xs"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  {/* 3 Detail Blocks */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Court & Room</span>
                      <span className="font-bold text-slate-800 mt-0.5 block truncate text-[11px]">{h.court}</span>
                      <span className="text-slate-500 text-[10px] block truncate">{h.courtroom}</span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Bench</span>
                      <span className="font-bold text-slate-800 mt-0.5 block truncate text-[11px]">{h.bench}</span>
                      <span className="text-slate-500 text-[10px] block truncate">Assigned Division / Court</span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Stage of Hearing</span>
                      <span className="font-bold text-blue-700 mt-0.5 block truncate text-[11px]">{h.stage}</span>
                      <span className="text-slate-500 text-[10px] truncate block">{h.citations || "Citations logged"}</span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-[10px] text-slate-400 truncate max-w-[200px]">
                      ⚖️ Real-time hearing schedule indexed with AI Advisor
                    </span>
                    <Link
                      href={`/main/advisor?caseNumber=${encodeURIComponent(h.caseNumber || "")}&title=${encodeURIComponent(h.caseTitle || "")}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer shrink-0"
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
