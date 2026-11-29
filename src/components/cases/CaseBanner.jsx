"use client";

import React from "react";
import Link from "next/link";

export default function CaseBanner({ onAddCaseClick }) {
  return (
    <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 md:p-10 bg-gradient-to-r from-[#0B132B] via-[#16213E] to-[#0F3460] border border-slate-800 shadow-lg text-white">
      {/* Subtle ambient lighting */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
        
        {/* Left: Heading, Description & Actions */}
        <div className="space-y-3 max-w-xl">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 shadow-2xs">
            Litigation Portfolio & Case Records
          </span>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            Manage & Track Client Case Files
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Maintain comprehensive client dossiers, pleadings, evidence exhibits, and procedural stages synchronized with judicial cause lists and AI legal intelligence.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onAddCaseClick}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-lg shadow-blue-600/30 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>+ Add New Case</span>
            </button>

            <Link
              href="/main/advisor"
              className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs sm:text-sm font-semibold border border-white/20 transition-all cursor-pointer shadow-sm"
            >
              <span>Launch AI Advisor →</span>
            </Link>
          </div>
        </div>

        {/* Right: Glassmorphic Case Card Preview */}
        <div className="self-center md:self-auto">
          <div className="relative w-48 h-44 sm:w-60 sm:h-52 flex items-center justify-center shrink-0">
            {/* Glow Backlight */}
            <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-2xl" />

            <div className="relative bg-slate-900/90 backdrop-blur-md border border-slate-700/80 p-4 rounded-3xl shadow-2xl space-y-2.5 w-full max-w-[250px]">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-blue-500/20 px-2.5 py-0.5 rounded-full border border-blue-400/30">
                  Active Case File
                </span>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  In Progress
                </span>
              </div>

              <div className="space-y-0.5">
                <p className="text-xs font-bold text-white line-clamp-1">
                  Mehta v. Northstar Solutions
                </p>
                <p className="text-[10px] text-slate-400">
                  📞 +91 98765 43210 • Client Record
                </p>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-300 bg-slate-800/80 p-2 rounded-xl border border-slate-700/60">
                <span>Stage: Final Arguments</span>
                <span className="text-blue-400 font-bold">Courtroom 1</span>
              </div>

              <div className="flex items-center gap-1.5 pt-0.5 text-[11px] font-bold text-emerald-400">
                <span>✓</span>
                <span>Precedents & Citations Verified</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
