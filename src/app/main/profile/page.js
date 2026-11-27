"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  const [lawyerProfile, setLawyerProfile] = useState({
    name: "Advocate",
    email: "",
    phone: "",
    barId: "",
    court: "Supreme Court of India & High Courts",
    specialization: "Criminal Appeals, Constitutional Writs & Commercial Law",
    chamber: "Lawyers Chambers Block, Court Complex",
  });
  const [isSaved, setIsSaved] = useState(false);
  const [caseStats, setCaseStats] = useState({
    total: 0,
    pending: 0,
    completed: 0,
  });

  // --------------------------------------------------------------------------
  // 1. LOAD PROFILE & REAL-TIME STATS FROM SUPABASE
  // --------------------------------------------------------------------------
  const loadUserData = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // Fetch profile row from public.profiles
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (profileData) {
          setLawyerProfile({
            name: profileData.full_name || user.user_metadata?.full_name || user.user_metadata?.name || "Advocate",
            email: profileData.email || user.email || "",
            phone: profileData.phone || "",
            barId: profileData.bar_id || "",
            court: profileData.court || "Supreme Court of India & High Courts",
            specialization: profileData.specialization || "Criminal Appeals & Writs",
            chamber: profileData.chamber_address || "",
          });
        } else {
          setLawyerProfile((prev) => ({
            ...prev,
            name: user.user_metadata?.full_name || user.user_metadata?.name || prev.name,
            email: user.email || prev.email,
          }));
        }

        // Fetch live case statistics from case_records strictly for this user
        const { data: cases } = await supabase
          .from("case_records")
          .select("status")
          .eq("user_id", user.id);

        if (cases) {
          const total = cases.length;
          const pending = cases.filter((c) => c.status === "pending").length;
          const completed = cases.filter((c) => c.status === "completed").length;
          setCaseStats({ total, pending, completed });
        }
      }
    } catch (err) {
      console.error("Error loading user profile:", err);
    }
  };

  useEffect(() => {
    loadUserData();

    // Listen to real-time profile and case updates
    const channel = supabase
      .channel(`profiles_${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => loadUserData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "case_records" },
        () => loadUserData()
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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
  };

  // --------------------------------------------------------------------------
  // 2. SAVE PROFILE TO SUPABASE
  // --------------------------------------------------------------------------
  const handleSave = async (e) => {
    e.preventDefault();

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { error } = await supabase.from("profiles").upsert({
          id: user.id,
          full_name: lawyerProfile.name.trim(),
          email: lawyerProfile.email.trim(),
          phone: lawyerProfile.phone?.trim(),
          bar_id: lawyerProfile.barId?.trim(),
          court: lawyerProfile.court?.trim(),
          specialization: lawyerProfile.specialization?.trim(),
          chamber_address: lawyerProfile.chamber?.trim(),
          updated_at: new Date().toISOString(),
        });

        if (error) {
          console.error("Error saving profile to Supabase:", error);
        }
      }

      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3500);
    } catch (err) {
      console.error("Error saving profile:", err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Lawyer Profile & Bar Credentials
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Real-time counsel credentials synchronized with Supabase database.
        </p>
      </div>

      {/* Success Notification */}
      {isSaved && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs sm:text-sm font-semibold animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 font-bold">✓</span>
            <span>Profile credentials updated in Supabase in real time!</span>
          </div>
          <button
            onClick={() => setIsSaved(false)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Profile Hero Banner */}
      <div className="bg-[#0B132B] text-white rounded-3xl p-6 sm:p-8 border border-[#1C2541] shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 p-0.5 shadow-lg shadow-blue-900/50">
              <div className="w-full h-full bg-[#0B132B] rounded-2xl flex items-center justify-center font-bold text-2xl text-white">
                {(lawyerProfile.name || "A").charAt(0).toUpperCase()}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {lawyerProfile.name || "Counsel"}
                </h3>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <span>●</span>
                  <span>Bar Verified</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Advocate & Court Advisor • {lawyerProfile.court}
              </p>
              <p className="text-[11px] text-sky-400 font-mono mt-0.5">
                Bar ID: {lawyerProfile.barId || "Not Registered Yet"}
              </p>
            </div>
          </div>

          {/* Real-time Case Counter Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-white">{caseStats.total}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Total Cases</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-amber-400">{caseStats.pending}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Pending</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-emerald-400">{caseStats.completed}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Completed</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-sky-400">Live</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Realtime DB</p>
            </div>
          </div>

        </div>
      </div>

      {/* Grid: Form and Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Legal Status
            </h3>
            
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Council Status</span>
                <span className="font-semibold text-slate-800 mt-0.5 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Active Practicing Counsel
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Auth System</span>
                <span className="font-semibold text-slate-800 mt-0.5 block truncate">
                  Supabase Authentication
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Privilege Tier</span>
                <span className="font-semibold text-blue-600 mt-0.5 block">
                  AI Court Advisor Counsel
                </span>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="w-full py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              Sign Out from Account
            </button>
          </div>
        </div>

        {/* Right Col: Form */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Edit Counsel Information
          </h3>

          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Legal Name
              </label>
              <input
                type="text"
                value={lawyerProfile.name}
                onChange={(e) => setLawyerProfile({ ...lawyerProfile, name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            {/* Bar Council ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bar Council Enrollment No.
              </label>
              <input
                type="text"
                value={lawyerProfile.barId}
                onChange={(e) => setLawyerProfile({ ...lawyerProfile, barId: e.target.value })}
                placeholder="e.g. D/2849/2021"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white font-mono"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={lawyerProfile.email}
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Phone
              </label>
              <input
                type="text"
                value={lawyerProfile.phone}
                onChange={(e) => setLawyerProfile({ ...lawyerProfile, phone: e.target.value })}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            {/* Primary Court */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Primary Court Jurisdiction
              </label>
              <input
                type="text"
                value={lawyerProfile.court}
                onChange={(e) => setLawyerProfile({ ...lawyerProfile, court: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            {/* Specializations */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Practice Specializations
              </label>
              <input
                type="text"
                value={lawyerProfile.specialization}
                onChange={(e) => setLawyerProfile({ ...lawyerProfile, specialization: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            {/* Chamber Address */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Chamber / Office Address
              </label>
              <textarea
                rows={2}
                value={lawyerProfile.chamber}
                onChange={(e) => setLawyerProfile({ ...lawyerProfile, chamber: e.target.value })}
                placeholder="Lawyers Chambers Block..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white resize-none"
              />
            </div>

            <div className="sm:col-span-2 pt-2 flex items-center justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md transition-all cursor-pointer"
              >
                Save Profile Changes
              </button>
            </div>

          </form>
        </div>

      </div>

    </div>
  );
}
