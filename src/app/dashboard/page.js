"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// ============================================================================
// DASHBOARD PAGE
// File: src/app/dashboard/page.js
// URL: /dashboard
//
// Description:
// Clean, welcoming dashboard page reached upon successful authentication.
// Includes session detection and a Sign Out button.
// ============================================================================

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // 1. Check user authentication state on load
  useEffect(() => {
    async function loadUser() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          setUser(user);
        }
      } catch (err) {
        console.error("Error loading user:", err);
      } finally {
        setIsLoading(false);
      }
    }

    loadUser();

    // Listen for auth state changes (e.g. sign out)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setUser(null);
      } else {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  // 2. Handle Sign Out
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col">
      {/* Top Navigation Bar */}
      <header className="w-full bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#1d4ed8] to-[#3b82f6] flex items-center justify-center text-white font-bold text-sm shadow-sm">
            AI
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-none">
              CourtAI
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Judgement Summarizer Dashboard
            </p>
          </div>
        </div>

        {/* User Info & Sign Out */}
        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden sm:inline-block text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full font-medium">
              {user.email || user.user_metadata?.name || "User"}
            </span>
          )}
          <button
            onClick={handleSignOut}
            className="text-xs font-semibold px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 sm:p-10 flex flex-col gap-8">
        
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-[#1e40af] via-[#2563eb] to-[#3b82f6] rounded-3xl p-8 sm:p-10 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-medium text-white mb-3 backdrop-blur-sm">
              ✨ Welcome to your Dashboard
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Hello{user?.user_metadata?.name ? `, ${user.user_metadata.name}` : ""}!
            </h2>
            <p className="text-blue-100 mt-2.5 text-sm sm:text-base leading-relaxed">
              Your AI Court Judgment Summarizer workspace is ready. You can start uploading court judgments, generating summaries, and analyzing legal insights.
            </p>
          </div>

          {/* Decorative ambient lights */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Placeholder Sections (Ready for your upcoming features) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[180px]">
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold mb-4">
                📄
              </div>
              <h3 className="font-semibold text-slate-900 text-base">
                Summarize Judgment
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Upload legal documents (PDF, DOCX) to generate concise, bulleted summaries.
              </p>
            </div>
            <button className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline w-fit cursor-pointer">
              Upload Document →
            </button>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[180px]">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold mb-4">
                ⚖️
              </div>
              <h3 className="font-semibold text-slate-900 text-base">
                Search Case Law
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Query precedents, landmark court rulings, and citation cross-references.
              </p>
            </div>
            <button className="mt-4 text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline w-fit cursor-pointer">
              Explore Cases →
            </button>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[180px]">
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold mb-4">
                📊
              </div>
              <h3 className="font-semibold text-slate-900 text-base">
                Analysis & Insights
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                View extracted arguments, timeline of events, and judicial outcomes.
              </p>
            </div>
            <button className="mt-4 text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline w-fit cursor-pointer">
              View Analytics →
            </button>
          </div>

        </div>

      </main>
    </div>
  );
}

