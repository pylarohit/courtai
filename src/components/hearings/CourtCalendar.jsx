"use client";

import React, { useState, useEffect } from "react";

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export default function CourtCalendar({
  hearings = [],
  selectedDate = null,
  onSelectDate = () => {},
  onClearDate = () => {},
}) {
  const [currentDate, setCurrentDate] = useState(null);
  const [todayInfo, setTodayInfo] = useState({ day: null, month: null, year: null });

  useEffect(() => {
    const now = new Date();
    setCurrentDate(now);
    setTodayInfo({
      day: now.getDate(),
      month: now.getMonth(),
      year: now.getFullYear(),
    });
  }, []);

  if (!currentDate) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4 animate-pulse">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="h-6 w-36 bg-slate-100 rounded-xl" />
          <div className="h-8 w-28 bg-slate-100 rounded-xl" />
        </div>
        <div className="grid grid-cols-7 gap-2">
          {DAYS_OF_WEEK.map((d) => (
            <div key={d} className="h-5 bg-slate-100 rounded text-center" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-20 bg-slate-50 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  const prevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const jumpToToday = () => {
    const now = new Date();
    setCurrentDate(now);
    onSelectDate(now);
  };

  const isToday = (day) => {
    return (
      todayInfo.day === day &&
      todayInfo.month === currentMonth &&
      todayInfo.year === currentYear
    );
  };

  const isSelected = (day) => {
    if (!selectedDate) return false;
    return (
      selectedDate.getDate() === day &&
      selectedDate.getMonth() === currentMonth &&
      selectedDate.getFullYear() === currentYear
    );
  };

  // Find hearings for a specific day in the active month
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

  // Hearings in this current calendar month
  const thisMonthHearings = hearings.filter((h) => {
    if (!h.rawDate) return false;
    const d = new Date(h.rawDate);
    if (isNaN(d.getTime())) return false;
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  // Calculate total matrix cells (multiples of 7)
  const totalCells = Math.ceil((firstDayOfMonth + daysInMonth) / 7) * 7;
  const trailingDays = totalCells - (firstDayOfMonth + daysInMonth);

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
      {/* Calendar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg shrink-0">
            📅
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>{MONTH_NAMES[currentMonth]} {currentYear}</span>
              {thisMonthHearings.length > 0 && (
                <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full border border-blue-200/60">
                  {thisMonthHearings.length} {thisMonthHearings.length === 1 ? "Hearing" : "Hearings"}
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500">
              Click any date to filter the cause list on the right.
            </p>
          </div>
        </div>

        {/* Controls: Prev / Today / Next */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={jumpToToday}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            Today
          </button>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-0.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous Month"
              className="w-7 h-7 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 flex items-center justify-center text-sm font-bold transition-all cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next Month"
              className="w-7 h-7 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 flex items-center justify-center text-sm font-bold transition-all cursor-pointer"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* Weekday Names Header */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
        {DAYS_OF_WEEK.map((day, idx) => (
          <div
            key={day}
            className={`text-xs font-bold py-1.5 rounded-lg ${
              idx === 0 || idx === 6 ? "text-slate-400 bg-slate-50/50" : "text-slate-600 bg-slate-50"
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Day Cells Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {/* Leading Days (Previous Month) */}
        {Array.from({ length: firstDayOfMonth }).map((_, i) => {
          const dayNum = daysInPrevMonth - firstDayOfMonth + i + 1;
          return (
            <div
              key={`prev-${i}`}
              className="min-h-[72px] sm:min-h-[88px] p-1.5 sm:p-2 rounded-2xl bg-slate-50/40 border border-transparent text-slate-300 select-none flex flex-col justify-between"
            >
              <span className="text-xs font-medium text-slate-300">{dayNum}</span>
            </div>
          );
        })}

        {/* Current Month Days */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const today = isToday(day);
          const selected = isSelected(day);
          const dayHearings = getHearingsForDay(day);
          const hasHearings = dayHearings.length > 0;
          const hasUrgent = dayHearings.some((h) => h.urgent);

          return (
            <button
              type="button"
              key={`curr-${day}`}
              onClick={() => {
                if (selected) {
                  onClearDate();
                } else {
                  onSelectDate(new Date(currentYear, currentMonth, day));
                }
              }}
              className={`min-h-[72px] sm:min-h-[88px] p-1.5 sm:p-2 rounded-2xl border text-left transition-all relative flex flex-col justify-between cursor-pointer group ${
                selected
                  ? "bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/30 shadow-xs"
                  : today
                  ? "bg-blue-50/30 border-blue-300 hover:border-blue-400"
                  : hasHearings
                  ? "bg-white border-slate-200/90 hover:border-blue-400 shadow-xs"
                  : "bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50/50"
              }`}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between w-full">
                <span
                  className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                    today
                      ? "bg-blue-600 text-white shadow-xs"
                      : selected
                      ? "bg-blue-600 text-white"
                      : "text-slate-800 group-hover:text-blue-600"
                  }`}
                >
                  {day}
                </span>

                {hasHearings && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      hasUrgent
                        ? "bg-rose-100 text-rose-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {dayHearings.length}
                  </span>
                )}
              </div>

              {/* Day Content: Hearing Preview Pills */}
              <div className="w-full space-y-1 mt-1 overflow-hidden">
                {hasHearings ? (
                  dayHearings.slice(0, 2).map((h, idx) => (
                    <div
                      key={idx}
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md truncate transition-colors ${
                        h.urgent
                          ? "bg-rose-50 text-rose-700 border border-rose-200/80"
                          : "bg-blue-50 text-blue-800 border border-blue-200/60"
                      }`}
                      title={`${h.caseTitle} (${h.time})`}
                    >
                      <span className="truncate block">
                        {h.courtroom ? `${h.courtroom} • ` : ""}{h.caseTitle}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="h-4" />
                )}

                {dayHearings.length > 2 && (
                  <span className="text-[9px] font-bold text-slate-500 block truncate pl-0.5">
                    +{dayHearings.length - 2} more
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {/* Trailing Days (Next Month) */}
        {Array.from({ length: trailingDays }).map((_, i) => (
          <div
            key={`next-${i}`}
            className="min-h-[72px] sm:min-h-[88px] p-1.5 sm:p-2 rounded-2xl bg-slate-50/40 border border-transparent text-slate-300 select-none flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-300">{i + 1}</span>
          </div>
        ))}
      </div>

      {/* Calendar Footer & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-600 block" />
            <span className="text-slate-600 font-medium">Today</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-100 border border-blue-300 block" />
            <span className="text-slate-600 font-medium">Hearing Scheduled</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-100 border border-rose-300 block" />
            <span className="text-slate-600 font-medium">Urgent Matter</span>
          </div>
        </div>

        {selectedDate && (
          <button
            type="button"
            onClick={onClearDate}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer flex items-center gap-1"
          >
            <span>Show all dates</span>
            <span>✕</span>
          </button>
        )}
      </div>
    </div>
  );
}
