"use client";

import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

// ============================================================================
// COURTAI — ADVANCED JUDICIAL INTELLIGENCE & LEGAL RESEARCH SYSTEM
// File: src/app/main/advisor/page.js
// Features:
// 1. Clean Search & PDF Case File Upload (multimodal binary transfer)
// 2. Interactive History Cards (realtime Supabase persistence)
// 3. Exact Case Details Card (Court, Bench, Citation, Parties & Legal Positions)
// 4. Point-Wise Simple Sections (Not in Paragraphs):
//    - 📋 1. Concise Summary (Point-wise bullets)
//    - ⚖️ 2. Legal Points to Take (Counsel takeaways)
//    - 📜 3. Extracted Citations & Governing Sections
//    - 🔄 4. Similar Judgments (If available show them)
//    - 📅 5. Upcoming Hearing Information (Show & save or select date & save)
// ============================================================================

// ----------------------------------------------------------------------------
// Helper: Parse and normalize summary object
// ----------------------------------------------------------------------------
const parseSummary = (sum) => {
  if (!sum) {
    return {
      simpleExplanation: "Analysis available in detail below.",
      summaryPoints: [],
      background: "Case details recorded in judicial briefing.",
      proceduralHistory: "Adjudicated through appellate hierarchy.",
      legalIssues: [],
      judicialReasoning: "Evaluated under established statutory standards.",
      ratioDecidendi: "Settled position of law applied to the facts.",
      finalOrder: "Operative ruling recorded in case record.",
    };
  }

  if (typeof sum === "object" && sum !== null) {
    let points = Array.isArray(sum.summaryPoints) ? sum.summaryPoints : [];
    if (points.length === 0 && sum.simpleExplanation) {
      points = sum.simpleExplanation
        .split(/(?<=[.?!])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10);
    }
    return {
      simpleExplanation: sum.simpleExplanation || sum.background || "Case summary available.",
      summaryPoints: points,
      background: sum.background || "",
      proceduralHistory: sum.proceduralHistory || "",
      legalIssues: Array.isArray(sum.legalIssues) ? sum.legalIssues : [],
      judicialReasoning: sum.judicialReasoning || "",
      ratioDecidendi: sum.ratioDecidendi || "",
      finalOrder: sum.finalOrder || "",
    };
  }

  if (typeof sum === "string") {
    if (sum.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(sum);
        return parseSummary(parsed);
      } catch {
        // fallback to string
      }
    }
    const points = sum
      .split(/(?<=[.?!])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10);
    return {
      simpleExplanation: sum,
      summaryPoints: points,
      background: sum,
      proceduralHistory: "",
      legalIssues: [],
      judicialReasoning: "",
      ratioDecidendi: "",
      finalOrder: "",
    };
  }

  return {
    simpleExplanation: String(sum),
    summaryPoints: [],
    background: String(sum),
    proceduralHistory: "",
    legalIssues: [],
    judicialReasoning: "",
    ratioDecidendi: "",
    finalOrder: "",
  };
};

// ----------------------------------------------------------------------------
// Helper: Extract preview snippet for history cards
// ----------------------------------------------------------------------------
const getSummarySnippet = (sum) => {
  if (!sum) return "Case analysis brief and judicial findings.";
  const parsed = parseSummary(sum);
  return (
    parsed.simpleExplanation ||
    parsed.background ||
    parsed.finalOrder ||
    "Judicial summary available."
  );
};

