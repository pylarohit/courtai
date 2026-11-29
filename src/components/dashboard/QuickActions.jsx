"use client";

import React from "react";
import Link from "next/link";

export default function QuickActions() {
  return (
    <div className="space-y-3.5">
      {/* Header matching Clario: "Quick Actions ⌄" */}
      <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900 tracking-tight select-none">
        <span>Quick Actions</span>
        <span className="text-slate-400 text-xs font-normal">⌄</span>
      </div>

      {/* 3 Color-Accented Action Cards side-by-side matching Clario */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        
        {/* Card 1: Blue Left Accent (AI Judicial Advisor) */}
        <Link
          href="/main/advisor"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 border-l-4 border-l-blue-600 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group block cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg font-bold shrink-0 group-hover:scale-105 transition-transform">
              🎓
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                AI Legal Advisor
              </h4>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2.5 leading-relaxed line-clamp-2">
            Upload case files or ask legal queries for instant point-wise judicial intelligence.
          </p>
        </Link>

        {/* Card 2: Amber/Gold Left Accent (Case Records Portfolio) */}
        <Link
          href="/main/cases"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 border-l-4 border-l-amber-500 shadow-xs hover:border-amber-400 hover:shadow-md transition-all group block cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg font-bold shrink-0 group-hover:scale-105 transition-transform">
              📋
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-amber-600 transition-colors">
                Case Records
              </h4>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2.5 leading-relaxed line-clamp-2">
            Track client records, petition filings, and procedural stages with client contact details.
          </p>
        </Link>

        {/* Card 3: Pink/Rose Left Accent (Hearing Calendar) */}
        <Link
          href="/main/hearings"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 border-l-4 border-l-pink-500 shadow-xs hover:border-pink-400 hover:shadow-md transition-all group block cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center text-lg font-bold shrink-0 group-hover:scale-105 transition-transform">
              📅
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-pink-600 transition-colors">
                Hearing Calendar
              </h4>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2.5 leading-relaxed line-clamp-2">
            Monitor upcoming courtroom listings, assigned benches, and cause list item numbers.
          </p>
        </Link>

      </div>
    </div>
  );
}
