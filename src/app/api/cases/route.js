import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// ============================================================================
// CASE RECORDS API
// File: src/app/api/cases/route.js
// Handles creating and fetching case records
// ============================================================================

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      userId = null,
      clientName,
      clientPhone = null,
      clientEmail = null,
      caseTitle,
      caseNumber,
      court = "Supreme Court of India / High Court",
      category = "General Litigation",
      status = "pending",
      filingDate = new Date().toISOString().split("T")[0],
      nextHearingDate = null,
      bench = "Assigned Bench",
      stage = "Under Proceedings",
      summary = "Case record imported from CourtAI Judicial Intelligence.",
    } = body;

    if (!clientName?.trim() || !caseTitle?.trim() || !caseNumber?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Client Name, Case Title, and Case Number are required fields.",
        },
        { status: 400 }
      );
    }

    const insertPayload = {
      user_id: userId,
      client_name: clientName.trim(),
      client_phone: clientPhone?.trim() || null,
      client_email: clientEmail?.trim() || null,
      case_title: caseTitle.trim(),
      case_number: caseNumber.trim(),
      court: court.trim(),
      category: category.trim(),
      status: status || "pending",
      filing_date: filingDate || new Date().toISOString().split("T")[0],
      next_hearing_date: nextHearingDate || null,
      bench: bench.trim(),
      stage: stage.trim(),
      summary: summary.trim(),
    };

    const { data, error } = await supabase
      .from("case_records")
      .insert([insertPayload])
      .select()
      .single();

    if (error) {
      console.warn("Supabase case_records insert error:", error.message);
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Case record created successfully.",
      data,
    });
  } catch (err) {
    console.error("Case records POST error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Failed to create case record." },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    // Strict privacy: if no userId is provided, return empty list rather than exposing all records
    if (!userId) {
      return NextResponse.json({ success: true, data: [] });
    }

    const { data, error } = await supabase
      .from("case_records")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message, data: [] });
    }

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err) {
    return NextResponse.json({ success: false, error: err.message, data: [] });
  }
}
