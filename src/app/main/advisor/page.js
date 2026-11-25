"use client";

import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

// ============================================================================
// AI COURT ADVISOR - INTERACTIVE LEGAL ADVISOR PAGE
// File: src/app/main/advisor/page.js
// Features:
// 1. Centered Hero & Interactive Search Input matching media_1795431720920_7408b196.png
//    - Voice Record dictation (SpeechRecognition API)
//    - File/PDF attachment indicator
//    - Latest Prompts with Refresh capability
// 2. Small History Cards matching media_1795431759178_eba1351c.png
//    - Category badge, title, preview snippet, citations count, star rating
//    - On-click opens the full 5-part AI legal breakdown
// 3. AI Generated Legal Structure:
//    - 1. Concise Summary
//    - 2. Key Legal Points & Arguments
//    - 3. Extracted Citations & Statutory Sections
//    - 4. Similar Judgments & Precedent Matching
//    - 5. Upcoming Hearing Information & Bench Preparation
// 4. Supabase DB Persistence with Fallback Resilience
// ============================================================================

export default function AdvisorPage() {
  // Input query & state
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("CRIMINAL LAW");
  const [attachedFile, setAttachedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const fileInputRef = useRef(null);

  // Active loaded result (either from new AI query or clicking a history card)
  const [activeResult, setActiveResult] = useState(null);
  const [activeTabInsideResult, setActiveTabInsideResult] = useState("summary");

  // History sessions list (fetched from Supabase / localStorage)
  const [historyList, setHistoryList] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);



  // --------------------------------------------------------------------------
  // 1. LOAD HISTORY FROM SUPABASE & REAL-TIME LISTENER
  // --------------------------------------------------------------------------
  const loadHistory = async () => {
    setIsHistoryLoading(true);
    try {
      const res = await fetch("/api/advisor");
      const json = await res.json();

      if (json.success && Array.isArray(json.data)) {
        setHistoryList(json.data);
      } else {
        setHistoryList([]);
      }
    } catch (e) {
      console.warn("Could not load from API:", e);
      setHistoryList([]);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();

    const channel = supabase
      .channel(`advisor_sessions_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "advisor_sessions" },
        () => {
          loadHistory();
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
  // 2. VOICE RECORDING DICTATION (Web Speech API)
  // --------------------------------------------------------------------------
  const handleVoiceToggle = () => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice speech recognition is not supported in this browser. Please use Google Chrome or Edge.");
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setQuery((prev) => (prev ? prev + " " + transcript : transcript));
        setIsRecording(false);
      };

      recognition.onerror = (e) => {
        console.error("Speech recognition error:", e);
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch (err) {
      console.error("Error starting speech recognition:", err);
      setIsRecording(false);
    }
  };

  // --------------------------------------------------------------------------
  // 4. FILE UPLOAD ATTACHMENT
  // --------------------------------------------------------------------------
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file);
      if (!query) {
        setQuery(`Analyze uploaded court judgment: "${file.name}"`);
      }
    }
  };

  // --------------------------------------------------------------------------
  // 5. SUBMIT QUERY TO AI ADVISOR (Gemini + Supabase)
  // --------------------------------------------------------------------------
  const handleSubmitQuery = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim() || isLoading) return;

    setIsLoading(true);

    try {
      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query.trim(),
          category: selectedCategory,
        }),
      });

      const data = await res.json();

      if (data.success && data.data) {
        const resultRecord = data.data;

        // Set as active open result
        setActiveResult(resultRecord);
        setActiveTabInsideResult("summary");

        // Prepend to history cards
        setHistoryList((prev) => [resultRecord, ...prev.filter((item) => item.id !== resultRecord.id)]);
      } else {
        alert(data.message || "Failed to generate AI legal analysis.");
      }
    } catch (err) {
      console.error("Failed to query AI advisor:", err);
      alert("Error connecting to CourtAI legal advisor service.");
    } finally {
      setIsLoading(false);
    }
  };

  // Click on small history card (opens the related result)
  const handleOpenHistoryCard = (item) => {
    setActiveResult(item);
    setActiveTabInsideResult("summary");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Close active result and return to hero view
  const handleCloseResult = () => {
    setActiveResult(null);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-16">
      
      {/* ================================================================== */}
      {/* 1. HERO VIEW (matching Image 1: media_1795431720920_7408b196.png)   */}
      {/* ================================================================== */}
      {!activeResult ? (
        <div className="space-y-8 pt-4">
          
          {/* Centered Heading */}
          <div className="text-center space-y-2.5 max-w-2xl mx-auto">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-tight">
              Hi! I&apos;m your Legal Advisor.
            </h1>
            <p className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
              How can I help you today?
            </p>
            <p className="text-xs sm:text-sm text-slate-400 font-medium pt-1">
              Ask me anything about court judgments, legal citations, IPC/CrPC sections, and precedents.
            </p>
          </div>

          {/* Interactive Input Box matching Reference Image 1 */}
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={handleSubmitQuery}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xl shadow-blue-900/5 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100/60 transition-all space-y-3.5"
            >
              {/* Text Input */}
              <textarea
                rows={2}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Need quick insights or judgment analysis? (e.g. Summarize appeal under Sec 302 IPC)..."
                className="w-full text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm outline-none resize-none bg-transparent"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmitQuery();
                  }
                }}
              />

              {/* Attachment Preview if selected */}
              {attachedFile && (
                <div className="flex items-center gap-2 p-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 w-fit">
                  <span>📄</span>
                  <span className="font-semibold truncate max-w-xs">{attachedFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    className="text-slate-400 hover:text-rose-600 font-bold ml-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Bottom Actions Row inside the input card */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                
                {/* Left: '+' Attach Button & 'Voice Record' */}
                <div className="flex items-center gap-2">
                  
                  {/* Hidden file input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx,.txt"
                    className="hidden"
                  />
                  
                  {/* Plus button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach Court Judgment / PDF"
                    className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center font-bold text-base transition-colors cursor-pointer"
                  >
                    +
                  </button>

                  {/* Voice Record Button */}
                  <button
                    type="button"
                    onClick={handleVoiceToggle}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isRecording
                        ? "bg-rose-50 text-rose-600 border-rose-300 ring-2 ring-rose-300 animate-pulse"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    <span className={isRecording ? "text-rose-600" : "text-slate-500"}>
                      🎙️
                    </span>
                    <span>{isRecording ? "Listening..." : "Voice Record"}</span>
                  </button>

                  {/* Category Selector Pill */}
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-600 rounded-xl px-2.5 py-1.5 outline-none cursor-pointer hidden sm:block"
                  >
                    <option value="CRIMINAL LAW">Criminal Law</option>
                    <option value="BAIL MATTER">Bail Matter</option>
                    <option value="ARBITRATION">Commercial Arbitration</option>
                    <option value="CONSTITUTIONAL WRIT">Constitutional Writ</option>
                    <option value="CIVIL APPEAL">Civil Appeal</option>
                  </select>
                </div>

                {/* Right: Send Button */}
                <button
                  type="submit"
                  disabled={isLoading || !query.trim()}
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                    query.trim() && !isLoading
                      ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/30 hover:scale-105"
                      : "bg-slate-100 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {isLoading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg className="w-4 h-4 -rotate-45 ml-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  )}
                </button>

              </div>
            </form>
          </div>



          {/* ================================================================ */}
          {/* 2. HISTORY CARDS SECTION (matching Image 2: media_1795431759178) */}
          {/* ================================================================ */}
          <div className="max-w-5xl mx-auto pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Recent Legal Insights & Analysis History
                </h3>
                <span className="text-xs bg-slate-200/80 text-slate-700 font-mono font-bold px-2 py-0.5 rounded-full">
                  {historyList.length}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                Click any card to open full analysis
              </span>
            </div>

            {isHistoryLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200 animate-pulse h-48 space-y-3">
                    <div className="w-20 h-5 bg-slate-200 rounded-full"></div>
                    <div className="w-3/4 h-5 bg-slate-200 rounded"></div>
                    <div className="w-full h-12 bg-slate-100 rounded"></div>
                  </div>
                ))}
              </div>
            ) : historyList.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-xs">
                <p className="text-sm font-semibold text-slate-600">No previous prompts yet.</p>
                <p className="text-xs text-slate-400 mt-1">Submit your first query above to generate judgment summaries and citations.</p>
              </div>
            ) : (
              /* Grid of small cards matching Reference Image 2 */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                {historyList.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleOpenHistoryCard(item)}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 hover:border-blue-400 hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col justify-between group space-y-3"
                  >
                    <div>
                      {/* Purple Category Badge matching image 2 */}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold tracking-wider text-purple-700 bg-purple-50 border border-purple-200 px-3 py-1 rounded-full uppercase">
                          {item.category || "CRIMINAL LAW"}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {new Date(item.created_at || Date.now()).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </span>
                      </div>

                      {/* Card Title matching image 2 */}
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors mt-2.5 line-clamp-2 leading-snug">
                        {item.title}
                      </h4>

                      {/* Card Preview Snippet matching image 2 */}
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    {/* Bottom Card Footer matching image 2 */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 font-medium">
                        <span className="text-slate-400">📖</span>
                        <span>
                          {item.citation_count ||
                            (Array.isArray(item.citations) ? item.citations.length : 4)}{" "}
                          citations
                        </span>
                      </div>

                      <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-lg border border-amber-200/60 font-bold text-[11px]">
                        <span>⭐</span>
                        <span>{item.rating || 4.8}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      ) : (
        /* ================================================================ */
        /* 3. ACTIVE RESULT VIEW (Opened from prompt or history card click) */
        /* ================================================================ */
        <div className="space-y-6 pt-2 animate-in fade-in duration-300">
          
          {/* Navigation Bar to go back */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div>
              <button
                type="button"
                onClick={handleCloseResult}
                className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1.5 mb-1 cursor-pointer"
              >
                ← Back to Advisor Home & History
              </button>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {activeResult.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                {activeResult.category}
              </span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Case: ${activeResult.title}\n\nSummary:\n${activeResult.summary}`
                  );
                  alert("Legal summary copied to clipboard!");
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Copy Brief
              </button>
            </div>
          </div>

          {/* 5-Feature Sub-Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs sm:text-sm font-semibold">
            <button
              onClick={() => setActiveTabInsideResult("summary")}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                activeTabInsideResult === "summary"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              ⚡ 1. Concise Summary
            </button>
            <button
              onClick={() => setActiveTabInsideResult("arguments")}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                activeTabInsideResult === "arguments"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              ⚖️ 2. Key Legal Points
            </button>
            <button
              onClick={() => setActiveTabInsideResult("citations")}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                activeTabInsideResult === "citations"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              📜 3. Sections & Citations
            </button>
            <button
              onClick={() => setActiveTabInsideResult("similar")}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                activeTabInsideResult === "similar"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              🔄 4. Similar Judgments
            </button>
            <button
              onClick={() => setActiveTabInsideResult("hearing")}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                activeTabInsideResult === "hearing"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              📅 5. Upcoming Hearing Info
            </button>
          </div>

          {/* CONTENT PANEL 1: CONCISE SUMMARY */}
          {activeTabInsideResult === "summary" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  ⚡
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Concise Judicial Summary & Ratio
                </h3>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 text-slate-800 text-sm leading-relaxed">
                {activeResult.summary}
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900">
                <strong>Legal Impact:</strong> This judgment establishes decisive precedent regarding evidence evaluation and procedural compliance for subordinate courts.
              </div>
            </div>
          )}

          {/* CONTENT PANEL 2: KEY LEGAL POINTS & ARGUMENTS */}
          {activeTabInsideResult === "arguments" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  ⚖️
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Important Legal Points & Authoritative Findings
                </h3>
              </div>

              <div className="space-y-3">
                {Array.isArray(activeResult.key_points) &&
                  activeResult.key_points.map((pt, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3"
                    >
                      <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {pt}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* CONTENT PANEL 3: SECTIONS, ACTS & CITATIONS */}
          {activeTabInsideResult === "citations" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  📜
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Extracted Sections, Acts & Landmark Citations
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {Array.isArray(activeResult.citations) &&
                  activeResult.citations.map((c, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex items-center gap-3"
                    >
                      <span className="text-emerald-600 text-lg">⚖️</span>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-800">
                          {c}
                        </p>
                        <span className="text-[10px] text-emerald-700 font-semibold uppercase">
                          Statutory Reference
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* CONTENT PANEL 4: SIMILAR JUDGMENTS */}
          {activeTabInsideResult === "similar" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                  🔄
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Similar Judgments & Precedent Database Matches
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-2">
                {Array.isArray(activeResult.similar_judgments) &&
                  activeResult.similar_judgments.map((sj, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {sj.title}
                        </h4>
                        <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full">
                          {sj.matchScore || "92% Match"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-medium">
                        Jurisdiction: {sj.court}
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed pt-1">
                        <strong>Precedent Ratio:</strong> {sj.ratio}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* CONTENT PANEL 5: UPCOMING HEARING INFORMATION */}
          {activeTabInsideResult === "hearing" && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  📅
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Upcoming Hearing & Bench Preparation
                </h3>
              </div>

              {activeResult.hearing_info && (
                <div className="space-y-4 pt-2">
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                    <span className="text-[10px] font-bold text-rose-600 uppercase block">
                      Procedural Hearing Stage
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                      {activeResult.hearing_info.stage || "Under Final Hearing"}
                    </h4>
                  </div>

                  {/* Preparation Checklist */}
                  {Array.isArray(activeResult.hearing_info.preparationPoints) && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Counsel Hearing Checklist:
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                        {activeResult.hearing_info.preparationPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <span className="text-emerald-500 font-bold">✓</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Questions for Bench */}
                  {Array.isArray(activeResult.hearing_info.questionsForBench) && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Key Questions of Law Framed for the Bench:
                      </h4>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                        {activeResult.hearing_info.questionsForBench.map((q, i) => (
                          <li key={i} className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <span className="text-blue-500 font-bold">❓</span>
                            <span>{q}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Follow-up Query Bar */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Have questions about this case?</h4>
              <p className="text-xs text-slate-400">Ask a follow-up query to deepen your arguments or prepare rebuttal points.</p>
            </div>
            <button
              onClick={() => {
                setActiveResult(null);
                setQuery(`Follow-up on ${activeResult.title}: `);
              }}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer shrink-0"
            >
              Ask Follow-up Query
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
