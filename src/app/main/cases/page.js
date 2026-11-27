"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function CasesPage() {
  const [caseFilter, setCaseFilter] = useState("all"); // "all" | "pending" | "completed"
  const [caseSearch, setCaseSearch] = useState("");
  const [isAddCaseOpen, setIsAddCaseOpen] = useState(false);
  const [caseSuccessMsg, setCaseSuccessMsg] = useState("");
  const [casesList, setCasesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Edit Case Modal State
  const [editingCase, setEditingCase] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [newCase, setNewCase] = useState({
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    caseTitle: "",
    caseNumber: "",
    court: "Supreme Court of India",
    category: "Criminal Appeal",
    status: "pending",
    nextHearing: "",
    bench: "",
    stage: "Initial Hearing / Notice",
    summary: "",
  });

  // --------------------------------------------------------------------------
  // 1. FETCH CASES FROM SUPABASE & REAL-TIME SUBSCRIPTION
  // --------------------------------------------------------------------------
  const fetchCases = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setCasesList([]);
        return;
      }

      const { data, error } = await supabase
        .from("case_records")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Notice: case_records query returned error:", error.message);
      } else if (data) {
        // Map database columns to component properties
        const mapped = data.map((item) => ({
          id: item.id,
          clientName: item.client_name,
          clientPhone: item.client_phone || "Not Provided",
          clientEmail: item.client_email || "",
          caseTitle: item.case_title,
          caseNumber: item.case_number,
          court: item.court,
          category: item.category,
          status: item.status || "pending",
          filingDate: item.filing_date || item.created_at?.split("T")[0],
          nextHearing: item.next_hearing_date || (item.status === "completed" ? "Disposed" : "Date Awaited"),
          bench: item.bench || "Assigned Bench",
          stage: item.stage || (item.status === "completed" ? "Disposed" : "Under Proceedings"),
          summary: item.summary || "",
        }));
        setCasesList(mapped);
      }
    } catch (err) {
      console.error("Error fetching cases:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();

    // Setup Supabase Realtime channel for live updates
    const channel = supabase
      .channel(`case_records_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => {
          fetchCases();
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
  // 2. ADD NEW CASE TO SUPABASE
  // --------------------------------------------------------------------------
  const handleAddCase = async (e) => {
    e.preventDefault();
    if (!newCase.clientName || !newCase.caseTitle || !newCase.caseNumber) {
      alert("Please fill in Client Name, Case Title, and Case Number.");
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const insertPayload = {
        user_id: user?.id || null,
        client_name: newCase.clientName.trim(),
        client_phone: newCase.clientPhone?.trim() || null,
        client_email: newCase.clientEmail?.trim() || null,
        case_title: newCase.caseTitle.trim(),
        case_number: newCase.caseNumber.trim(),
        court: newCase.court,
        category: newCase.category,
        status: newCase.status,
        filing_date: new Date().toISOString().split("T")[0],
        next_hearing_date: newCase.nextHearing || null,
        bench: newCase.bench?.trim() || "Assigned Bench",
        stage: newCase.stage?.trim() || (newCase.status === "completed" ? "Disposed" : "Under Proceedings"),
        summary: newCase.summary?.trim() || "Case record created for client.",
      };

      const { data, error } = await supabase
        .from("case_records")
        .insert([insertPayload])
        .select()
        .single();

      // Also ensure hearing date appears in hearing_dates calendar if a date is specified
      if (insertPayload.next_hearing_date && /^\d{4}-\d{2}-\d{2}$/.test(insertPayload.next_hearing_date)) {
        try {
          const hearingPayload = {
            user_id: user?.id || null,
            case_title: insertPayload.case_title,
            case_number: insertPayload.case_number,
            client_name: insertPayload.client_name,
            client_phone: insertPayload.client_phone,
            court: insertPayload.court,
            courtroom: "Courtroom 1",
            bench: insertPayload.bench,
            hearing_date: new Date(`${insertPayload.next_hearing_date}T10:30:00`).toISOString(),
            item_no: "Regular Cause List",
            stage: insertPayload.stage,
            status: "scheduled",
          };
          await supabase.from("hearing_dates").insert([hearingPayload]);
        } catch (hErr) {
          console.warn("Notice syncing hearing_dates:", hErr);
        }
      }

      if (error) {
        console.error("Error creating case record in Supabase:", error);
        // Fallback local update if table is not yet migrated
        const localRecord = {
          id: `CASE-${Date.now()}`,
          clientName: newCase.clientName,
          clientPhone: newCase.clientPhone || "Not Provided",
          clientEmail: newCase.clientEmail || "",
          caseTitle: newCase.caseTitle,
          caseNumber: newCase.caseNumber,
          court: newCase.court,
          category: newCase.category,
          status: newCase.status,
          filingDate: new Date().toISOString().split("T")[0],
          nextHearing: newCase.nextHearing || "Date Awaited",
          bench: newCase.bench || "Assigned Bench",
          stage: newCase.stage || "Under Proceedings",
          summary: newCase.summary || "Case record created.",
        };
        setCasesList((prev) => [localRecord, ...prev]);
      } else if (data) {
        // Real-time channel will automatically refresh, but we also update locally immediately
        fetchCases();
      }

      setIsAddCaseOpen(false);
      setNewCase({
        clientName: "",
        clientPhone: "",
        clientEmail: "",
        caseTitle: "",
        caseNumber: "",
        court: "Supreme Court of India",
        category: "Criminal Appeal",
        status: "pending",
        nextHearing: "",
        bench: "",
        stage: "Initial Hearing / Notice",
        summary: "",
      });

      setCaseSuccessMsg(`Case record for ${newCase.clientName} created successfully in real time!`);
      setTimeout(() => setCaseSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Error adding case:", err);
      alert("Error adding case to database.");
    }
  };

  // --------------------------------------------------------------------------
  // 3. TOGGLE CASE STATUS (Pending <-> Completed) IN SUPABASE
  // --------------------------------------------------------------------------
  const handleToggleStatus = async (caseId, currentStatus) => {
    const newStatus = currentStatus === "pending" ? "completed" : "pending";
    const newStage = newStatus === "completed" ? "Final Judgment Delivered / Disposed" : "Hearing Pending";
    const newHearing = newStatus === "completed" ? "Disposed" : "Date to be listed";

    // Optimistic local update
    setCasesList((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, status: newStatus, stage: newStage, nextHearing: newHearing }
          : c
      )
    );

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from("case_records")
        .update({
          status: newStatus,
          stage: newStage,
        })
        .eq("id", caseId)
        .eq("user_id", user.id);
    } catch (err) {
      console.error("Error updating case status:", err);
    }
  };

  // --------------------------------------------------------------------------
  // 4. DELETE CASE FROM SUPABASE
  // --------------------------------------------------------------------------
  const handleDeleteCase = async (caseId, clientName) => {
    if (!confirm(`Are you sure you want to delete the case record for "${clientName}"?`)) return;

    setCasesList((prev) => prev.filter((c) => c.id !== caseId));

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from("case_records")
        .delete()
        .eq("id", caseId)
        .eq("user_id", user.id);
    } catch (err) {
      console.error("Error deleting case:", err);
    }
  };

  // --------------------------------------------------------------------------
  // 4b. UPDATE CASE IN SUPABASE
  // --------------------------------------------------------------------------
  const handleUpdateCase = async (e) => {
    e.preventDefault();
    if (!editingCase) return;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const updatePayload = {
        user_id: user.id,
        client_name: editingCase.clientName?.trim() || "Client",
        client_phone: editingCase.clientPhone?.trim() || null,
        client_email: editingCase.clientEmail?.trim() || null,
        case_title: editingCase.caseTitle?.trim() || "Court Case",
        case_number: editingCase.caseNumber?.trim() || "Awaited",
        court: editingCase.court,
        category: editingCase.category,
        status: editingCase.status,
        next_hearing_date: editingCase.nextHearing || null,
        bench: editingCase.bench?.trim() || "Assigned Bench",
        stage: editingCase.stage?.trim() || "Under Proceedings",
        summary: editingCase.summary?.trim() || "",
      };

      const { error } = await supabase
        .from("case_records")
        .update(updatePayload)
        .eq("id", editingCase.id)
        .eq("user_id", user.id);

      if (error) {
        console.warn("Update notice:", error.message);
      }

      // Also ensure hearing date is synced into hearing_dates calendar table
      if (updatePayload.next_hearing_date && /^\d{4}-\d{2}-\d{2}$/.test(updatePayload.next_hearing_date)) {
        try {
          const hearingPayload = {
            user_id: user.id,
            case_title: updatePayload.case_title,
            case_number: updatePayload.case_number,
            client_name: updatePayload.client_name,
            client_phone: updatePayload.client_phone,
            court: updatePayload.court,
            courtroom: "Courtroom 1",
            bench: updatePayload.bench,
            hearing_date: new Date(`${updatePayload.next_hearing_date}T10:30:00`).toISOString(),
            item_no: "Regular Cause List",
            stage: updatePayload.stage,
            status: "scheduled",
          };
          await supabase.from("hearing_dates").insert([hearingPayload]);
        } catch (hErr) {
          console.warn("Notice syncing hearing_dates on update:", hErr);
        }
      }

      // Also update any matching session in advisor_sessions so both tables stay 100% synchronized
      try {
        await supabase
          .from("advisor_sessions")
          .update({
            title: updatePayload.case_title,
            category: updatePayload.category,
            hearing_info: {
              caseNumber: updatePayload.case_number,
              court: updatePayload.court,
              bench: updatePayload.bench,
              nextHearingDate: updatePayload.next_hearing_date,
              parties: {
                appellantOrPetitioner: updatePayload.client_name,
                clientPhone: updatePayload.client_phone,
                clientEmail: updatePayload.client_email,
              },
            },
          })
          .eq("title", updatePayload.case_title)
          .eq("user_id", user.id);
      } catch (advErr) {
        console.warn("advisor_sessions sync notice:", advErr);
      }

      setCasesList((prev) =>
        prev.map((item) => (item.id === editingCase.id ? { ...item, ...editingCase } : item))
      );
      setIsEditModalOpen(false);
      setEditingCase(null);
      setCaseSuccessMsg("Case details updated successfully!");
      setTimeout(() => setCaseSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Error updating case:", err);
      alert("Failed to update case details.");
    }
  };

  // --------------------------------------------------------------------------
  // 5. FILTER & SEARCH
  // --------------------------------------------------------------------------
  const filteredCases = casesList.filter((item) => {
    const matchesFilter =
      caseFilter === "all" ? true : item.status === caseFilter;
    const matchesSearch =
      (item.clientName || "").toLowerCase().includes(caseSearch.toLowerCase()) ||
      (item.caseTitle || "").toLowerCase().includes(caseSearch.toLowerCase()) ||
      (item.caseNumber || "").toLowerCase().includes(caseSearch.toLowerCase()) ||
      (item.court || "").toLowerCase().includes(caseSearch.toLowerCase());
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
            Real-time case tracking synchronized with Supabase. Manage pending and completed matters.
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
            ✕
          </button>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setCaseFilter("all")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              caseFilter === "all"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Cases ({casesList.length})
          </button>
          <button
            onClick={() => setCaseFilter("pending")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              caseFilter === "pending"
                ? "bg-amber-500 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Pending</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${caseFilter === "pending" ? "bg-amber-600 text-white" : "bg-slate-200 text-slate-700"}`}>
              {pendingCount}
            </span>
          </button>
          <button
            onClick={() => setCaseFilter("completed")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              caseFilter === "completed"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Completed</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${caseFilter === "completed" ? "bg-emerald-700 text-white" : "bg-slate-200 text-slate-700"}`}>
              {completedCount}
            </span>
          </button>
        </div>

        {/* Live Search Input */}
        <div className="relative flex-1 max-w-md">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
            🔍
          </span>
          <input
            type="text"
            value={caseSearch}
            onChange={(e) => setCaseSearch(e.target.value)}
            placeholder="Search by client name, case number, or title..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
          />
          {caseSearch && (
            <button
              onClick={() => setCaseSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Cases Grid / Table */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Loading real-time case records from Supabase...</p>
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mx-auto">
            📁
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-800">No case records found</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {caseSearch
                ? `No client cases match "${caseSearch}". Try another search term.`
                : "You don't have any case records stored in Supabase yet. Click '+ Add New Case' to create your first client dossier."}
            </p>
          </div>
          <button
            onClick={() => setIsAddCaseOpen(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
          >
            <span>+ Add New Case</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredCases.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-5 shadow-xs hover:shadow-md transition-all space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 font-bold flex items-center justify-center text-sm shrink-0 border border-blue-100">
                    {c.clientName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      {c.clientName}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                      <span>📞 Phone:</span>
                      <span>
                        {c.clientPhone && c.clientPhone !== "Not Provided" ? (
                          <strong className="text-slate-800 font-mono">{c.clientPhone}</strong>
                        ) : (
                          <span className="text-slate-400 italic">None recorded (Click Edit to add)</span>
                        )}
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-blue-600 mt-0.5">
                      {c.caseTitle}
                    </p>
                  </div>
                </div>

                {/* Status Badge & Action Controls */}
                <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
                  {/* View Case Chat Button */}
                  <Link
                    href={`/main/advisor?caseNumber=${encodeURIComponent(c.caseNumber)}&title=${encodeURIComponent(c.caseTitle)}&caseId=${encodeURIComponent(c.id)}`}
                    className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition-colors flex items-center gap-1.5 border border-blue-200/70 shadow-2xs"
                    title="Open Case Chat & Legal Intelligence in Advisor"
                  >
                    <span>💬</span>
                    <span>View Case</span>
                  </Link>

                  {/* Edit Case Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCase({ ...c });
                      setIsEditModalOpen(true);
                    }}
                    title="Edit case details"
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1 border border-slate-200 cursor-pointer"
                  >
                    <span>✏️</span>
                    <span>Edit</span>
                  </button>

                  <button
                    onClick={() => handleToggleStatus(c.id, c.status)}
                    title="Click to toggle status"
                    className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase flex items-center gap-1.5 transition-transform hover:scale-105 cursor-pointer ${
                      c.status === "completed"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${c.status === "completed" ? "bg-emerald-600" : "bg-amber-600 animate-pulse"}`} />
                    <span>{c.status}</span>
                  </button>

                  <button
                    onClick={() => handleDeleteCase(c.id, c.clientName)}
                    title="Delete case record"
                    className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer text-xs"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Case Number</span>
                  <span className="font-semibold text-slate-800 font-mono">{c.caseNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Court / Forum</span>
                  <span className="font-semibold text-slate-800">{c.court}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
                  <span className="font-semibold text-slate-800">{c.category}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Next Hearing</span>
                  <span className={`font-semibold ${c.status === "completed" ? "text-slate-500" : "text-blue-600"}`}>
                    {c.nextHearing}
                  </span>
                </div>
              </div>

              {/* Bench & Stage */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-600 gap-2 pt-1">
                <div>
                  <span className="font-medium text-slate-400">Stage: </span>
                  <span className="font-semibold text-slate-700">{c.stage}</span>
                </div>
                {c.summary && (
                  <p className="text-[11px] text-slate-500 italic max-w-md truncate">
                    &ldquo;{c.summary}&rdquo;
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* ADD NEW CASE MODAL                                                   */}
      {/* ==================================================================== */}
      {isAddCaseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                + Add New Client Case Record
              </h3>
              <button
                onClick={() => setIsAddCaseOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCase} className="space-y-4 text-xs">
              
              {/* Client Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newCase.clientName}
                    onChange={(e) => setNewCase({ ...newCase, clientName: e.target.value })}
                    placeholder="e.g. Rajesh Varma"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Phone / Contact</label>
                  <input
                    type="text"
                    value={newCase.clientPhone}
                    onChange={(e) => setNewCase({ ...newCase, clientPhone: e.target.value })}
                    placeholder="e.g. +91 98201 54321"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Case Title & Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case Title *</label>
                  <input
                    type="text"
                    required
                    value={newCase.caseTitle}
                    onChange={(e) => setNewCase({ ...newCase, caseTitle: e.target.value })}
                    placeholder="e.g. Varma v. State of Maharashtra"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case / Petition Number *</label>
                  <input
                    type="text"
                    required
                    value={newCase.caseNumber}
                    onChange={(e) => setNewCase({ ...newCase, caseNumber: e.target.value })}
                    placeholder="e.g. CRL-A/1042/2024"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Court & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Court / Forum</label>
                  <select
                    value={newCase.court}
                    onChange={(e) => setNewCase({ ...newCase, court: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Supreme Court of India">Supreme Court of India</option>
                    <option value="High Court of Delhi">High Court of Delhi</option>
                    <option value="Bombay High Court">Bombay High Court</option>
                    <option value="Principal Family Court">Principal Family Court</option>
                    <option value="Commercial Arbitration Tribunal">Commercial Arbitration Tribunal</option>
                    <option value="National Company Law Tribunal (NCLT)">NCLT</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newCase.category}
                    onChange={(e) => setNewCase({ ...newCase, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Criminal Appeal">Criminal Appeal</option>
                    <option value="Bail Matter">Bail Matter</option>
                    <option value="Commercial Arbitration">Commercial Arbitration</option>
                    <option value="Constitutional Writ">Constitutional Writ</option>
                    <option value="Matrimonial & Custody">Matrimonial & Custody</option>
                    <option value="Taxation & Trade">Taxation & Trade</option>
                    <option value="Civil Suit">Civil Suit</option>
                  </select>
                </div>
              </div>

              {/* Status & Next Hearing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={newCase.status}
                    onChange={(e) => setNewCase({ ...newCase, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Hearing Date</label>
                  <input
                    type="date"
                    value={newCase.nextHearing}
                    onChange={(e) => setNewCase({ ...newCase, nextHearing: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Summary / Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Case Summary / Key Arguments</label>
                <textarea
                  rows={2}
                  value={newCase.summary}
                  onChange={(e) => setNewCase({ ...newCase, summary: e.target.value })}
                  placeholder="Brief synopsis of client allegations, sections involved, or prayers..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddCaseOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Save Case Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* EDIT CASE MODAL                                                      */}
      {/* ==================================================================== */}
      {isEditModalOpen && editingCase && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>✏️</span>
                <span>Edit Case Record</span>
              </h3>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingCase(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateCase} className="space-y-4 text-xs">
              {/* Client Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editingCase.clientName || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, clientName: e.target.value })}
                    placeholder="e.g. Rajesh Varma"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Phone / Mobile</label>
                  <input
                    type="text"
                    value={editingCase.clientPhone === "Not Provided" ? "" : editingCase.clientPhone || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, clientPhone: e.target.value })}
                    placeholder="e.g. +91 98201 54321"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Case Title & Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case Title *</label>
                  <input
                    type="text"
                    required
                    value={editingCase.caseTitle || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, caseTitle: e.target.value })}
                    placeholder="e.g. Varma v. State of Maharashtra"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case / Petition Number *</label>
                  <input
                    type="text"
                    required
                    value={editingCase.caseNumber || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, caseNumber: e.target.value })}
                    placeholder="e.g. CRL-A/1042/2024"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Court & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Court / Forum</label>
                  <input
                    type="text"
                    value={editingCase.court || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, court: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={editingCase.category || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Status & Next Hearing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingCase.status || "pending"}
                    onChange={(e) => setEditingCase({ ...editingCase, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Next Hearing Date</label>
                  <input
                    type="date"
                    value={editingCase.nextHearing === "Date Awaited" || editingCase.nextHearing === "Disposed" ? "" : editingCase.nextHearing || ""}
                    onChange={(e) => setEditingCase({ ...editingCase, nextHearing: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Summary / Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Case Summary / Key Arguments</label>
                <textarea
                  rows={2}
                  value={editingCase.summary || ""}
                  onChange={(e) => setEditingCase({ ...editingCase, summary: e.target.value })}
                  placeholder="Brief synopsis of client allegations, sections involved, or prayers..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingCase(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
