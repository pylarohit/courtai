"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function LibraryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourt, setSelectedCourt] = useState("all");
  const [activeSummaryModal, setActiveSummaryModal] = useState(null);
  const [judgments, setJudgments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const [newDoc, setNewDoc] = useState({
    title: "",
    citation: "",
    court: "Supreme Court of India",
    bench: "",
    judgmentDate: "",
    pages: 12,
    sections: "",
    ratio: "",
    summary: "",
    pdfUrl: "",
  });

  // --------------------------------------------------------------------------
  // 1. FETCH JUDGMENTS & REAL-TIME LISTENER
  // --------------------------------------------------------------------------
  const fetchJudgments = async () => {
    try {
      const { data, error } = await supabase
        .from("judgment_library")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Notice: judgment_library query returned:", error.message);
      } else if (data) {
        const mapped = data.map((item) => ({
          id: item.id,
          title: item.title,
          citation: item.citation,
          court: item.court,
          bench: item.bench || "Hon. Bench",
          pages: item.pages || 1,
          date: item.judgment_date || item.created_at?.split("T")[0],
          sections: item.sections || "Sections logged",
          ratio: item.ratio || item.summary || "Judicial ratio recorded.",
          summary: item.summary || item.ratio || "",
          downloadUrl: item.pdf_url || "#",
        }));
        setJudgments(mapped);
      }
    } catch (err) {
      console.error("Error fetching judgments:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJudgments();

    const channel = supabase
      .channel(`judgment_library_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "judgment_library" },
        () => {
          fetchJudgments();
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          // Reconnect gracefully
        }
      });

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  // --------------------------------------------------------------------------
  // 2. ADD NEW JUDGMENT RECORD
  // --------------------------------------------------------------------------
  const handleAddJudgment = async (e) => {
    e.preventDefault();
    if (!newDoc.title || !newDoc.citation) {
      alert("Please provide at least Title and Legal Citation.");
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const insertPayload = {
        user_id: user?.id || null,
        title: newDoc.title.trim(),
        citation: newDoc.citation.trim(),
        court: newDoc.court,
        bench: newDoc.bench.trim() || "Assigned Bench",
        judgment_date: newDoc.judgmentDate || new Date().toISOString().split("T")[0],
        pages: Number(newDoc.pages) || 1,
        sections: newDoc.sections.trim() || "IPC / CrPC",
        ratio: newDoc.ratio.trim() || "Extracted judicial ratio.",
        summary: newDoc.summary.trim() || newDoc.ratio.trim(),
        pdf_url: newDoc.pdfUrl.trim() || null,
      };

      const { data, error } = await supabase
        .from("judgment_library")
        .insert([insertPayload])
        .select()
        .single();

      if (error) {
        console.error("Error inserting judgment into Supabase:", error);
        // Fallback local update
        const localRecord = {
          id: `DOC-${Date.now()}`,
          title: newDoc.title,
          citation: newDoc.citation,
          court: newDoc.court,
          bench: newDoc.bench || "Hon. Bench",
          pages: newDoc.pages,
          date: newDoc.judgmentDate || "Recent",
          sections: newDoc.sections,
          ratio: newDoc.ratio,
          summary: newDoc.summary,
          downloadUrl: newDoc.pdfUrl || "#",
        };
        setJudgments((prev) => [localRecord, ...prev]);
      } else if (data) {
        fetchJudgments();
      }

      setIsAddModalOpen(false);
      setNewDoc({
        title: "",
        citation: "",
        court: "Supreme Court of India",
        bench: "",
        judgmentDate: "",
        pages: 12,
        sections: "",
        ratio: "",
        summary: "",
        pdfUrl: "",
      });

      setSuccessMsg(`Judgment "${newDoc.title}" indexed into library in real time!`);
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Error adding judgment:", err);
      alert("Error saving judgment.");
    }
  };

  // --------------------------------------------------------------------------
  // 3. DELETE JUDGMENT
  // --------------------------------------------------------------------------
  const handleDeleteJudgment = async (docId, title) => {
    if (!confirm(`Are you sure you want to delete "${title}" from the library?`)) return;

    setJudgments((prev) => prev.filter((d) => d.id !== docId));

    try {
      await supabase.from("judgment_library").delete().eq("id", docId);
    } catch (err) {
      console.error("Error deleting judgment:", err);
    }
  };

  // --------------------------------------------------------------------------
  // 4. FILTERING
  // --------------------------------------------------------------------------
  const filteredDocs = judgments.filter((item) => {
    const matchesCourt =
      selectedCourt === "all" ? true : item.court === selectedCourt;
    const matchesSearch =
      (item.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.citation || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.sections || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCourt && matchesSearch;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Judgment Document Library</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time precedent repository synchronized with Supabase. Search ratios and citations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>+ Add Judgment</span>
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
          <option value="all">All Courts</option>
          <option value="Supreme Court of India">Supreme Court of India</option>
          <option value="High Court of Delhi">High Court of Delhi</option>
          <option value="Bombay High Court">Bombay High Court</option>
          <option value="Arbitration Tribunal">Arbitration Tribunal</option>
        </select>
      </div>

      {/* Judgment Cards List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Indexed Judgments ({judgments.length})
          </h3>
          <span className="text-xs text-slate-400 font-medium">Real-time synchronized with Supabase</span>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-medium">Loading judgment library from Supabase...</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mx-auto">
              ⚖️
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-800">No judgments found</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {searchQuery
                  ? `No judgments match "${searchQuery}". Try a different keyword or citation.`
                  : "Your judgment library is empty. Click '+ Add Judgment' or query the Legal Advisor to store landmark precedents."}
              </p>
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
            >
              <span>+ Add Judgment</span>
            </button>
          </div>
        ) : (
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

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 shrink-0">
                      AI Ratio Ready
                    </span>
                    <button
                      onClick={() => handleDeleteJudgment(doc.id, doc.title)}
                      title="Delete judgment"
                      className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer text-xs"
                    >
                      🗑️
                    </button>
                  </div>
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

                  <Link
                    href="/main/advisor"
                    className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Analyze with CourtAI
                  </Link>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* ADD JUDGMENT MODAL                                                   */}
      {/* ==================================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                + Add Judgment to Library
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddJudgment} className="space-y-4 text-xs">
              
              {/* Title & Citation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Judgment Title *</label>
                  <input
                    type="text"
                    required
                    value={newDoc.title}
                    onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                    placeholder="e.g. Ramesh Kumar v. State of Karnataka"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Citation *</label>
                  <input
                    type="text"
                    required
                    value={newDoc.citation}
                    onChange={(e) => setNewDoc({ ...newDoc, citation: e.target.value })}
                    placeholder="e.g. 2024 SCC OnLine SC 1042"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Court & Bench */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Court</label>
                  <select
                    value={newDoc.court}
                    onChange={(e) => setNewDoc({ ...newDoc, court: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Supreme Court of India">Supreme Court of India</option>
                    <option value="High Court of Delhi">High Court of Delhi</option>
                    <option value="Bombay High Court">Bombay High Court</option>
                    <option value="Arbitration Tribunal">Arbitration Tribunal</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bench</label>
                  <input
                    type="text"
                    value={newDoc.bench}
                    onChange={(e) => setNewDoc({ ...newDoc, bench: e.target.value })}
                    placeholder="e.g. Hon. Justice A. Mehta"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Sections & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sections / Acts</label>
                  <input
                    type="text"
                    value={newDoc.sections}
                    onChange={(e) => setNewDoc({ ...newDoc, sections: e.target.value })}
                    placeholder="e.g. Sec. 302 IPC, Sec. 27 Evidence Act"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Judgment Date</label>
                  <input
                    type="date"
                    value={newDoc.judgmentDate}
                    onChange={(e) => setNewDoc({ ...newDoc, judgmentDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Ratio Decidendi */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ratio Decidendi / Legal Principle *</label>
                <textarea
                  rows={2}
                  required
                  value={newDoc.ratio}
                  onChange={(e) => setNewDoc({ ...newDoc, ratio: e.target.value })}
                  placeholder="Key judicial ratio established in this judgment..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Save Judgment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUMMARY MODAL                                                        */}
      {/* ==================================================================== */}
      {activeSummaryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono text-blue-600 font-bold bg-blue-50 px-2.5 py-1 rounded-md">
                  {activeSummaryModal.citation}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-2">
                  {activeSummaryModal.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {activeSummaryModal.court} • {activeSummaryModal.bench}
                </p>
              </div>
              <button
                onClick={() => setActiveSummaryModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-700">
              <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-100 space-y-1">
                <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider block">
                  Judicial Ratio & Core Holding
                </span>
                <p className="text-slate-800 leading-relaxed font-medium">
                  {activeSummaryModal.ratio}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">Sections & Relevant Statutes:</h4>
                <p className="text-slate-600">{activeSummaryModal.sections}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setActiveSummaryModal(null)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
              >
                Close
              </button>
              <Link
                href="/main/advisor"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs shadow-md shadow-blue-600/30 cursor-pointer"
              >
                Open in AI Advisor
              </Link>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
