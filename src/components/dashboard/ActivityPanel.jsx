"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ActivityPanel({ hearings = [], recentCases = [] }) {
  const [activeTab, setActiveTab] = useState("hearings"); // "hearings" | "cases"
  const [searchQuery, setSearchQuery] = useState("");

  const filteredHearings = hearings.filter((h) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (h.caseTitle || "").toLowerCase().includes(q) ||
      (h.caseNumber || "").toLowerCase().includes(q) ||
      (h.court || "").toLowerCase().includes(q)
    );
  });

  const filteredCases = recentCases.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (c.case_title || "").toLowerCase().includes(q) ||
      (c.case_number || "").toLowerCase().includes(q) ||
      (c.client_name || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
      
      {/* Header matching Clario: "Activity" on left, pulse/activity icon on right */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <h3 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
          Activity
        </h3>
        <span className="text-slate-400 text-sm">📈</span>
      </div>

      {/* Search Input matching Clario */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search activity..."
          className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 transition-all placeholder:text-slate-400"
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

      {/* Tabs matching Clario: e.g. "Hearings" and "Recent Cases" */}
      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => setActiveTab("hearings")}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "hearings"
              ? "bg-white text-blue-700 shadow-xs font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Hearings ({hearings.length})
        </button>
        <button
          onClick={() => setActiveTab("cases")}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "cases"
              ? "bg-white text-blue-700 shadow-xs font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Recent Matters ({recentCases.length})
        </button>
      </div>

      {/* Activity List */}
      <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-0.5 scrollbar-none">
        {activeTab === "hearings" ? (
          filteredHearings.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400 space-y-1">
              <p>No scheduled hearings found.</p>
              <Link
                href="/main/hearings"
                className="text-blue-600 font-semibold hover:underline block text-[11px]"
              >
                + Schedule Court Hearing
              </Link>
            </div>
          ) : (
            filteredHearings.slice(0, 5).map((h) => (
              <Link
                key={h.id}
                href={`/main/advisor?caseNumber=${encodeURIComponent(h.caseNumber || "")}&title=${encodeURIComponent(h.caseTitle || "")}`}
                className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group block"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                    ⚖️
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                      {h.caseTitle}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {h.court} • {h.courtroom || "Courtroom 1"}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2">
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full block">
                    {h.itemNo || "Scheduled"}
                  </span>
                  <span className="text-[9px] text-slate-400 block mt-0.5">
                    {h.time?.split(",")[0] || "Upcoming"}
                  </span>
                </div>
              </Link>
            ))
          )
        ) : (
          filteredCases.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400 space-y-1">
              <p>No recent case records.</p>
              <Link
                href="/main/cases"
                className="text-blue-600 font-semibold hover:underline block text-[11px]"
              >
                + Register New Case
              </Link>
            </div>
          ) : (
            filteredCases.slice(0, 5).map((c) => (
              <Link
                key={c.id}
                href="/main/cases"
                className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group block"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {(c.client_name || "C").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                      {c.case_title}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      Client: {c.client_name}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2">
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full block uppercase ${
                      c.status === "completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {c.status}
                  </span>
                  <span className="text-[9px] text-slate-400 block mt-0.5 font-mono">
                    {c.case_number}
                  </span>
                </div>
              </Link>
            ))
          )
        )}
      </div>

    </div>
  );
}
