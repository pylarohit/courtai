"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function HearingsPage() {
  const [hearings, setHearings] = useState([
    {
      id: "H-1",
      caseTitle: "State of Delhi v. Arvind & Ors.",
      caseNumber: "BAIL-APP/1190/2026",
      clientName: "Arvind Kumar",
      court: "High Court of Delhi",
      courtroom: "Courtroom 4",
      bench: "Hon. Justice Singhal",
      time: "Tomorrow, 10:30 AM",
      itemNo: "Item No. 12 (Supplementary List)",
      stage: "Final Arguments on Bail",
      urgent: true,
      citations: "Sec. 439 CrPC, Art. 21 Constitution",
    },
    {
      id: "H-2",
      caseTitle: "Ramesh Kumar v. State of Karnataka",
      caseNumber: "CRL-A/1042/2024",
      clientName: "Rajesh Varma",
      court: "Supreme Court of India",
      courtroom: "Courtroom 2",
      bench: "Hon. Justice A. Mehta & Justice K. Ray",
      time: "28 Nov 2026, 02:00 PM",
      itemNo: "Item No. 34 (Regular Hearing)",
      stage: "Part-Heard Final Arguments",
      urgent: false,
      citations: "Sec. 302/34 IPC, Sec. 27 Evidence Act",
    },
    {
      id: "H-3",
      caseTitle: "Ananya Deshmukh v. Deshmukh & Ors.",
      caseNumber: "MAT-APP/334/2024",
      clientName: "Ananya Deshmukh",
      court: "Principal Family Court, Saket",
      courtroom: "Courtroom 101",
      bench: "Presiding Judge Sh. V. Gupta",
      time: "05 Dec 2026, 11:15 AM",
      itemNo: "Item No. 8",
      stage: "Submission of Counselor Mediation Report",
      urgent: false,
      citations: "Sec. 24 & 26 Hindu Marriage Act",
    },
    {
      id: "H-4",
      caseTitle: "Sharma v. Union of India & Ors.",
      caseNumber: "WP(C)/8129/2024",
      clientName: "Sunita Sharma",
      court: "High Court of Delhi",
      courtroom: "Courtroom 1",
      bench: "Hon. Chief Justice Bench (DB-2)",
      time: "14 Dec 2026, 10:30 AM",
      itemNo: "Item No. 19",
      stage: "Consideration of Counter Affidavit",
      urgent: false,
      citations: "Art. 226 Constitution, Land Acquisition Act",
    },
  ]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Upcoming Court Hearings</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Synchronized hearing diary with courtroom number, bench, item numbers, and case briefing status.
          </p>
        </div>
        <Link
          href="/main/cases"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all self-start sm:self-auto cursor-pointer"
        >
          View Client Cases →
        </Link>
      </div>

      {/* Urgent Alert Banner */}
      <div className="p-5 rounded-3xl bg-rose-50 border border-rose-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-md shadow-rose-600/30">
            🔔
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded uppercase tracking-wider">
                Urgent Matter
              </span>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Tomorrow: State of Delhi v. Arvind & Ors.
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              High Court of Delhi • Courtroom 4 • Hon. Justice Singhal • Scheduled for <strong>10:30 AM</strong> (Item No. 12).
            </p>
          </div>
        </div>

        <Link
          href="/main/cases"
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm self-start md:self-auto"
        >
          Client Dossier
        </Link>
      </div>

      {/* Hearings Schedule List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          Scheduled Court Appearances
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {hearings.map((h) => (
            <div
              key={h.id}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                      {h.caseNumber}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">Client: {h.clientName}</span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mt-1.5">
                    {h.caseTitle}
                  </h4>
                </div>
                <div className="text-right self-start sm:self-auto">
                  <span className="text-xs font-bold text-slate-900 block bg-slate-100 px-3 py-1 rounded-xl">
                    {h.time}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    {h.itemNo}
                  </span>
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
                  <span className="text-slate-500 text-[11px]">Division / Single Bench</span>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Stage of Hearing</span>
                  <span className="font-bold text-blue-700 mt-0.5 block">{h.stage}</span>
                  <span className="text-slate-500 text-[11px]">{h.citations}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-400">
                  ⚖️ Brief prepared and citations indexed with AI Advisor
                </span>
                <Link
                  href="/main/advisor"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Prepare Arguments with AI →
                </Link>
              </div>

            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

