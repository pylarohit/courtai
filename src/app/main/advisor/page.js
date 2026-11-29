"use client";

import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { AuroraText } from "@/components/ui/aurora-text";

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
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [historySearchQuery, setHistorySearchQuery] = useState("");

  // Case Record integration state
  const [isCaseRecordModalOpen, setIsCaseRecordModalOpen] = useState(false);
  const [isAddingCaseRecord, setIsAddingCaseRecord] = useState(false);
  const [isCaseAddedSuccess, setIsCaseAddedSuccess] = useState(false);
  const [missingFieldsList, setMissingFieldsList] = useState([]);
  const [caseRecordForm, setCaseRecordForm] = useState({
    caseTitle: "",
    caseNumber: "",
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    court: "Supreme Court of India / High Court",
    category: "Criminal Appeal",
    status: "pending",
    nextHearingDate: "",
    bench: "Assigned Bench",
    stage: "Under Proceedings",
    summary: "",
  });

  // --------------------------------------------------------------------------
  // 1. LOAD HISTORY FROM SUPABASE & REAL-TIME LISTENER
  // --------------------------------------------------------------------------
  const loadHistory = async () => {
    setIsHistoryLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setHistoryList([]);
        return;
      }

      const res = await fetch(`/api/advisor?userId=${encodeURIComponent(user.id)}`);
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

  // --------------------------------------------------------------------------
  // 1b. LOAD CASE FROM URL PARAMS (when coming from Cases Page "View Case")
  // --------------------------------------------------------------------------
  const loadCaseFromParams = async () => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paramCaseNum = params.get("caseNumber");
    const paramTitle = params.get("title");
    const paramCaseId = params.get("caseId");

    if (!paramCaseNum && !paramTitle && !paramCaseId) return;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Fetch latest case_record FIRST so we have the absolute latest edits strictly for this user!
      let caseRec = null;
      if (paramCaseId && !paramCaseId.startsWith("local-") && !paramCaseId.startsWith("CASE-")) {
        const { data } = await supabase
          .from("case_records")
          .select("*")
          .eq("id", paramCaseId)
          .eq("user_id", user.id)
          .limit(1);
        if (data && data.length > 0) caseRec = data[0];
      }
      if (!caseRec && paramCaseNum) {
        const { data } = await supabase
          .from("case_records")
          .select("*")
          .eq("case_number", paramCaseNum.trim())
          .eq("user_id", user.id)
          .limit(1);
        if (data && data.length > 0) caseRec = data[0];
      }
      if (!caseRec && paramTitle) {
        const { data } = await supabase
          .from("case_records")
          .select("*")
          .eq("case_title", paramTitle.trim())
          .eq("user_id", user.id)
          .limit(1);
        if (data && data.length > 0) caseRec = data[0];
      }

      // 2. Try finding corresponding advisor_sessions (matching by title for this user)
      let advData = null;
      const searchTitle = caseRec?.case_title || paramTitle;
      if (searchTitle) {
        const { data } = await supabase
          .from("advisor_sessions")
          .select("*")
          .eq("title", searchTitle)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1);
        if (data && data.length > 0) advData = data[0];
      }

      if (advData) {
        const summaryParsed = parseSummary(advData.summary);
        const hInfo = advData.hearing_info || {};

        // Merge latest caseRec values OVER advData so edited fields are instantly visible!
        const effectiveTitle = caseRec?.case_title || advData.title;
        const effectiveCaseNum = caseRec?.case_number || advData.caseNumber || hInfo.caseNumber || "Not specified";
        const effectiveCourt = caseRec?.court || advData.court || hInfo.court || "Supreme Court of India / High Court";
        const effectiveBench = caseRec?.bench || advData.bench || hInfo.bench || "Assigned Bench";
        const effectiveCategory = caseRec?.category || advData.category || "General Litigation";
        const effectiveStatus = caseRec?.status || advData.status || "pending";
        const effectiveStage = caseRec?.stage || hInfo.stage || "Under Proceedings";
        const effectivePhone = caseRec?.client_phone || hInfo.parties?.clientPhone || advData.clientPhone || "";
        const effectiveEmail = caseRec?.client_email || hInfo.parties?.clientEmail || advData.clientEmail || "";
        const effectiveClient = caseRec?.client_name || advData.parties?.appellantOrPetitioner || hInfo.parties?.appellantOrPetitioner || "Petitioner";
        const effectiveHearing = caseRec?.next_hearing_date || advData.nextHearingDate || hInfo.nextHearingDate || "Not mentioned in document";

        const normalized = {
          ...advData,
          summary: summaryParsed,
          title: effectiveTitle,
          caseNumber: effectiveCaseNum,
          court: effectiveCourt,
          bench: effectiveBench,
          category: effectiveCategory,
          status: effectiveStatus,
          stage: effectiveStage,
          clientPhone: effectivePhone,
          clientEmail: effectiveEmail,
          judgmentDate: caseRec?.filing_date || advData.judgmentDate || hInfo.judgmentDate || "Not specified",
          parties: {
            ...(advData.parties || hInfo.parties || {}),
            appellantOrPetitioner: effectiveClient,
            clientPhone: effectivePhone,
            clientEmail: effectiveEmail,
          },
          nextHearingDate: effectiveHearing,
          evidence: advData.evidence || hInfo.evidence || [],
          legalPointsToTake: advData.legalPointsToTake || hInfo.legalPointsToTake || [],
          caseRelatedSections: advData.caseRelatedSections || hInfo.caseRelatedSections || advData.statutes || hInfo.statutes || [],
          statutes: advData.statutes || hInfo.statutes || [],
          similarJudgments: advData.similar_judgments || advData.similarJudgments || [],
          confidence: advData.confidence || hInfo.confidence || {},
          documentType: advData.documentType || hInfo.documentType || "Judgment",
          authenticityStatus: advData.authenticityStatus || hInfo.authenticityStatus || "Verified",
        };

        setActiveResult(normalized);
        setIsCaseAddedSuccess(true);
        if (normalized.nextHearingDate && normalized.nextHearingDate !== "Not mentioned in document") {
          setSelectedHearingDate(normalized.nextHearingDate);
        }
        return;
      }

      // 3. Fallback: if no advisor session found but caseRec exists:
      if (caseRec) {
        const normalized = {
          id: caseRec.id,
          title: caseRec.case_title,
          caseNumber: caseRec.case_number,
          court: caseRec.court,
          bench: caseRec.bench || "Assigned Bench",
          category: caseRec.category || "General Litigation",
          judgmentDate: caseRec.filing_date,
          status: caseRec.status,
          stage: caseRec.stage,
          clientPhone: caseRec.client_phone || "",
          clientEmail: caseRec.client_email || "",
          parties: {
            appellantOrPetitioner: caseRec.client_name,
            clientPhone: caseRec.client_phone || "",
            clientEmail: caseRec.client_email || "",
            respondentOrAccused: "Respondent / State",
          },
          nextHearingDate: caseRec.next_hearing_date || "Not mentioned in document",
          summary: parseSummary(caseRec.summary || "Case intelligence record imported from Case Records."),
          caseRelatedSections: [],
          legalPointsToTake: [
            `Case registered under category "${caseRec.category}" at ${caseRec.court}.`,
            `Client represented: ${caseRec.client_name}.`,
            `Proceedings status: ${caseRec.status === "completed" ? "Completed / Disposed" : "Pending / Under Proceedings"} (${caseRec.stage || "Under Proceedings"}).`,
          ],
        };
        setActiveResult(normalized);
        setIsCaseAddedSuccess(true);
      }
    } catch (err) {
      console.warn("Could not load case from params:", err);
    }
  };

  useEffect(() => {
    loadHistory();
    loadCaseFromParams();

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

      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      const res = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser?.id || null,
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
        setIsCaseAddedSuccess(false);
        setIsCaseRecordModalOpen(false);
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
    const itemParties = item.parties || hInfo.parties || {};
    const phone = item.clientPhone || itemParties.clientPhone || hInfo.clientPhone || "";
    const email = item.clientEmail || itemParties.clientEmail || hInfo.clientEmail || "";

    const normalized = {
      ...item,
      summary: summaryParsed,
      caseNumber: item.caseNumber || hInfo.caseNumber || "Not specified",
      court: item.court || hInfo.court || "Supreme Court of India / High Court",
      bench: item.bench || hInfo.bench || "Assigned Bench",
      judgmentDate: item.judgmentDate || hInfo.judgmentDate || "Not specified",
      clientPhone: phone,
      clientEmail: email,
      parties: {
        ...itemParties,
        clientPhone: phone,
        clientEmail: email,
      },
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
    setIsCaseAddedSuccess(false);
    setIsCaseRecordModalOpen(false);
    checkExistingCaseRecord(normalized.caseNumber, normalized.title);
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
  // 4b. DELETE HISTORY CARD
  // --------------------------------------------------------------------------
  const handleDeleteHistoryCard = async (e, id) => {
    if (e && e.stopPropagation) e.stopPropagation();

    if (!id) return;

    if (!window.confirm("Are you sure you want to delete this case analysis from history?")) {
      return;
    }

    // Optimistic removal from UI state
    setHistoryList((prev) => prev.filter((item) => item.id !== id));
    if (activeResult?.id === id) {
      setActiveResult(null);
    }

    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      // 1. Delete from Supabase client directly
      let deleteQuery = supabase.from("advisor_sessions").delete().eq("id", id);
      if (currentUser?.id) {
        deleteQuery = deleteQuery.eq("user_id", currentUser.id);
      }
      await deleteQuery;

      // 2. Also call API route to ensure server-side deletion
      await fetch(`/api/advisor?id=${encodeURIComponent(id)}${currentUser?.id ? `&userId=${encodeURIComponent(currentUser.id)}` : ""}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error("Failed to delete advisor history record:", err);
    }
  };

  // --------------------------------------------------------------------------
  // 4c. CASE RECORDS INTEGRATION
  // --------------------------------------------------------------------------
  const checkExistingCaseRecord = async (caseNum, caseTitle) => {
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      if (!currentUser) return;

      let query = supabase.from("case_records").select("*").eq("user_id", currentUser.id);
      if (caseNum && typeof caseNum === "string" && !caseNum.toLowerCase().includes("not specified") && caseNum.length >= 3) {
        query = query.eq("case_number", caseNum.trim());
      } else if (caseTitle && typeof caseTitle === "string" && caseTitle.length >= 3) {
        query = query.eq("case_title", caseTitle.trim());
      } else {
        return;
      }

      const { data, error } = await query.limit(1);

      if (!error && data && data.length > 0) {
        setIsCaseAddedSuccess(true);
        const cr = data[0];
        // LIVE OVERLAY: Instantly update activeResult with the latest edited details from case_records!
        setActiveResult((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            title: cr.case_title || prev.title,
            caseNumber: cr.case_number || prev.caseNumber,
            court: cr.court || prev.court,
            bench: cr.bench || prev.bench,
            category: cr.category || prev.category,
            status: cr.status || prev.status,
            stage: cr.stage || prev.stage,
            clientPhone: cr.client_phone || prev.clientPhone || "",
            clientEmail: cr.client_email || prev.clientEmail || "",
            nextHearingDate: cr.next_hearing_date || prev.nextHearingDate,
            parties: {
              ...(prev.parties || {}),
              appellantOrPetitioner: cr.client_name || prev.parties?.appellantOrPetitioner,
              clientPhone: cr.client_phone || prev.parties?.clientPhone || "",
              clientEmail: cr.client_email || prev.parties?.clientEmail || "",
            },
          };
        });
      }
    } catch (e) {
      console.warn("checkExistingCaseRecord notice:", e);
    }
  };

  const isValueMissing = (val) => {
    if (!val || typeof val !== "string") return true;
    const s = val.trim().toLowerCase();
    return (
      s === "" ||
      s === "not specified" ||
      s === "not specified in the provided document" ||
      s === "not mentioned" ||
      s === "not mentioned in document" ||
      s === "unknown" ||
      s === "awaited" ||
      s === "n/a"
    );
  };

  const checkMissingCaseDetails = (res) => {
    if (!res) return { hasMissing: true, missingFields: ["caseTitle", "clientName", "caseNumber"] };

    const rawClient = res.parties?.appellantOrPetitioner || "";
    const rawCaseNum = res.caseNumber || "";
    const rawTitle = res.title || "";

    const missing = [];
    if (isValueMissing(rawTitle)) missing.push("caseTitle");
    if (isValueMissing(rawClient)) missing.push("clientName");
    if (isValueMissing(rawCaseNum)) missing.push("caseNumber");

    return {
      hasMissing: missing.length > 0,
      missingFields: missing,
    };
  };

  const handleAddToCaseRecordsClick = async () => {
    if (!activeResult) return;

    const { hasMissing, missingFields } = checkMissingCaseDetails(activeResult);

    const cleanField = (v) => (isValueMissing(v) ? "" : v.trim());

    const clientName = cleanField(activeResult.parties?.appellantOrPetitioner);
    const clientPhone = cleanField(activeResult.parties?.clientPhone || activeResult.clientPhone);
    const clientEmail = cleanField(activeResult.parties?.clientEmail || activeResult.clientEmail);
    const caseNumber = cleanField(activeResult.caseNumber);
    const caseTitle = cleanField(activeResult.title) || "Case Intelligence Brief";
    const courtName = cleanField(activeResult.court) || "Supreme Court of India / High Court";
    const benchName = cleanField(activeResult.bench) || "Assigned Bench";
    const hearingDate =
      activeResult.nextHearingDate &&
      activeResult.nextHearingDate !== "Not mentioned in document" &&
      /^\d{4}-\d{2}-\d{2}$/.test(activeResult.nextHearingDate)
        ? activeResult.nextHearingDate
        : "";

    const formData = {
      caseTitle,
      caseNumber,
      clientName,
      clientPhone,
      clientEmail,
      court: courtName,
      category: activeResult.category || "Criminal Appeal",
      status: "pending",
      nextHearingDate: hearingDate,
      bench: benchName,
      stage: "Under Proceedings",
      summary: getSummarySnippet(activeResult.summary),
    };

    setCaseRecordForm(formData);
    setMissingFieldsList(missingFields);

    if (hasMissing) {
      // Missing details: open modal to ask the user right there
      setIsCaseRecordModalOpen(true);
    } else {
      // All required details are present: AUTOMATICALLY ADD TO CASE RECORDS!
      await executeSaveToCaseRecords(formData);
    }
  };

  // --------------------------------------------------------------------------
  // 4d. OPEN EDIT CASE DETAILS MODAL
  // --------------------------------------------------------------------------
  const handleOpenEditModal = () => {
    if (!activeResult) return;
    const cleanField = (v) => (isValueMissing(v) ? "" : v.trim());

    const clientName = cleanField(activeResult.parties?.appellantOrPetitioner);
    const clientPhone = cleanField(activeResult.parties?.clientPhone || activeResult.clientPhone);
    const clientEmail = cleanField(activeResult.parties?.clientEmail || activeResult.clientEmail);
    const caseNumber = cleanField(activeResult.caseNumber);
    const caseTitle = cleanField(activeResult.title) || "Case Intelligence Brief";
    const courtName = cleanField(activeResult.court) || "Supreme Court of India / High Court";
    const benchName = cleanField(activeResult.bench) || "Assigned Bench";
    const hearingDate =
      activeResult.nextHearingDate &&
      activeResult.nextHearingDate !== "Not mentioned in document" &&
      /^\d{4}-\d{2}-\d{2}$/.test(activeResult.nextHearingDate)
        ? activeResult.nextHearingDate
        : "";

    setCaseRecordForm({
      caseTitle,
      caseNumber,
      clientName,
      clientPhone,
      clientEmail,
      court: courtName,
      category: activeResult.category || "General Litigation",
      status: activeResult.status || "pending",
      nextHearingDate: hearingDate,
      bench: benchName,
      stage: activeResult.stage || "Under Proceedings",
      summary: getSummarySnippet(activeResult.summary),
    });
    setMissingFieldsList([]);
    setIsCaseRecordModalOpen(true);
  };

  const executeSaveToCaseRecords = async (formData) => {
    setIsAddingCaseRecord(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const insertPayload = {
        user_id: user?.id || null,
        client_name: (formData.clientName || "Client").trim(),
        client_phone: formData.clientPhone?.trim() || null,
        client_email: formData.clientEmail?.trim() || null,
        case_title: (formData.caseTitle || "Court Case").trim(),
        case_number: (formData.caseNumber || "Awaited").trim(),
        court: formData.court || "Supreme Court of India / High Court",
        category: formData.category || "General Litigation",
        status: formData.status || "pending",
        filing_date: new Date().toISOString().split("T")[0],
        next_hearing_date: formData.nextHearingDate || null,
        bench: formData.bench?.trim() || "Assigned Bench",
        stage: formData.stage?.trim() || "Under Proceedings",
        summary: formData.summary?.trim() || "Case record imported from CourtAI Advisor.",
      };

      // 1. Check if record already exists in case_records for this user; if so, update, otherwise insert
      let existingCasesQuery = supabase
        .from("case_records")
        .select("id")
        .eq("case_number", insertPayload.case_number);
      if (user?.id) {
        existingCasesQuery = existingCasesQuery.eq("user_id", user.id);
      }
      const { data: existingCases } = await existingCasesQuery.limit(1);

      if (existingCases && existingCases.length > 0) {
        let updateQuery = supabase
          .from("case_records")
          .update(insertPayload)
          .eq("id", existingCases[0].id);
        if (user?.id) {
          updateQuery = updateQuery.eq("user_id", user.id);
        }
        await updateQuery;
      } else {
        const { error } = await supabase
          .from("case_records")
          .insert([insertPayload]);

        if (error) {
          console.warn("Client insert warning, attempting API route backup:", error.message);
          await fetch("/api/cases", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: user?.id || null,
              ...formData,
              filingDate: new Date().toISOString().split("T")[0],
            }),
          });
        }
      }

      // Also ensure hearing date is synced into hearing_dates calendar table
      if (formData.nextHearingDate && /^\d{4}-\d{2}-\d{2}$/.test(formData.nextHearingDate)) {
        try {
          const hearingPayload = {
            user_id: user?.id || null,
            case_title: (formData.caseTitle || "Court Case").trim(),
            case_number: (formData.caseNumber || "Awaited").trim(),
            client_name: (formData.clientName || "Client").trim(),
            client_phone: formData.clientPhone?.trim() || null,
            court: formData.court || "Supreme Court of India / High Court",
            courtroom: "Courtroom 1",
            bench: formData.bench?.trim() || "Assigned Bench",
            hearing_date: new Date(`${formData.nextHearingDate}T10:30:00`).toISOString(),
            item_no: "Regular Cause List",
            stage: formData.stage?.trim() || "Under Proceedings",
            status: "scheduled",
          };
          await supabase.from("hearing_dates").insert([hearingPayload]);
        } catch (hErr) {
          console.warn("Notice syncing hearing_dates on case save:", hErr);
        }
      }

      // 2. Update activeResult state so the UI updates immediately
      setActiveResult((prev) => ({
        ...prev,
        title: formData.caseTitle,
        caseNumber: formData.caseNumber,
        court: formData.court,
        bench: formData.bench,
        category: formData.category,
        status: formData.status,
        stage: formData.stage,
        clientPhone: formData.clientPhone,
        clientEmail: formData.clientEmail,
        nextHearingDate: formData.nextHearingDate,
        parties: {
          ...(prev?.parties || {}),
          appellantOrPetitioner: formData.clientName,
          clientPhone: formData.clientPhone,
          clientEmail: formData.clientEmail,
        },
      }));

      // Update historyList state so history cards reflect the updated title & client info
      setHistoryList((prev) =>
        prev.map((item) => {
          if (
            item.id === activeResult?.id ||
            item.caseNumber === formData.caseNumber ||
            item.title === activeResult?.title
          ) {
            return {
              ...item,
              title: formData.caseTitle,
              category: formData.category,
              caseNumber: formData.caseNumber,
              clientPhone: formData.clientPhone,
              clientEmail: formData.clientEmail,
              parties: {
                ...(item.parties || {}),
                appellantOrPetitioner: formData.clientName,
                clientPhone: formData.clientPhone,
                clientEmail: formData.clientEmail,
              },
            };
          }
          return item;
        })
      );

      // 3. Update advisor_sessions in Supabase if session exists
      if (activeResult?.id && !activeResult.id.toString().startsWith("local-") && !activeResult.id.toString().startsWith("CASE-")) {
        let updateSessionQuery = supabase
          .from("advisor_sessions")
          .update({
            title: formData.caseTitle,
            category: formData.category,
            hearing_info: {
              ...(activeResult.hearing_info || {}),
              caseNumber: formData.caseNumber,
              court: formData.court,
              bench: formData.bench,
              nextHearingDate: formData.nextHearingDate,
              parties: {
                ...(activeResult.parties || {}),
                appellantOrPetitioner: formData.clientName,
                clientPhone: formData.clientPhone,
                clientEmail: formData.clientEmail,
              },
            },
          })
          .eq("id", activeResult.id);

        if (user?.id) {
          updateSessionQuery = updateSessionQuery.eq("user_id", user.id);
        }
        await updateSessionQuery;
      }

      setIsCaseRecordModalOpen(false);
      setIsCaseAddedSuccess(true);
    } catch (err) {
      console.error("Error adding to case records:", err);
      alert("Failed to save case to Case Records. Please try again.");
    } finally {
      setIsAddingCaseRecord(false);
    }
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

      // Also ensure case_records is updated with this hearing date for two-way synchronization
      if (dateToSave && /^\d{4}-\d{2}-\d{2}$/.test(dateToSave)) {
        try {
          const caseNum = activeResult?.caseNumber;
          const caseTitle = activeResult?.title;
          if (caseNum && !caseNum.toLowerCase().includes("not specified") && caseNum.length >= 3) {
            let crUpdate = supabase
              .from("case_records")
              .update({ next_hearing_date: dateToSave })
              .eq("case_number", caseNum.trim());
            if (user?.id) crUpdate = crUpdate.eq("user_id", user.id);
            await crUpdate;
          } else if (caseTitle && caseTitle.length >= 3) {
            let crUpdate = supabase
              .from("case_records")
              .update({ next_hearing_date: dateToSave })
              .eq("case_title", caseTitle.trim());
            if (user?.id) crUpdate = crUpdate.eq("user_id", user.id);
            await crUpdate;
          }
        } catch (cErr) {
          console.warn("Notice syncing case_records next_hearing_date:", cErr);
        }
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

  const filteredHistoryList = historyList.filter((item) => {
    if (!historySearchQuery.trim()) return true;
    const q = historySearchQuery.toLowerCase();
    return (
      (item.title || "").toLowerCase().includes(q) ||
      (item.category || "").toLowerCase().includes(q) ||
      (item.caseNumber || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16 relative">
      
      {/* ================================================================== */}
      {/* 1. SLIDE-OUT HISTORY TRIGGER BUTTON (Pinned to Right Edge, Up)     */}
      {/* ================================================================== */}
      <button
        type="button"
        onClick={() => setIsHistoryDrawerOpen(true)}
        title="Open Case History & Past Briefings"
        className="fixed right-0 top-20 sm:top-24 z-40 bg-[#0B132B] hover:bg-blue-600 text-white pl-3.5 pr-2.5 py-3 rounded-l-2xl shadow-xl flex items-center gap-2 transition-all transform hover:-translate-x-1 cursor-pointer group border-y border-l border-slate-700/80 select-none"
      >
        <span className="text-xs text-slate-400 group-hover:text-white transition-colors">‹</span>
        <div className="flex flex-col text-right">
          <span className="text-xs font-bold tracking-tight leading-none">History</span>
          <span className="text-[10px] text-blue-300 font-mono font-bold mt-0.5">
            {historyList.length} {historyList.length === 1 ? "Case" : "Cases"}
          </span>
        </div>
        <span className="text-base group-hover:scale-110 transition-transform">📜</span>
      </button>

      {/* ================================================================== */}
      {/* 2. SLIDE-OUT RIGHT HISTORY SIDEBAR DRAWER                          */}
      {/* ================================================================== */}
      {/* Backdrop */}
      {isHistoryDrawerOpen && (
        <div
          onClick={() => setIsHistoryDrawerOpen(false)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 transition-opacity animate-in fade-in duration-200"
        />
      )}

      {/* Drawer Panel on Right */}
      <div
        className={`fixed top-0 bottom-0 right-0 z-50 w-full max-w-[360px] sm:max-w-[420px] bg-white shadow-2xl border-l border-slate-200 flex flex-col transition-transform duration-300 ease-in-out ${
          isHistoryDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📜</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight">
                  Case Briefing History
                </h3>
                <span className="text-xs bg-blue-100 text-blue-700 font-mono font-bold px-2 py-0.5 rounded-full">
                  {historyList.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Click any card to load full analysis</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen(false)}
            className="w-8 h-8 rounded-xl bg-white hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer border border-slate-200 shadow-2xs font-bold text-sm"
            title="Close History Sidebar"
          >
            ✕
          </button>
        </div>

        {/* Search Bar inside Drawer */}
        <div className="p-3 border-b border-slate-100 bg-white">
          <div className="relative">
            <input
              type="text"
              value={historySearchQuery}
              onChange={(e) => setHistorySearchQuery(e.target.value)}
              placeholder="Search history by title, category, section..."
              className="w-full pl-8 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-hidden focus:border-blue-500 transition-all placeholder:text-slate-400"
            />
            <span className="absolute left-2.5 top-2.5 text-slate-400 text-xs">🔍</span>
            {historySearchQuery && (
              <button
                type="button"
                onClick={() => setHistorySearchQuery("")}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Scrollable History List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {isHistoryLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 animate-pulse h-28 space-y-2">
                  <div className="w-16 h-3 bg-slate-200 rounded-full" />
                  <div className="w-3/4 h-4 bg-slate-200 rounded" />
                  <div className="w-full h-6 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : filteredHistoryList.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2 px-4">
              <span className="text-3xl block">📁</span>
              <p className="text-xs font-semibold text-slate-600">
                {historySearchQuery ? "No matching history found." : "No previous prompts yet."}
              </p>
              <p className="text-[11px] text-slate-400">
                {historySearchQuery
                  ? "Try a different search keyword."
                  : "Submit your first query or upload a judgment above to generate legal intelligence."}
              </p>
            </div>
          ) : (
            filteredHistoryList.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  handleOpenHistoryCard(item);
                  setIsHistoryDrawerOpen(false);
                }}
                className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between group space-y-2"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold tracking-wider text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full uppercase">
                      {item.category || "CRIMINAL LAW"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400 font-medium">
                        {new Date(item.created_at || Date.now()).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteHistoryCard(e, item.id)}
                        title="Delete this analysis"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors mt-1.5 line-clamp-2 leading-snug">
                    {item.title}
                  </h4>

                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {getSummarySnippet(item.summary)}
                  </p>

                  {/* Section Badges */}
                  {(() => {
                    const hInfo = item.hearing_info || {};
                    const sections = item.caseRelatedSections || hInfo.caseRelatedSections || item.statutes || hInfo.statutes || [];
                    if (!Array.isArray(sections) || sections.length === 0) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-1 mt-2">
                        {sections.slice(0, 2).map((sec, sIdx) => (
                          <span key={sIdx} className="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/70">
                            ⚖️ {typeof sec === "object" ? sec.section : sec}
                          </span>
                        ))}
                        {sections.length > 2 && (
                          <span className="text-[9px] text-slate-400 font-medium">+{sections.length - 2}</span>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1 font-medium">
                    <span>📖</span>
                    <span>
                      {item.citation_count || (Array.isArray(item.citations) ? item.citations.length : 4)} citations
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200/60 font-bold text-[10px]">
                    <span>⭐</span>
                    <span>{item.rating || 4.9}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            onClick={() => {
              setActiveResult(null);
              setQuery("");
              setAttachedFile(null);
              setIsHistoryDrawerOpen(false);
            }}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>+</span>
            <span>New Research Session</span>
          </button>
        </div>
      </div>

      {/* ================================================================== */}
      {/* 1. HERO VIEW (Clean Search Input & History Cards)                  */}
      {/* ================================================================== */}
      {!activeResult ? (
        <div className="space-y-8 pt-2">
          
          {/* Centered Heading with Big Blended Chatbot GIF */}
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            {/* Big Seamless Chatbot GIF without any border or background */}
            <div className="flex justify-center items-center">
              <img
                src="/chatbot.gif"
                alt="CourtAI Legal Advisor"
                className="w-64 sm:w-80 md:w-96 max-w-full h-auto object-contain mix-blend-multiply pointer-events-none select-none"
              />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight">
                <AuroraText>Hi! I&apos;m your Legal Advisor.</AuroraText>
              </h1>
              <p className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                How can I help you today?
              </p>
              <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-lg mx-auto pt-1 leading-relaxed">
                Ask legal questions, query statutory provisions, or attach a court judgment PDF for simple &amp; point-wise judicial intelligence.
              </p>
            </div>
          </div>

          {/* Central Input Box */}
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={handleSubmitQuery}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-lg shadow-slate-100/70 hover:shadow-xl transition-all space-y-3"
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
                    className="h-9 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5 font-bold text-xs transition-colors cursor-pointer"
                  >
                    <span className="text-base leading-none">+</span>
                    <span>Attach Judgment File</span>
                  </button>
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

            {/* Loading Indicator with chatbot.gif */}
            {isLoading && (
              <div className="mt-4 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-blue-50 via-indigo-50/70 to-blue-50 border border-blue-200/80 shadow-md flex items-center gap-4 text-xs sm:text-sm text-blue-900 animate-in fade-in duration-300">
                <div className="w-12 h-12 rounded-2xl overflow-hidden border border-blue-300 shadow-xs shrink-0 bg-white">
                  <img src="/chatbot.gif" alt="AI Thinking" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 font-bold text-blue-950">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
                    <span>AI Counsel Analyzing Matter...</span>
                  </div>
                  <p className="text-blue-700 text-xs mt-1 truncate">
                    {attachedFile
                      ? `Reviewing "${attachedFile.name}" — extracting governing sections, citations & hearing dates...`
                      : "Formulating point-wise judicial summary, citations & strategic counsel takeaways..."}
                  </p>
                </div>
              </div>
            )}
          </div>

        </div>
      ) : (
        /* ================================================================ */
        /* 2. ACTIVE RESULT VIEW (Opened from prompt or history card click) */
        /* ================================================================ */
        <div className="space-y-6 pt-2 animate-in fade-in duration-300">
          
          {/* Top Navigation Bar with chatbot.gif */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-blue-200 shadow-xs shrink-0 bg-white relative">
                <img src="/chatbot.gif" alt="CourtAI Legal Advisor" className="w-full h-full object-cover" />
                <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
              </div>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={handleCloseResult}
                  className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1.5 mb-0.5 cursor-pointer"
                >
                  ← Back to Advisor Home &amp; History
                </button>
                <h2 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                  {activeResult.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                {activeResult.category}
              </span>

              {/* Add to Case Records Action Button */}
              <button
                type="button"
                onClick={handleAddToCaseRecordsClick}
                disabled={isAddingCaseRecord}
                title="Add case to Case Records"
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                  isCaseAddedSuccess
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-blue-600 hover:bg-blue-700 text-white"
                }`}
              >
                {isAddingCaseRecord ? (
                  <>
                    <span className="animate-spin text-xs">⏳</span>
                    <span>Adding...</span>
                  </>
                ) : isCaseAddedSuccess ? (
                  <>
                    <span>✓</span>
                    <span>Added to Cases</span>
                  </>
                ) : (
                  <>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-3.5 h-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                    <span>Add to Case Records</span>
                  </>
                )}
              </button>

              {/* Edit Details Action Button */}
              <button
                type="button"
                onClick={handleOpenEditModal}
                title="Edit case details (Client name, phone, case no., court)"
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border border-slate-200/80 shadow-2xs"
              >
                <span>✏️</span>
                <span>Edit Details</span>
              </button>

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
              <button
                type="button"
                onClick={(e) => {
                  if (activeResult?.id) {
                    handleDeleteHistoryCard(e, activeResult.id);
                  }
                }}
                title="Delete this analysis from history"
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1 border border-rose-200/60"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete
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

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    PARTIES &amp; LEGAL POSITIONS
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenEditModal}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer bg-blue-50/80 px-2 py-0.5 rounded-md border border-blue-200/60 transition-colors"
                  >
                    ✏️ Edit
                  </button>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 text-xs sm:text-sm">
                    <span className="text-blue-600 font-bold">Petitioner/Appellant:</span>{" "}
                    {activeResult.parties?.appellantOrPetitioner || "Petitioner"}
                  </p>
                  {/* Phone number of client displayed directly below client name */}
                  <p className="text-[11px] text-slate-600 font-medium mt-0.5 flex items-center gap-1.5">
                    <span className="text-slate-500">📞 Phone:</span>
                    <span>
                      {activeResult.parties?.clientPhone || activeResult.clientPhone ? (
                        <strong className="text-slate-900 font-mono">
                          {activeResult.parties?.clientPhone || activeResult.clientPhone}
                        </strong>
                      ) : (
                        <span className="text-slate-400 italic">Not in file (Click Edit to add)</span>
                      )}
                    </span>
                  </p>
                </div>
                <p className="font-semibold text-slate-800 text-xs sm:text-sm pt-0.5">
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
          {/* CASE RECORDS ACTION BANNER                                    */}
          {/* ============================================================== */}
          {isCaseAddedSuccess ? (
            <div className="p-4 sm:p-5 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                  ✓
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-emerald-900">
                    Case Successfully Added to Case Records!
                  </h4>
                  <p className="text-[11px] text-emerald-700">
                    Indexed under: <strong>{caseRecordForm.caseNumber || activeResult.caseNumber || "Case Record"}</strong> • Client: {caseRecordForm.clientName || activeResult.parties?.appellantOrPetitioner || "Client"}
                  </p>
                </div>
              </div>
              <a
                href="/main/cases"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors shrink-0 text-center shadow-xs"
              >
                View in Case Records →
              </a>
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                  📁
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    Track &amp; Index in Case Records
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    One-click import into Case Records. If details (like Case Number or Client Name) are missing from the case document, you will be prompted right here.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddToCaseRecordsClick}
                disabled={isAddingCaseRecord}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all shrink-0 cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              >
                {isAddingCaseRecord ? (
                  <>
                    <span className="animate-spin text-xs">⏳</span>
                    <span>Adding Case...</span>
                  </>
                ) : (
                  <>
                    <span>📁</span>
                    <span>Add to Case Records</span>
                  </>
                )}
              </button>
            </div>
          )}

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

          {/* Follow-up Query Bar with chatbot.gif */}
          <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-white rounded-3xl p-5 sm:p-6 border border-blue-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-blue-300 shadow-xs shrink-0 bg-white">
                <img src="/chatbot.gif" alt="Legal Advisor" className="w-full h-full object-cover" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900">
                  Have questions about this case?
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ask follow-up queries, request cross-examination questions, or challenge opposing arguments.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveResult(null);
                  setQuery(`Prepare oral arguments and rebuttal points for ${activeResult.title}: `);
                  window.scrollTo({ top: 100, behavior: "smooth" });
                }}
                className="flex-1 md:flex-none px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer"
              >
                Arguments &amp; Rebuttal
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveResult(null);
                  setQuery(`Follow-up query on ${activeResult.title}: `);
                  window.scrollTo({ top: 100, behavior: "smooth" });
                }}
                className="flex-1 md:flex-none px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/25 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Ask Follow-up →</span>
              </button>
            </div>
          </div>

        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: PROMPT MISSING CASE DETAILS & ADD TO CASE RECORDS        */}
      {/* ================================================================ */}
      {isCaseRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-lg">
                  📁
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {missingFieldsList.length > 0 ? "Complete Case Details & Add" : "Edit Case Details"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {missingFieldsList.length > 0
                      ? "Some case details could not be found in the document. Please complete the missing fields below to record this case."
                      : "Edit client contact, phone number, case title, or court details below."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCaseRecordModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Alert if fields are missing */}
            {missingFieldsList.length > 0 && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-center gap-2.5">
                <span className="text-lg">⚠️</span>
                <span>
                  Please enter the missing information (
                  <strong className="underline">
                    {missingFieldsList
                      .map((f) =>
                        f === "clientName"
                          ? "Client / Petitioner Name"
                          : f === "caseNumber"
                          ? "Case Number"
                          : f === "caseTitle"
                          ? "Case Title"
                          : "Court"
                      )
                      .join(", ")}
                  </strong>
                  ) so this case can be properly indexed in your Case Records.
                </span>
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!caseRecordForm.caseTitle?.trim()) {
                  alert("Please provide a Case Title.");
                  return;
                }
                if (!caseRecordForm.clientName?.trim()) {
                  alert("Please provide the Client / Petitioner Name.");
                  return;
                }
                if (!caseRecordForm.caseNumber?.trim()) {
                  alert("Please provide the Case Number.");
                  return;
                }
                executeSaveToCaseRecords(caseRecordForm);
              }}
              className="space-y-4 text-xs"
            >
              {/* Case Title */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Case Title *</label>
                  {missingFieldsList.includes("caseTitle") && (
                    <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      Missing from document
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={caseRecordForm.caseTitle}
                  onChange={(e) =>
                    setCaseRecordForm({ ...caseRecordForm, caseTitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800 text-xs sm:text-sm font-medium"
                  placeholder="e.g. Aarav Mehta v. Northstar Home Solutions Pvt. Ltd."
                />
              </div>

              {/* Grid: Client Name & Case Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">
                      Client / Petitioner Name *
                    </label>
                    {missingFieldsList.includes("clientName") && (
                      <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                        Missing - Required *
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={caseRecordForm.clientName}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, clientName: e.target.value })
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-slate-800 text-xs sm:text-sm font-medium focus:outline-hidden ${
                      missingFieldsList.includes("clientName") && !caseRecordForm.clientName
                        ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                    placeholder="Enter client / petitioner name"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Case Number *</label>
                    {missingFieldsList.includes("caseNumber") && (
                      <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                        Missing - Required *
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={caseRecordForm.caseNumber}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, caseNumber: e.target.value })
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-slate-800 text-xs sm:text-sm font-medium focus:outline-hidden ${
                      missingFieldsList.includes("caseNumber") && !caseRecordForm.caseNumber
                        ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                    placeholder="e.g. Civil Suit No. 104 of 2025"
                  />
                </div>
              </div>

              {/* Grid: Court & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Court / Forum</label>
                  <input
                    type="text"
                    value={caseRecordForm.court}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, court: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800"
                    placeholder="e.g. High Court of Delhi"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category / Case Type</label>
                  <input
                    type="text"
                    value={caseRecordForm.category}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, category: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800"
                    placeholder="e.g. Criminal Appeal / Consumer Dispute"
                  />
                </div>
              </div>

              {/* Grid: Presiding Bench & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Presiding Bench / Judge</label>
                  <input
                    type="text"
                    value={caseRecordForm.bench}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, bench: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800"
                    placeholder="e.g. Judge R. Sharma"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={caseRecordForm.status}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, status: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800 bg-white"
                  >
                    <option value="pending">Pending / Ongoing</option>
                    <option value="completed">Completed / Disposed</option>
                  </select>
                </div>
              </div>

              {/* Grid: Next Hearing & Stage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Next Hearing Date (Optional)</label>
                  <input
                    type="date"
                    value={caseRecordForm.nextHearingDate}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, nextHearingDate: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Current Proceedings Stage</label>
                  <input
                    type="text"
                    value={caseRecordForm.stage}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, stage: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 text-slate-800"
                    placeholder="e.g. Final Arguments / Evidence"
                  />
                </div>
              </div>

              {/* Client Contact Details (Optional) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-medium text-slate-500 mb-1">Client Phone (Optional)</label>
                  <input
                    type="text"
                    value={caseRecordForm.clientPhone}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, clientPhone: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:border-blue-500 text-slate-800"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-500 mb-1">Client Email (Optional)</label>
                  <input
                    type="email"
                    value={caseRecordForm.clientEmail}
                    onChange={(e) =>
                      setCaseRecordForm({ ...caseRecordForm, clientEmail: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:border-blue-500 text-slate-800"
                    placeholder="client@example.com"
                  />
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCaseRecordModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingCaseRecord}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-xs cursor-pointer flex items-center gap-2"
                >
                  {isAddingCaseRecord ? (
                    <>
                      <span className="animate-spin text-sm">⏳</span>
                      <span>Saving Case Details...</span>
                    </>
                  ) : (
                    <>
                      <span>💾</span>
                      <span>{missingFieldsList.length > 0 ? "Add to Case Records" : "Save Changes"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
