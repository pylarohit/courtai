"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function LibraryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourt, setSelectedCourt] = useState("all");
  const [activeSummaryModal, setActiveSummaryModal] = useState(null);

  const judgments = [
    {
      id: "DOC-001",
      title: "Ramesh Kumar v. State of Karnataka & Anr.",
      citation: "2024 SCC OnLine SC 1042",
      court: "Supreme Court of India",
      bench: "Hon. Justice A. Mehta & Justice K. Ray",
      pages: 34,
      date: "14 Oct 2025",
      sections: "Sec. 302, 34 IPC, Sec. 27 Evidence Act",
      ratio: "Conviction set aside due to break in circumstantial chain. Recovery of weapon alone without corroborating ballistic testimony insufficient under Sec. 27 Evidence Act.",
      downloadUrl: "#",
    },
    {
      id: "DOC-002",
      title: "A.K. Sharma Infrastructure Ltd. v. Union of India",
      citation: "2024 DHC 4921",
      court: "High Court of Delhi",
      bench: "Hon. Justice D.K. Sharma",
      pages: 28,
      date: "15 Oct 2025",
      sections: "Sec. 34 Arbitration & Conciliation Act",
      ratio: "Appellate interference with domestic arbitral awards is restricted strictly to patent illegality. Tribunal's interpretation of commercial contractual clause upheld.",
      downloadUrl: "#",
    },
    {
      id: "DOC-003",
      title: "National Insurance Co. Ltd. v. Pranay Sethi",
      citation: "(2017) 16 SCC 680",
      court: "Supreme Court of India",
      bench: "Constitutional Bench (5 Judges)",
      pages: 42,
      date: "31 Oct 2017",
      sections: "Motor Vehicles Act Sec. 166, 168",
      ratio: "Landmark standardized formula for future prospects addition in fatal road accident motor compensation claims.",
      downloadUrl: "#",
    },
    {
      id: "DOC-004",
      title: "Arnesh Kumar v. State of Bihar",
      citation: "(2014) 8 SCC 273",
      court: "Supreme Court of India",
      bench: "Hon. Justice Chandramauli Kumar Prasad",
      pages: 18,
      date: "02 Jul 2014",
      sections: "Sec. 41 & 41A CrPC, Sec. 498A IPC",
      ratio: "Mandatory statutory guidelines prohibiting mechanical arrests in offences carrying imprisonment up to 7 years without reasoned notice under Sec. 41A CrPC.",
      downloadUrl: "#",
    },
  ];

  const filteredDocs = judgments.filter((item) => {
    const matchesCourt =
      selectedCourt === "all" ? true : item.court === selectedCourt;
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.citation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sections.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCourt && matchesSearch;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Judgment Document Library</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Search, review AI-generated ratio decidendi, and download authorized court judgments.
          </p>
        </div>
        <Link
          href="/main/cases"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all self-start sm:self-auto cursor-pointer"
        >
          View Client Cases →
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by case title, citation (e.g. 2024 SCC), sections..."
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:bg-white transition-all"
          />
          <svg className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <select
          value={selectedCourt}
          onChange={(e) => setSelectedCourt(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 rounded-2xl px-4 py-2.5 outline-none focus:border-blue-600 w-full sm:w-auto"
        >
          <option value="all">All Courts (Supreme & High Courts)</option>
          <option value="Supreme Court of India">Supreme Court of India</option>
          <option value="High Court of Delhi">High Court of Delhi</option>
        </select>
      </div>

      {/* Judgment Cards List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredDocs.map((doc) => (
          <div
            key={doc.id}
            className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                    {doc.court}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">{doc.citation}</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1.5">
                  {doc.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Decided: {doc.date} • Bench: {doc.bench} • {doc.pages} Pages
                </p>
              </div>

              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-auto shrink-0">
                AI Summary Available
              </span>
            </div>

            {/* AI Ratio Box */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Extracted Judicial Ratio
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">
                {doc.ratio}
              </p>
              <div className="pt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Sections Parsed:</span>
                <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded">
                  {doc.sections}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setActiveSummaryModal(doc)}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                View Full Analysis Modal →
              </button>

              <button
                onClick={() => alert(`Downloading PDF order for ${doc.title}`)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Download PDF ({doc.pages} Pgs)
              </button>
            </div>

          </div>
        ))}
      </div>

      {/* Modal View for Full Summary */}
      {activeSummaryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-slate-100 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  {activeSummaryModal.citation}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {activeSummaryModal.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveSummaryModal(null)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Ratio Decidendi:</h4>
                <p className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-blue-900">
                  {activeSummaryModal.ratio}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">Key Statutory References:</h4>
                <p>{activeSummaryModal.sections}</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">Court & Coram:</h4>
                <p>{activeSummaryModal.court} — {activeSummaryModal.bench}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                onClick={() => setActiveSummaryModal(null)}
                className="px-5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
              >
                Close Summary
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

