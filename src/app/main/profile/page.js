"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  const [lawyerProfile, setLawyerProfile] = useState({
    name: "Rohit Pyla",
    email: "pylarohit123@gmail.com",
    phone: "+91 98765 43210",
    barId: "D/2849/2021",
    court: "Supreme Court & High Court of Delhi",
    specialization: "Criminal Appeals, Constitutional Writs & Cyber Law",
    chamber: "Chamber 402, Lawyers Chambers Block, Supreme Court of India, New Delhi",
  });
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    async function loadUser() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          setLawyerProfile((prev) => ({
            ...prev,
            name: user.user_metadata?.full_name || user.user_metadata?.name || prev.name,
            email: user.email || prev.email,
          }));
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadUser();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
  };

  const handleSave = (e) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Lawyer Profile & Bar Credentials
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your legal bar registration, court jurisdictions, practice details, and account preferences.
        </p>
      </div>

      {/* Success Notification */}
      {isSaved && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs sm:text-sm font-semibold animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 font-bold">✓</span>
            <span>Profile credentials updated successfully!</span>
          </div>
          <button
            onClick={() => setIsSaved(false)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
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
                {lawyerProfile.name.charAt(0).toUpperCase()}
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {lawyerProfile.name}
                </h3>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <span>●</span>
                  <span>Bar Council Verified</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Advocate & Court Advisor • {lawyerProfile.court}
              </p>
              <p className="text-[11px] text-sky-400 font-mono mt-0.5">
                Bar Enrollment ID: {lawyerProfile.barId}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-white">6</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Cases</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-amber-400">3</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Pending</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-emerald-400">3</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Completed</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
              <p className="text-lg font-bold text-sky-400">98.4%</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Accuracy</p>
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

