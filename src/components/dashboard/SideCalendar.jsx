"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function SideCalendar({ hearings = [] }) {
  const [currentDate, setCurrentDate] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [todayInfo, setTodayInfo] = useState({ day: null, month: null, year: null });

  useEffect(() => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
    setTodayInfo({
      day: now.getDate(),
      month: now.getMonth(),
      year: now.getFullYear(),
    });
  }, []);

  if (!currentDate) {
    return (
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 animate-pulse">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="h-5 w-20 bg-slate-100 rounded-lg" />
          <div className="h-5 w-28 bg-slate-100 rounded-lg" />
        </div>
        <div className="grid grid-cols-7 gap-1">
          {DAYS_OF_WEEK.map((d) => (
            <div key={d} className="h-4 bg-slate-100 rounded text-center" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-8 w-8 mx-auto bg-slate-50 rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // First day of current month & total days
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const monthName = currentDate.toLocaleDateString("en-US", { month: "long" });

  const prevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const isToday = (day) => {
    return (
      todayInfo.day === day &&
      todayInfo.month === currentMonth &&
      todayInfo.year === currentYear
    );
  };

  const isSelected = (day) => {
    return (
      selectedDate &&
      selectedDate.getDate() === day &&
      selectedDate.getMonth() === currentMonth &&
      selectedDate.getFullYear() === currentYear
    );
  };

  // Find hearings for a specific day in this month
  const getHearingsForDay = (day) => {
    return hearings.filter((h) => {
      if (!h.rawDate) return false;
      const d = new Date(h.rawDate);
      if (isNaN(d.getTime())) return false;
      return (
        d.getDate() === day &&
        d.getMonth() === currentMonth &&
        d.getFullYear() === currentYear
      );
    });
  };

  // Hearings for the currently selected date
  const selectedDayHearings = selectedDate ? getHearingsForDay(selectedDate.getDate()) : [];

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
      
      {/* Calendar Header matching Clario: "Calendar" on left, "< Month Year >" on right */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <h3 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
          Calendar
        </h3>
        
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <button
            onClick={prevMonth}
            aria-label="Previous Month"
            className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            ‹
          </button>
          
          <span className="min-w-[110px] text-center font-bold text-slate-800">
            {monthName} {currentYear}
          </span>
          
          <button
            onClick={nextMonth}
            aria-label="Next Month"
            className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            ›
          </button>
        </div>
      </div>

      {/* Days of Week Header */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {DAYS_OF_WEEK.map((day) => (
          <span
            key={day}
            className="text-[11px] font-semibold text-slate-400 py-1"
          >
            {day}
          </span>
        ))}
      </div>

      {/* Calendar Days Matrix */}
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {/* Leading empty spaces */}
        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
          <div key={`empty-${i}`} className="h-8" />
        ))}

        {/* Days of month */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const today = isToday(day);
          const selected = isSelected(day);
          const dayHearings = getHearingsForDay(day);
          const hasHearing = dayHearings.length > 0;

          return (
            <button
              key={day}
              onClick={() => setSelectedDate(new Date(currentYear, currentMonth, day))}
              className={`h-8 w-8 sm:h-8.5 sm:w-8.5 mx-auto rounded-full flex flex-col items-center justify-center relative font-semibold transition-all cursor-pointer ${
                today
                  ? "bg-blue-600 text-white shadow-sm font-bold"
                  : selected
                  ? "bg-blue-100 text-blue-800 font-bold"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="text-xs leading-none">{day}</span>
              
              {/* Event Dot if hearing scheduled */}
              {hasHearing && !today && (
                <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-blue-500" />
              )}
              {hasHearing && today && (
                <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend matching Clario: ● Today   ● Events */}
      <div className="flex items-center gap-4 pt-2 text-[11px] font-medium text-slate-500 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
          <span>Today</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
          <span>Hearings / Events</span>
        </div>
      </div>

      {/* Selected Day Hearing Details Preview */}
      <div className="pt-2">
        {selectedDayHearings.length > 0 ? (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Scheduled on {selectedDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}:
            </span>
            {selectedDayHearings.map((h) => (
              <div
                key={h.id}
                className="p-3 rounded-2xl bg-blue-50/80 border border-blue-200/70 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 truncate max-w-[170px]">
                    {h.caseTitle}
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-white text-blue-700 px-1.5 py-0.5 rounded">
                    {h.itemNo || "Scheduled"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 truncate">
                  🏛️ {h.court} • {h.courtroom || "Courtroom 1"}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500">
                    ⏰ {h.time || "10:30 AM"}
                  </span>
                  <Link
                    href={`/main/advisor?caseNumber=${encodeURIComponent(h.caseNumber || "")}&title=${encodeURIComponent(h.caseTitle || "")}`}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    View Brief →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <p className="text-xs text-slate-500 font-medium">
              No hearings on {selectedDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
            </p>
            <Link
              href="/main/hearings"
              className="text-[11px] text-blue-600 font-semibold hover:underline block mt-1"
            >
              View Full Cause List Calendar →
            </Link>
          </div>
        )}
      </div>

    </div>
  );
}