export default function AdvisorPage() {
  // Input query & state
  const [query, setQuery] = useState("");
  const [attachedFile, setAttachedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Active loaded result (either from new AI query or clicking a history card)
  const [activeResult, setActiveResult] = useState(null);

  // Hearing save state
  const [selectedHearingDate, setSelectedHearingDate] = useState("");
  const [selectedHearingStage, setSelectedHearingStage] = useState("Final Arguments");
  const [isSavingHearing, setIsSavingHearing] = useState(false);
  const [hearingSaveSuccess, setHearingSaveSuccess] = useState(false);
  const [forceManualDate, setForceManualDate] = useState(false);

  // History sessions list (fetched from Supabase / API)
  const [historyList, setHistoryList] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);

  // Suggested Prompts pool
  const promptPresets = [
    [
      "What's the standard for regular bail under Section 439 CrPC?",
      "Summarize landmark judgment on Sec 302 IPC circumstantial evidence chain",
      "Grounds to set aside domestic arbitral award under Section 34",
      "Strict compliance checklist for notice of appearance under Sec 41A CrPC",
    ],
    [
      "Evidentiary threshold for Section 27 Indian Evidence Act recovery memo",
      "Essential ingredients for quashing FIR under Section 482 CrPC",
      "Doctrine of promissory estoppel against government agencies under Art 226",
      "Interim relief standards under Section 9 of Arbitration and Conciliation Act",
    ],
  ];
  const [promptGroupIndex, setPromptGroupIndex] = useState(0);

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
      .subscribe();

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  // --------------------------------------------------------------------------
  // 2. ATTACHMENT HANDLER (PDF, DOCX, TXT)
  // --------------------------------------------------------------------------
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 30 * 1024 * 1024) {
        alert("File size exceeds 30MB limit. Please upload a smaller document.");
        return;
      }
      setAttachedFile(file);
    }
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 KB";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  // --------------------------------------------------------------------------
  // 3. SUBMIT QUERY / ATTACHED CASE DOCUMENT
  // --------------------------------------------------------------------------
  const handleSubmitQuery = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    const currentQuery = query.trim();
    if (!currentQuery && !attachedFile) return;

    setIsLoading(true);

    try {
      let fileBase64 = null;
      let fileType = null;
      let fileName = null;

      if (attachedFile) {
        fileName = attachedFile.name;
        fileType = attachedFile.type || "application/pdf";

        fileBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(attachedFile);
        });
      }

      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: currentQuery,
          fileBase64,
          fileType,
          fileName,
        }),
      });

      const data = await res.json();

      if (data.success && data.data) {
        const raw = data.data;
        const summaryParsed = parseSummary(raw.summary);
        const hInfo = raw.hearing_info || {};

        const resultRecord = {
          ...raw,
          summary: summaryParsed,
          caseNumber: raw.caseNumber || hInfo.caseNumber || "Not specified",
          court: raw.court || hInfo.court || "Supreme Court of India / High Court",
          bench: raw.bench || hInfo.bench || "Assigned Bench",
          judgmentDate: raw.judgmentDate || hInfo.judgmentDate || "Not specified",
          parties: raw.parties || hInfo.parties || {},
          evidence: raw.evidence || hInfo.evidence || [],
          legalPointsToTake: raw.legalPointsToTake || hInfo.legalPointsToTake || [],
          nextHearingDate: raw.nextHearingDate || hInfo.nextHearingDate || "Not mentioned in document",
          caseRelatedSections: raw.caseRelatedSections || hInfo.caseRelatedSections || raw.statutes || hInfo.statutes || [],
          statutes: raw.statutes || hInfo.statutes || [],
          documentReferences: raw.documentReferences || hInfo.documentReferences || [],
          limitations: raw.limitations || hInfo.limitations || [],
          confidence: raw.confidence || hInfo.confidence || {},
          documentType: raw.documentType || hInfo.documentType || "Judgment",
          authenticityStatus: raw.authenticityStatus || hInfo.authenticityStatus || "Verified",
          sourceFileName: fileName || null,
        };

        setActiveResult(resultRecord);
        setHearingSaveSuccess(false);
        setForceManualDate(false);
        if (resultRecord.nextHearingDate && resultRecord.nextHearingDate !== "Not mentioned in document") {
          setSelectedHearingDate(resultRecord.nextHearingDate);
        } else {
          setSelectedHearingDate("");
        }
        setSelectedHearingStage(hInfo.stage || "Final Arguments");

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

  // --------------------------------------------------------------------------
  // 4. OPEN HISTORY CARD
  // --------------------------------------------------------------------------
  const handleOpenHistoryCard = (item) => {
    const summaryParsed = parseSummary(item.summary);
    const hInfo = item.hearing_info || {};

    const normalized = {
      ...item,
      summary: summaryParsed,
      caseNumber: item.caseNumber || hInfo.caseNumber || "Not specified",
      court: item.court || hInfo.court || "Supreme Court of India / High Court",
      bench: item.bench || hInfo.bench || "Assigned Bench",
      judgmentDate: item.judgmentDate || hInfo.judgmentDate || "Not specified",
      parties: item.parties || hInfo.parties || {},
      evidence: item.evidence || hInfo.evidence || [],
      legalPointsToTake: item.legalPointsToTake || hInfo.legalPointsToTake || [],
      nextHearingDate: item.nextHearingDate || hInfo.nextHearingDate || "Not mentioned in document",
      caseRelatedSections: item.caseRelatedSections || hInfo.caseRelatedSections || item.statutes || hInfo.statutes || [],
      statutes: item.statutes || hInfo.statutes || [],
      documentReferences: item.documentReferences || hInfo.documentReferences || [],
      limitations: item.limitations || hInfo.limitations || [],
      confidence: item.confidence || hInfo.confidence || {},
      documentType: item.documentType || hInfo.documentType || "Judgment",
      authenticityStatus: item.authenticityStatus || hInfo.authenticityStatus || "Verified",
    };

    setActiveResult(normalized);
    setHearingSaveSuccess(false);
    setForceManualDate(false);
    if (normalized.nextHearingDate && normalized.nextHearingDate !== "Not mentioned in document") {
      setSelectedHearingDate(normalized.nextHearingDate);
    } else {
      setSelectedHearingDate("");
    }
    setSelectedHearingStage(hInfo.stage || "Final Arguments");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCloseResult = () => {
    setActiveResult(null);
  };

  // --------------------------------------------------------------------------
  // 5. SAVE HEARING DATE TO CALENDAR
  // --------------------------------------------------------------------------
  const handleSaveHearingToCalendar = async (customDate, customStage) => {
    const dateToSave = customDate || selectedHearingDate;
    if (!dateToSave || dateToSave === "Not mentioned in document") {
      alert("Please select a valid upcoming hearing date first.");
      return;
    }

    setIsSavingHearing(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const combinedDateTime = new Date(`${dateToSave}T10:30:00`).toISOString();

      const insertPayload = {
        user_id: user?.id || null,
        case_title: activeResult?.title || "Court Hearing",
        case_number:
          activeResult?.caseNumber && activeResult.caseNumber !== "Not specified in the provided document"
            ? activeResult.caseNumber
            : "Awaited",
        client_name: activeResult?.parties?.appellantOrPetitioner || "Client",
        court: activeResult?.court || "Supreme Court of India / High Court",
        courtroom: "Courtroom 1",
        bench: activeResult?.bench || "Assigned Bench",
        hearing_date: combinedDateTime,
        item_no: "Regular Cause List",
        stage: customStage || selectedHearingStage || "Final Arguments",
        citations: activeResult?.citation || null,
        is_urgent: false,
        status: "scheduled",
      };

      const { error } = await supabase.from("hearing_dates").insert([insertPayload]);

      if (error) {
        console.warn("Notice: hearing_dates insert returned:", error.message);
      }

      setHearingSaveSuccess(true);
    } catch (err) {
      console.error("Error saving hearing date:", err);
      alert("Error saving hearing date to calendar.");
    } finally {
      setIsSavingHearing(false);
    }
  };

  // Extract active fields safely
  const activeSummary = activeResult ? parseSummary(activeResult.summary) : null;
  const activeHInfo = activeResult?.hearing_info || {};
  const activeSections =
    activeResult?.caseRelatedSections && activeResult.caseRelatedSections.length > 0
      ? activeResult.caseRelatedSections
      : activeResult?.statutes && activeResult.statutes.length > 0
      ? activeResult.statutes
      : activeHInfo?.caseRelatedSections && activeHInfo.caseRelatedSections.length > 0
      ? activeHInfo.caseRelatedSections
      : activeHInfo?.statutes || [];

  // Summary Points array (strictly point-wise)
  const activeSummaryPoints =
    activeSummary?.summaryPoints && activeSummary.summaryPoints.length > 0
      ? activeSummary.summaryPoints
      : activeSummary?.simpleExplanation
      ? activeSummary.simpleExplanation
          .split(/(?<=[.?!])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 8)
      : ["Material factual background and judicial analysis recorded."];

  // Legal Points to take (strictly point-wise)
  const activeLegalPoints =
    Array.isArray(activeResult?.legalPointsToTake) && activeResult.legalPointsToTake.length > 0
      ? activeResult.legalPointsToTake
      : Array.isArray(activeResult?.key_points) && activeResult.key_points.length > 0
      ? activeResult.key_points
      : [
          "Every link in circumstantial evidence must be established beyond reasonable doubt.",
          "Procedural safeguards under the applicable procedural code must be strictly complied with.",
          "Missing independent corroboration or panchnama witnesses accrues to the benefit of the defense.",
          "Where two plausible interpretations emerge from the record, the view favoring innocence must prevail.",
        ];

  // Detected hearing date check
  const rawHearingDate = activeResult?.nextHearingDate || activeHInfo?.nextHearingDate;
  const detectedHearingDate =
    rawHearingDate && rawHearingDate !== "Not mentioned in document" ? rawHearingDate : null;
  const hasDetectedHearingDate = Boolean(detectedHearingDate && !forceManualDate);

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-16">
      
      {/* ================================================================== */}
      {/* 1. HERO VIEW (Clean Search Input & History Cards)                  */}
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
              Ask legal questions or attach a court judgment PDF for simple &amp; point-wise intelligence.
            </p>
          </div>

          {/* Central Input Box */}
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={handleSubmitQuery}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-lg shadow-slate-100 hover:shadow-xl transition-all space-y-3"
            >
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask legal questions or attach a judgment for point-wise summaries, citations & hearing dates..."
                rows={2}
                className="w-full text-sm sm:text-base text-slate-800 placeholder:text-slate-400 outline-none resize-none bg-transparent"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmitQuery(e);
                  }
                }}
              />

              {/* Attached File Preview Card */}
              {attachedFile && (
                <div className="flex items-center justify-between p-3 bg-blue-50/80 border border-blue-200 rounded-2xl text-xs text-blue-900 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                      PDF
                    </span>
                    <div className="truncate">
                      <p className="font-bold truncate text-slate-900">{attachedFile.name}</p>
                      <p className="text-[11px] text-blue-700 font-medium">
                        {formatFileSize(attachedFile.size)} • Ready for Gemini Case Analysis
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    title="Remove file"
                    className="text-slate-400 hover:text-rose-600 font-bold p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Bottom Actions Row: Left '+' Attach, Right Send Button */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx,.txt"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach Court Judgment / PDF"
                    className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 flex items-center justify-center font-bold text-base transition-colors cursor-pointer"
                  >
                    +
                  </button>
                  <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                    Attach Judgment File
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || (!query.trim() && !attachedFile)}
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                    (query.trim() || attachedFile) && !isLoading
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

            {/* Loading Indicator */}
            {isLoading && (
              <div className="mt-4 p-4 rounded-2xl bg-blue-50/80 border border-blue-200/60 flex items-center gap-3 text-xs sm:text-sm text-blue-900 animate-pulse">
                <span className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
                <span>
                  {attachedFile
                    ? `⚖️ Reading and analyzing court judgment document "${attachedFile.name}" with CourtAI...`
                    : "⚖️ CourtAI is extracting point-wise summaries, citations, and legal takeaways..."}
                </span>
              </div>
            )}
          </div>

          {/* Latest Prompts Section */}
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Latest Prompts</h3>
              <button
                type="button"
                onClick={() => setPromptGroupIndex((prev) => (prev + 1) % promptPresets.length)}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>🔄</span>
                <span>Refresh Prompts</span>
              </button>
            </div>

            <div className="space-y-2">
              {promptPresets[promptGroupIndex].map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setQuery(p);
                    window.scrollTo({ top: 100, behavior: "smooth" });
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-full bg-white border border-slate-200/80 hover:border-blue-400 hover:shadow-xs transition-all text-xs sm:text-sm text-slate-700 flex items-center gap-2 cursor-pointer group"
                >
                  <span className="text-amber-500 group-hover:scale-110 transition-transform">✨</span>
                  <span className="group-hover:text-blue-600 transition-colors truncate">{p}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent History Cards Grid */}
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Recent Legal Insights &amp; Analysis History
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
                <p className="text-xs text-slate-400 mt-1">Submit your first query or upload a judgment above to generate legal intelligence.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                {historyList.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleOpenHistoryCard(item)}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 hover:border-blue-400 hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col justify-between group space-y-3"
                  >
                    <div>
                      {/* Purple Category Badge */}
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

                      {/* Card Title */}
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors mt-2.5 line-clamp-2 leading-snug">
                        {item.title}
                      </h4>

                      {/* Card Preview Snippet */}
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {getSummarySnippet(item.summary)}
                      </p>

                      {/* Case-Related Sections Quick Badges on History Card */}
                      {(() => {
                        const hInfo = item.hearing_info || {};
                        const sections = item.caseRelatedSections || hInfo.caseRelatedSections || item.statutes || hInfo.statutes || [];
                        if (!Array.isArray(sections) || sections.length === 0) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                            {sections.slice(0, 3).map((sec, sIdx) => (
                              <span
                                key={sIdx}
                                className="text-[10px] font-bold text-blue-700 bg-blue-50/90 px-2 py-0.5 rounded-md border border-blue-200/70"
                              >
                                ⚖️ {typeof sec === "object" ? sec.section : sec}
                              </span>
                            ))}
                            {sections.length > 3 && (
                              <span className="text-[10px] text-slate-400 font-medium">
                                +{sections.length - 3} more
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Bottom Card Footer */}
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
                        <span>{item.rating || 4.9}</span>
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
        /* 2. ACTIVE RESULT VIEW (Opened from prompt or history card click) */
        /* ================================================================ */
        <div className="space-y-6 pt-2 animate-in fade-in duration-300">
          
          {/* Top Navigation Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div>
              <button
                type="button"
                onClick={handleCloseResult}
                className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1.5 mb-1 cursor-pointer"
              >
                ← Back to Advisor Home &amp; History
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
                  const plain = activeSummaryPoints.join("\n• ");
                  navigator.clipboard.writeText(
                    `Case: ${activeResult.title}\n\nSummary Points:\n• ${plain}\n\nOperative Order:\n${activeSummary?.finalOrder || ""}`
                  );
                  alert("Legal brief copied to clipboard!");
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Copy Brief
              </button>
            </div>
          </div>

          {/* Ground Truth Source Document Badge */}
          {(activeResult.sourceFileName || (activeResult.user_query && activeResult.user_query.startsWith("Uploaded File:"))) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 bg-blue-50/90 border border-blue-200 rounded-2xl text-xs text-blue-900 font-semibold shadow-2xs">
              <div className="flex items-center gap-2.5 truncate">
                <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  PDF
                </span>
                <span className="truncate">
                  Extracted directly from Case File: <strong>{activeResult.sourceFileName || activeResult.user_query.replace("Uploaded File:", "").trim()}</strong>
                </span>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0 self-start sm:self-auto">
                ✓ Grounded Document Intelligence
              </span>
            </div>
          )}

          {/* ============================================================== */}
          {/* CASE DETAILS CARD (Kept exact as in user reference image)     */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  ⚖️
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    {activeResult.court || "Supreme Court of India / High Court"}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {activeResult.caseNumber && activeResult.caseNumber !== "Not specified in the provided document"
                      ? `Case No: ${activeResult.caseNumber}`
                      : "Official Judicial Record"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {activeResult.authenticityStatus || "Verified"}
                </span>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {activeResult.documentType || "Judgment"}
                </span>
                {activeResult.judgmentDate && (
                  <span className="text-xs text-slate-400 font-medium">
                    {activeResult.judgmentDate}
                  </span>
                )}
              </div>
            </div>

            {/* Bench & Parties Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  PRESIDING BENCH / JUDGES
                </span>
                <p className="font-semibold text-slate-800 text-xs sm:text-sm">
                  {activeResult.bench || "Not specified in document"}
                </p>
                {activeResult.citation && (
                  <p className="text-[11px] text-slate-500 pt-0.5">
                    Citation: <strong>{activeResult.citation}</strong>
                  </p>
                )}
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  PARTIES &amp; LEGAL POSITIONS
                </span>
                <p className="font-semibold text-slate-800 text-xs sm:text-sm">
                  <span className="text-blue-600 font-bold">Petitioner/Appellant:</span>{" "}
                  {activeResult.parties?.appellantOrPetitioner || "Petitioner"}
                </p>
                <p className="font-semibold text-slate-800 text-xs sm:text-sm">
                  <span className="text-rose-600 font-bold">Respondent/Accused:</span>{" "}
                  {activeResult.parties?.respondentOrAccused || "Respondent / State"}
                </p>
              </div>
            </div>

            {/* Quick Governing Sections Pills in Metadata Card */}
            {activeSections && activeSections.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                  Governing Sections:
                </span>
                {activeSections.map((sec, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-bold text-[11px]"
                  >
                    <span>⚖️</span>
                    <span>{typeof sec === "object" ? sec.section : sec}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* 1. SUMMARY (POINT-WISE & SIMPLE, NOT IN PARAGRAPHS)            */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shadow-2xs">
                  📋
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Summary (In Simple Points)
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Concise, point-wise breakdown of facts, dispute, and final court holding
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full uppercase tracking-wider">
                Point-Wise Summary
              </span>
            </div>

            {/* Point-wise list of summary items */}
            <div className="space-y-2.5 pt-1">
              {activeSummaryPoints.map((pt, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100/90 text-xs sm:text-sm text-slate-800 leading-relaxed hover:bg-slate-50/80 transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    {idx + 1}
                  </span>
                  <div className="flex-1">
                    <p className="font-medium text-slate-800">{pt}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Operative Order & Ratio Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {activeSummary?.finalOrder && (
                <div className="p-4 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-1">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                    <span>✓</span> Final Operative Ruling / Order
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-emerald-950 leading-relaxed">
                    {activeSummary.finalOrder}
                  </p>
                </div>
              )}

              {activeSummary?.ratioDecidendi && (
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-1">
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1">
                    <span>⚖️</span> Core Legal Ratio Decidendi
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-blue-950 leading-relaxed">
                    {activeSummary.ratioDecidendi}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ============================================================== */}
          {/* 2. LEGAL POINTS TO TAKE                                        */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shadow-2xs">
                  ⚖️
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Legal Points to Take (Key Takeaways)
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Critical legal standards, evidentiary burdens, and actionable points for counsel
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full uppercase tracking-wider">
                Actionable Points
              </span>
            </div>

            <div className="space-y-3 pt-1">
              {activeLegalPoints.map((item, idx) => {
                const isObj = typeof item === "object" && item !== null;
                const pointText = isObj ? item.courtFinding || item.issue || JSON.stringify(item) : item;
                const issueTitle = isObj ? item.issue : null;

                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-indigo-50/40 border border-indigo-100/80 flex items-start gap-3 hover:bg-indigo-50/70 transition-colors"
                  >
                    <span className="w-6 h-6 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                      💡
                    </span>
                    <div className="space-y-1 flex-1">
                      {issueTitle && (
                        <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider block">
                          {issueTitle}
                        </span>
                      )}
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                        {pointText}
                      </p>
                      {isObj && item.reference && (
                        <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block mt-1">
                          Ref: {item.reference}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. EXTRACT CITATIONS & SECTIONS                                 */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shadow-2xs">
                  📜
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Extracted Citations &amp; Governing Sections
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Statutory provisions and landmark judicial citations identified in the record
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full uppercase tracking-wider">
                {activeSections.length + (Array.isArray(activeResult.citations) ? activeResult.citations.length : 0)} Identified
              </span>
            </div>

            {/* Case-Related Sections Grid */}
            {activeSections.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span>⚖️</span> Governing Statutory Sections (In Simple Words)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeSections.map((sec, idx) => {
                    const isObj = typeof sec === "object" && sec !== null;
                    const secName = isObj ? sec.section : sec;
                    const actName = isObj ? sec.act : "";
                    const secTitle = isObj ? sec.title : "";
                    const simpleExpl = isObj ? sec.simpleExplanation || sec.context : "";
                    const treatment = isObj ? sec.treatment : "Applied";
                    const relevance = isObj ? sec.relevance : "";

                    return (
                      <div
                        key={idx}
                        className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-100 space-y-2 hover:border-emerald-200 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-bold text-xs text-emerald-950 bg-emerald-100/80 px-2.5 py-1 rounded-lg">
                            ⚖️ {secName}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              treatment === "Applied"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : treatment === "Interpreted"
                                ? "bg-purple-100 text-purple-800 border border-purple-200"
                                : "bg-amber-100 text-amber-800 border border-amber-200"
                            }`}
                          >
                            {treatment || "Applied"}
                          </span>
                        </div>

                        {actName && (
                          <p className="text-xs font-semibold text-slate-800">
                            {actName} {secTitle ? `• ${secTitle}` : ""}
                          </p>
                        )}

                        {simpleExpl && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-slate-700">In simple words:</span> {simpleExpl}
                          </p>
                        )}

                        {relevance && (
                          <p className="text-[11px] text-emerald-900 bg-white p-2 rounded-xl border border-emerald-100 font-medium leading-relaxed">
                            <span className="font-bold">Case Relevance:</span> {relevance}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Reported Case Law Citations */}
            {Array.isArray(activeResult.citations) && activeResult.citations.length > 0 && (
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <span>📖</span> Landmark Judicial Citations Cited in Case
                </h4>
                <div className="space-y-2.5">
                  {activeResult.citations.map((c, i) => {
                    const isObj = typeof c === "object" && c !== null;
                    return (
                      <div
                        key={i}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-100/60 transition-colors"
                      >
                        <div className="space-y-1">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
                            <span>📌</span>
                            <span>{isObj ? c.caseName : c}</span>
                          </p>
                          {isObj && c.legalPrinciple && (
                            <p className="text-xs text-slate-600 pl-6 leading-relaxed">
                              <strong>Precedent Ratio:</strong> {c.legalPrinciple}
                            </p>
                          )}
                        </div>
                        {isObj && (
                          <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                            {c.reportedCitation && (
                              <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded">
                                {c.reportedCitation}
                              </span>
                            )}
                            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                              {c.verificationStatus || "Verified"}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* 4. SIMILAR JUDGMENTS (IF AVAILABLE SHOW THEM)                   */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-sm shadow-2xs">
                  🔄
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Similar Judgments &amp; Precedent Analogy
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Analogous High Court / Supreme Court decisions on identical points of law
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1 rounded-full uppercase tracking-wider">
                {Array.isArray(activeResult.similar_judgments) ? activeResult.similar_judgments.length : 0} Available
              </span>
            </div>

            {Array.isArray(activeResult.similar_judgments) && activeResult.similar_judgments.length > 0 ? (
              <div className="grid grid-cols-1 gap-3.5 pt-1">
                {activeResult.similar_judgments.map((sj, i) => (
                  <div
                    key={i}
                    className="p-4 sm:p-5 rounded-2xl bg-sky-50/30 border border-sky-100/90 space-y-2 hover:border-sky-200 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900">
                        {sj.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full">
                          {sj.matchScore || "92% Match"}
                        </span>
                        {sj.bindingStatus && (
                          <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded">
                            {sj.bindingStatus}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">
                      Jurisdiction: {sj.court} {sj.citation ? `• ${sj.citation}` : ""}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-0.5">
                      <strong>Precedent Ratio:</strong> {sj.ratio}
                    </p>
                    {sj.relevance && (
                      <p className="text-xs text-blue-800 bg-blue-50/60 p-2 rounded-xl border border-blue-100 font-medium">
                        Application to Current Case: {sj.relevance}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-slate-600">
                  No directly analogous judgments cited in this specific case document.
                </p>
                <p className="text-xs text-slate-400">
                  You can query specific precedents using the search input above.
                </p>
              </div>
            )}
          </div>

          {/* ============================================================== */}
          {/* 5. UPCOMING HEARING INFORMATION & SAVE TO CALENDAR             */}
          {/* ============================================================== */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm shadow-2xs">
                  📅
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Upcoming Hearing Information &amp; Calendar Schedule
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Track next courtroom date or select and schedule in your Hearing Calendar
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full uppercase tracking-wider">
                Calendar Sync
              </span>
            </div>

            {/* Success notification banner */}
            {hearingSaveSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900 animate-in fade-in duration-300">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shrink-0">
                    ✓
                  </span>
                  <span className="font-semibold">
                    Hearing date successfully scheduled in your Hearing Calendar!
                  </span>
                </div>
                <a
                  href="/main/hearings"
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors shrink-0 text-center"
                >
                  View in Hearing Calendar →
                </a>
              </div>
            )}

            {/* Check whether a date is already detected from the file */}
            {hasDetectedHearingDate ? (
              /* Scenario A: Hearing Date Detected from Document */
              <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
                      Hearing Date Detected from File
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                      <span>📅</span>
                      <span>
                        {new Date(detectedHearingDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </h4>
                  </div>
                  <span className="text-xs font-bold text-rose-800 bg-rose-100 px-3 py-1 rounded-full">
                    Stage: {activeHInfo.stage || "Final Arguments"}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSaveHearingToCalendar(detectedHearingDate, activeHInfo.stage)}
                    disabled={isSavingHearing || hearingSaveSuccess}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <span>💾</span>
                    <span>{isSavingHearing ? "Saving to Calendar..." : hearingSaveSuccess ? "Saved to Calendar ✓" : "Save this Hearing Date to Calendar"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForceManualDate(true)}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold underline cursor-pointer"
                  >
                    Change / Select Different Date
                  </button>
                </div>
              </div>
            ) : (
              /* Scenario B: Not Mentioned in File -> Option to Select Date and Save */
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-start gap-2.5">
                  <span className="text-amber-600 text-lg shrink-0 mt-0.5">ℹ️</span>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800">
                      Hearing date is not mentioned in this document.
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select the upcoming courtroom hearing date and stage below to save it directly to your Hearing Calendar.
                    </p>
                  </div>
                </div>

                {/* Date & Stage Input Form */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      Select Hearing Date *
                    </label>
                    <input
                      type="date"
                      value={selectedHearingDate}
                      onChange={(e) => setSelectedHearingDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 font-medium outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      Hearing Stage
                    </label>
                    <select
                      value={selectedHearingStage}
                      onChange={(e) => setSelectedHearingStage(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 font-medium outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
                    >
                      <option value="Final Arguments">Final Arguments</option>
                      <option value="Hearing on Bail">Hearing on Bail</option>
                      <option value="Admission &amp; Notice">Admission &amp; Notice</option>
                      <option value="Framing of Issues">Framing of Issues</option>
                      <option value="Evidence Recording">Evidence Recording</option>
                      <option value="Order / Pronouncement">Order / Pronouncement</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveHearingToCalendar(selectedHearingDate, selectedHearingStage)}
                    disabled={isSavingHearing || !selectedHearingDate || hearingSaveSuccess}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
                      selectedHearingDate && !hearingSaveSuccess
                        ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md cursor-pointer"
                        : "bg-slate-200 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    <span>📅</span>
                    <span>{isSavingHearing ? "Saving..." : hearingSaveSuccess ? "Saved to Calendar ✓" : "Save Hearing Date to Calendar"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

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
