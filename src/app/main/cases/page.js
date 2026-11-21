"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function CasesPage() {
  const [caseFilter, setCaseFilter] = useState("all"); // "all" | "pending" | "completed"
  const [caseSearch, setCaseSearch] = useState("");
  const [isAddCaseOpen, setIsAddCaseOpen] = useState(false);
  const [caseSuccessMsg, setCaseSuccessMsg] = useState("");

  const [casesList, setCasesList] = useState([
    {
      id: "CASE-2024-001",
      clientName: "Rajesh Varma",
      clientPhone: "+91 98201 54321",
      caseTitle: "Varma v. State of Maharashtra & Anr.",
      caseNumber: "CRL-A/1042/2024",
      court: "Supreme Court of India",
      category: "Criminal Appeal",
      status: "pending",
      filingDate: "12 Jan 2024",
      nextHearing: "28 Nov 2026",
      bench: "Hon. Justice A. Mehta & Justice K. Ray",
      stage: "Final Arguments",
      summary: "Challenge against High Court conviction under Sec. 302/34 IPC based on circumstantial chain.",
    },
    {
      id: "CASE-2024-002",
      clientName: "Adani Logistics Ltd. (Rep. S. Rao)",
      clientPhone: "+91 94450 12389",
      caseTitle: "Adani Logistics v. Inland Rail Corp.",
      caseNumber: "ARB-P/492/2023",
      court: "Delhi High Court",
      category: "Commercial Arbitration",
      status: "completed",
      filingDate: "04 Mar 2023",
      nextHearing: "Disposed on 15 Oct 2025",
      bench: "Hon. Justice D.K. Sharma",
      stage: "Award Granted & Executed",
      summary: "Arbitral dispute under Sec. 34 for liquidated damages claim. Court upheld arbitral tribunal award in client's favor.",
    },
    {
      id: "CASE-2024-003",
      clientName: "Sunita Sharma",
      clientPhone: "+91 97110 88234",
      caseTitle: "Sharma v. Union of India & Ors.",
      caseNumber: "WP(C)/8129/2024",
      court: "High Court of Delhi",
      category: "Constitutional Writ",
      status: "pending",
      filingDate: "18 Aug 2024",
      nextHearing: "14 Dec 2026",
      bench: "Division Bench 2",
      stage: "Counter Affidavit Awaited",
      summary: "Writ petition under Art. 226 challenging arbitrary administrative acquisition of ancestral property.",
    },
    {
      id: "CASE-2024-004",
      clientName: "Vikramaditya Roy",
      clientPhone: "+91 98104 77312",
      caseTitle: "Roy v. Central Bureau of Investigation",
      caseNumber: "BAIL-APP/1190/2024",
      court: "Delhi High Court",
      category: "Bail Matter",
      status: "completed",
      filingDate: "20 May 2024",
      nextHearing: "Disposed on 02 Aug 2025",
      bench: "Hon. Justice M.K. Jain",
      stage: "Regular Bail Granted",
      summary: "Regular bail petition under Sec. 439 CrPC. Bail allowed on condition of furnishing surety.",
    },
    {
      id: "CASE-2024-005",
      clientName: "Ananya Deshmukh",
      clientPhone: "+91 99230 45678",
      caseTitle: "Deshmukh v. Deshmukh & Ors.",
      caseNumber: "MAT-APP/334/2024",
      court: "Principal Family Court, Saket",
      category: "Matrimonial & Custody",
      status: "pending",
      filingDate: "05 Feb 2024",
      nextHearing: "05 Dec 2026",
      bench: "Presiding Judge Sh. V. Gupta",
      stage: "Mediation Report Pending",
      summary: "Interim child custody and maintenance application under Hindu Marriage Act.",
    },
    {
      id: "CASE-2024-006",
      clientName: "Kisan Agro Exports Pvt. Ltd.",
      clientPhone: "+91 98900 11223",
      caseTitle: "Kisan Agro v. Customs & Excise Commissioner",
      caseNumber: "CESTAT/DEL/2281/2023",
      court: "Customs, Excise & Service Tax Tribunal",
      category: "Taxation & Trade",
      status: "completed",
      filingDate: "11 Nov 2023",
      nextHearing: "Disposed on 18 Sep 2025",
      bench: "Technical Member Bench",
      stage: "Duty Demand Quashed",
      summary: "Appeal against wrongful custom tariff classification. Appellate tribunal quashed penalty order in full.",
    },
  ]);

  const [newCase, setNewCase] = useState({
    clientName: "",
    clientPhone: "",
    caseTitle: "",
    caseNumber: "",
    court: "Supreme Court of India",
    category: "Criminal Appeal",
    status: "pending",
    nextHearing: "",
    summary: "",
  });

  const handleAddCase = (e) => {
    e.preventDefault();
    if (!newCase.clientName || !newCase.caseTitle || !newCase.caseNumber) {
      alert("Please fill in Client Name, Case Title, and Case Number.");
      return;
    }

    const createdRecord = {
      id: `CASE-2024-00${casesList.length + 1}`,
      clientName: newCase.clientName,
      clientPhone: newCase.clientPhone || "Not Provided",
      caseTitle: newCase.caseTitle,
      caseNumber: newCase.caseNumber,
      court: newCase.court,
      category: newCase.category,
      status: newCase.status,
      filingDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      nextHearing: newCase.nextHearing || (newCase.status === "completed" ? "Disposed" : "Date Awaited"),
      bench: "Assigned Bench",
      stage: newCase.status === "completed" ? "Final Judgment Delivered" : "Under Proceedings",
      summary: newCase.summary || "Case matter recorded for client.",
    };

    setCasesList([createdRecord, ...casesList]);
    setIsAddCaseOpen(false);
    setNewCase({
      clientName: "",
      clientPhone: "",
      caseTitle: "",
      caseNumber: "",
      court: "Supreme Court of India",
      category: "Criminal Appeal",
      status: "pending",
      nextHearing: "",
      summary: "",
    });

    setCaseSuccessMsg(`Case record for ${createdRecord.clientName} created successfully!`);
    setTimeout(() => setCaseSuccessMsg(""), 3500);
  };

  const handleToggleStatus = (caseId) => {
    setCasesList((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              status: c.status === "pending" ? "completed" : "pending",
              stage: c.status === "pending" ? "Final Order Passed" : "Hearing Pending",
              nextHearing: c.status === "pending" ? "Disposed" : "Date to be listed",
            }
          : c
      )
    );
  };

  const filteredCases = casesList.filter((item) => {
    const matchesFilter =
      caseFilter === "all" ? true : item.status === caseFilter;
    const matchesSearch =
      item.clientName.toLowerCase().includes(caseSearch.toLowerCase()) ||
      item.caseTitle.toLowerCase().includes(caseSearch.toLowerCase()) ||
      item.caseNumber.toLowerCase().includes(caseSearch.toLowerCase()) ||
      item.court.toLowerCase().includes(caseSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const pendingCount = casesList.filter((c) => c.status === "pending").length;
  const completedCount = casesList.filter((c) => c.status === "completed").length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Client Case Records
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Keep and track detailed case dossiers organized by client name, court jurisdiction, and disposal status.
          </p>
        </div>
        
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsAddCaseOpen(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>+ Add New Case</span>
          </button>
        </div>
      </div>

      {/* Success Toast */}
      {caseSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs sm:text-sm font-semibold animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 font-bold">✓</span>
            <span>{caseSuccessMsg}</span>
          </div>
          <button
            onClick={() => setCaseSuccessMsg("")}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        
        {/* 3 Status Filter Pills */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCaseFilter("all")}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
              caseFilter === "all"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>All Cases</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
              caseFilter === "all" ? "bg-white/20 text-white" : "bg-white text-slate-700 shadow-xs"
            }`}>
              {casesList.length}
            </span>
          </button>

          <button
            onClick={() => setCaseFilter("pending")}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
              caseFilter === "pending"
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>Pending</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
              caseFilter === "pending" ? "bg-white/20 text-white" : "bg-white text-amber-800 shadow-xs"
            }`}>
              {pendingCount}
            </span>
          </button>

          <button
            onClick={() => setCaseFilter("completed")}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
              caseFilter === "completed"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/60"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Completed</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${
              caseFilter === "completed" ? "bg-white/20 text-white" : "bg-white text-emerald-800 shadow-xs"
            }`}>
              {completedCount}
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={caseSearch}
            onChange={(e) => setCaseSearch(e.target.value)}
            placeholder="Search by client name, case number, or title..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:bg-white transition-all"
          />
          <svg className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

      </div>

      {/* Case Cards Grid */}
      <div className="grid grid-cols-1 gap-4">
        {filteredCases.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-xl mx-auto mb-3">
              📁
            </div>
            <h3 className="font-bold text-slate-800 text-base">No cases found</h3>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your status filter or search query.</p>
          </div>
        ) : (
          filteredCases.map((caseItem) => (
            <div
              key={caseItem.id}
              className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all space-y-4"
            >
              {/* Top Header of Card: Client Name & Status Badge */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                    {caseItem.clientName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Client</span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-none">
                        {caseItem.clientName}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Contact: <span className="text-slate-700 font-medium">{caseItem.clientPhone}</span>
                    </p>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {caseItem.status === "completed" ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 shadow-2xs">
                      <span>✓</span>
                      <span>Completed / Disposed</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1.5 shadow-2xs">
                      <span>⏳</span>
                      <span>Pending in Court</span>
                    </span>
                  )}
                  <span className="text-xs font-mono text-slate-400 font-semibold">
                    {caseItem.caseNumber}
                  </span>
                </div>
              </div>

              {/* Middle: Case Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="md:col-span-2 space-y-1.5">
                  <h4 className="text-sm font-bold text-slate-900">
                    {caseItem.caseTitle}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {caseItem.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-semibold text-[11px]">
                      {caseItem.category}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Court: <strong className="text-slate-700">{caseItem.court}</strong>
                    </span>
                    <span className="text-[11px] text-slate-400">•</span>
                    <span className="text-[11px] text-slate-500">
                      Bench: {caseItem.bench}
                    </span>
                  </div>
                </div>

                {/* Dates & Timeline Box */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex flex-col justify-between space-y-2">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Current Stage</span>
                    <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                      {caseItem.stage}
                    </span>
                  </div>
                  <div className="border-t border-slate-200/60 pt-2 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">
                        {caseItem.status === "completed" ? "Disposal Date" : "Next Hearing"}
                      </span>
                      <span className={`text-xs font-bold mt-0.5 block ${
                        caseItem.status === "completed" ? "text-emerald-700" : "text-rose-600"
                      }`}>
                        {caseItem.nextHearing}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Filed On</span>
                      <span className="text-xs text-slate-600 font-medium mt-0.5 block">
                        {caseItem.filingDate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleStatus(caseItem.id)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {caseItem.status === "completed" ? "↺ Reopen as Pending" : "✓ Mark as Completed"}
                  </button>
                  <Link
                    href="/main/library"
                    className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    View Judgment Files
                  </Link>
                </div>

                <span className="text-[11px] text-slate-400 font-mono">
                  ID: {caseItem.id}
                </span>
              </div>

            </div>
          ))
        )}
      </div>

      {/* Add New Case Modal */}
      {isAddCaseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-slate-100 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add New Case Record</h3>
                <p className="text-xs text-slate-500 mt-0.5">Register a new client legal matter into CourtAI</p>
              </div>
              <button
                onClick={() => setIsAddCaseOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCase} className="space-y-4">
              
              {/* Client Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Varma / ABC Corp."
                    value={newCase.clientName}
                    onChange={(e) => setNewCase({ ...newCase, clientName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Client Phone / Contact
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98..."
                    value={newCase.clientPhone}
                    onChange={(e) => setNewCase({ ...newCase, clientPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              {/* Case Title & Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Case Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Petitioner v. Respondent"
                    value={newCase.caseTitle}
                    onChange={(e) => setNewCase({ ...newCase, caseTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Case / Appeal Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CRL-A/1042/2024"
                    value={newCase.caseNumber}
                    onChange={(e) => setNewCase({ ...newCase, caseNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Court & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Court / Forum
                  </label>
                  <select
                    value={newCase.court}
                    onChange={(e) => setNewCase({ ...newCase, court: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value="Supreme Court of India">Supreme Court of India</option>
                    <option value="Delhi High Court">Delhi High Court</option>
                    <option value="Bombay High Court">Bombay High Court</option>
                    <option value="District Court Saket">District Court Saket</option>
                    <option value="NCLT / NCLAT">NCLT / NCLAT</option>
                    <option value="Consumer Forum">Consumer Forum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={newCase.status}
                    onChange={(e) => setNewCase({ ...newCase, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value="pending">Pending (Active Proceedings)</option>
                    <option value="completed">Completed / Disposed</option>
                  </select>
                </div>
              </div>

              {/* Next Hearing Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Next Hearing Date / Target
                </label>
                <input
                  type="text"
                  placeholder="e.g. 15 Dec 2026 or Date Awaited"
                  value={newCase.nextHearing}
                  onChange={(e) => setNewCase({ ...newCase, nextHearing: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              {/* Summary Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Case Notes & Legal Summary
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief description of client matter, sections invoked..."
                  value={newCase.summary}
                  onChange={(e) => setNewCase({ ...newCase, summary: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white resize-none"
                />
              </div>

              {/* Submit */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCaseOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md shadow-blue-600/20"
                >
                  Save Case Record
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

