"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { SparklesText } from "@/components/ui/sparkles-text";
import { supabase } from "@/lib/supabase";

export default function AuthPage() {
  const router = useRouter();

  // Toggle between 'register' ("Join Us") and 'login' ("Log in")
  const [mode, setMode] = useState("register");

  // Form input values (Name, Email, Password)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // UI state variables
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  // --------------------------------------------------------------------------
  // 1. LISTEN FOR ACTIVE SESSION & REDIRECT TO DASHBOARD
  // --------------------------------------------------------------------------
  useEffect(() => {
    // If already logged in, redirect straight to dashboard
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.push("/main/dashboard");
      }
    });

    // Listen for auth state changes (e.g. after Google OAuth return)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        router.push("/main/dashboard");
      }
    });

    return () => subscription?.unsubscribe();
  }, [router]);

  // --------------------------------------------------------------------------
  // 2. CLIENT-SIDE SUPABASE AUTHENTICATION
  // --------------------------------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);

    const userEmail = email.trim().toLowerCase();
    const userName = name.trim();

    try {
      if (mode === "register") {
        if (!userName) {
          setFeedback({ type: "error", message: "Please enter your full name." });
          setIsLoading(false);
          return;
        }
        if (!userEmail || !userEmail.includes("@")) {
          setFeedback({ type: "error", message: "Please enter a valid email address." });
          setIsLoading(false);
          return;
        }
        if (!password || password.length < 6) {
          setFeedback({ type: "error", message: "Password must be at least 6 characters long." });
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: userEmail,
          password: password,
          options: {
            data: {
              full_name: userName,
              name: userName,
            },
          },
        });

        if (error) {
          setFeedback({ type: "error", message: error.message });
          setIsLoading(false);
          return;
        }

        if (data.session) {
          setFeedback({
            type: "success",
            message: `Welcome aboard, ${userName}! Account created successfully. Redirecting...`,
          });
          setTimeout(() => {
            router.push("/main/dashboard");
          }, 800);
        } else if (data.user) {
          setFeedback({
            type: "success",
            message: `Account created for ${userEmail}! If your Supabase requires email verification, check your inbox; or disable 'Confirm email' in Supabase Auth Settings to log in instantly.`,
          });
        }
      } else {
        // Mode === "login"
        if (!userEmail || !password) {
          setFeedback({ type: "error", message: "Please enter your email and password." });
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: userEmail,
          password: password,
        });

        if (error) {
          let errorMsg = error.message;
          if (error.message.toLowerCase().includes("invalid login credentials")) {
            errorMsg = "Invalid email or password. If you haven't created an account yet, switch to 'Join Us' to register first.";
          } else if (error.message.toLowerCase().includes("email not confirmed")) {
            errorMsg = "Your email is not confirmed yet. Check your inbox for the confirmation email, or turn off 'Confirm email' in Supabase Auth Settings to log in directly.";
          }
          setFeedback({ type: "error", message: errorMsg });
          setIsLoading(false);
          return;
        }

        if (data.session) {
          setFeedback({
            type: "success",
            message: "Logged in successfully! Redirecting to Dashboard...",
          });
          setTimeout(() => {
            router.push("/main/dashboard");
          }, 600);
        }
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "An error occurred during authentication.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Demo / Quick Access Login for instant review
  const handleDemoLogin = async () => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const demoEmail = "counsel.demo@courtai.legal";
      const demoPass = "CourtAiDemo2026!";

      let { data, error } = await supabase.auth.signInWithPassword({
        email: demoEmail,
        password: demoPass,
      });

      if (error) {
        // If demo account doesn't exist yet, sign it up
        const signUpRes = await supabase.auth.signUp({
          email: demoEmail,
          password: demoPass,
          options: {
            data: {
              full_name: "Rohit Pyla (Senior Counsel)",
              name: "Rohit Pyla",
            },
          },
        });
        if (signUpRes.data?.session) {
          data = signUpRes.data;
          error = null;
        }
      }

      if (data?.session) {
        setFeedback({
          type: "success",
          message: "Signed in as Senior Counsel! Entering Dashboard...",
        });
        setTimeout(() => router.push("/main/dashboard"), 600);
      } else {
        router.push("/main/dashboard");
      }
    } catch (err) {
      router.push("/main/dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  // Google OAuth sign-in via Supabase
  const handleGoogleAuth = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${typeof window !== "undefined" ? window.location.origin : ""}/main/dashboard`,
        },
      });
      if (error) {
        setFeedback({ type: "error", message: error.message });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: "Failed to connect to Google authentication.",
      });
    }
  };

  return (
    <main className="min-h-screen w-full bg-white flex flex-col lg:flex-row font-sans antialiased text-slate-800">
      
      {/* ================================================================== */}
      {/* LEFT HALF: Full-Height Blue Gradient Brand & Steps Banner          */}
      {/* ================================================================== */}
      <div className="w-full lg:w-1/2 p-3 sm:p-5 lg:p-6 flex flex-col lg:min-h-screen lg:h-screen">
        <section
          style={{
            background: `
              radial-gradient(circle at 88% 22%, #5db4fa 0%, rgba(93, 180, 250, 0.7) 32%, transparent 65%),
              radial-gradient(circle at 12% 15%, #2a41bd 0%, rgba(42, 65, 189, 0.6) 42%, transparent 75%),
              radial-gradient(circle at 25% 85%, #0d2f9b 0%, rgba(13, 47, 155, 0.8) 48%, transparent 80%),
              linear-gradient(150deg, #2a4ecb 0%, #1f48c3 40%, #143fae 75%, #0f359b 100%)
            `,
          }}
          className="w-full flex-1 rounded-[32px] p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden shadow-2xl min-h-[620px] lg:min-h-0"
        >
          {/* Luminous Top-Right Sky-Blue Light Bloom (matches the bright cyan in the photo) */}
          <div className="absolute -top-16 -right-16 w-[520px] h-[520px] bg-[#66b8ff]/40 rounded-full blur-[100px] pointer-events-none" />
          
          {/* Ambient Center Glow */}
          <div className="absolute top-1/4 right-1/4 w-[360px] h-[360px] bg-[#4ea5f9]/25 rounded-full blur-[90px] pointer-events-none" />

          {/* Deep Indigo Top-Left Vignette */}
          <div className="absolute -top-12 -left-12 w-[380px] h-[380px] bg-[#1a33a3]/55 rounded-full blur-[90px] pointer-events-none" />

          {/* Deep Midnight Cobalt Bottom-Left */}
          <div className="absolute -bottom-20 -left-20 w-[450px] h-[450px] bg-[#0c2a8a]/70 rounded-full blur-[95px] pointer-events-none" />

          {/* Lawyer Illustration (Big & Starting from the Bottom of the Card) */}
          <div className="absolute bottom-0 left-0 right-0 w-full h-[70%] sm:h-[78%] lg:h-[85%] pointer-events-none select-none z-0 flex justify-center items-end overflow-hidden">
            <img
              src="/Lawyer.png"
              alt="Lawyer Illustration"
              className="w-full max-w-[680px] h-full object-contain object-bottom opacity-25 sm:opacity-30 drop-shadow-xl"
            />
          </div>

          {/* Top: Brand Logo */}
          <div className="relative z-10 flex items-center gap-2.5">
            <svg
              className="w-6 h-6 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path
                d="M12 3a9 9 0 0 1 7.79 4.5M19.79 7.5a9 9 0 0 1 0 9M19.79 16.5a9 9 0 0 1-7.79 4.5M12 21a9 9 0 0 1-7.79-4.5M4.21 16.5a9 9 0 0 1 0-9M4.21 7.5a9 9 0 0 1 7.79-4.5"
                opacity="0.4"
              />
              <circle cx="12" cy="12" r="3" fill="currentColor" />
            </svg>
            <span className="text-xl font-bold tracking-tight">CourtAI</span>
          </div>

          {/* Bottom Group: Hero Heading, Subtitle & Step Cards grouped together */}
          <div className="relative z-10 mt-auto pt-8 flex flex-col gap-6">
            {/* Hero Heading & Pill */}
            <div>

              {/* Pill Badge */}
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-xs font-medium text-white mb-3 shadow-sm">
                <AnimatedShinyText className="inline-flex items-center text-white font-medium">
                  🤩 Join Us
                </AnimatedShinyText>
              </div>

              {/* Main Headline */}
              <h1 className="text-2xl sm:text-4xl lg:text-[32px] font-bold tracking-tight leading-tight text-White">
                <SparklesText>Ai Court Judgement Summariser</SparklesText>
              </h1>

              {/* Subtitle */}
              <p className="text-blue-100/90 text-sm sm:text-base mt-2 font-normal leading-relaxed">
                Search ● Summarize ● Analyze
              </p>
            </div>

            {/* 3 Step Indicator Cards directly beneath the subtitle */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {/* Step 1: Active Card (Solid White Background) */}
              <div className="bg-white rounded-2xl p-4 flex flex-col justify-between shadow-md min-h-[115px] transition-transform hover:-translate-y-0.5">
                <div className="w-6 h-6 rounded-full bg-[#1b4ed8] text-white text-xs font-bold flex items-center justify-center">
                  1
                </div>
                <p className="text-xs font-bold leading-snug text-slate-900 mt-3">
                  Register your account
                </p>
              </div>

              {/* Step 2: Frosted Glass Card */}
              <div className="bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl p-4 flex flex-col justify-between min-h-[115px] transition-colors hover:bg-white/20">
                <div className="w-6 h-6 rounded-full bg-white/20 border border-white/30 text-white text-xs font-semibold flex items-center justify-center">
                  2
                </div>
                <p className="text-xs font-medium leading-snug text-white/90 mt-3">
                  Set up your profile information
                </p>
              </div>

              {/* Step 3: Frosted Glass Card */}
              <div className="bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl p-4 flex flex-col justify-between min-h-[115px] transition-colors hover:bg-white/20">
                <div className="w-6 h-6 rounded-full bg-white/20 border border-white/30 text-white text-xs font-semibold flex items-center justify-center">
                  3
                </div>
                <p className="text-xs font-medium leading-snug text-white/90 mt-3">
                  Get Judgements Analyzed.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================== */}
      {/* RIGHT HALF: Full-Height Clean White Form Section                   */}
      {/* ================================================================== */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center px-6 sm:px-12 lg:px-16 py-10 lg:min-h-screen lg:h-screen lg:overflow-y-auto">
        <div className="w-full max-w-[490px] my-auto">
          
          {/* Header Title */}
          <h2 className="text-3xl sm:text-4xl font-bold text-center text-slate-900 tracking-tight mb-7 sm:mb-8">
            {mode === "register" ? "Welcome" : "Welcome Back"}
          </h2>

          {/* Alert Banner for Feedback */}
          {feedback && (
            <div
              className={`mb-5 p-3.5 rounded-xl text-sm font-medium border ${
                feedback.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-rose-50 text-rose-800 border-rose-200"
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* 1. Name Field (Visible in register mode) */}
            {mode === "register" && (
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full bg-[#f8fafc] border border-slate-200/90 rounded-xl px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-normal shadow-xs"
                />
              </div>
            )}

            {/* 2. Email Field */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#f8fafc] border border-slate-200/90 rounded-xl px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-normal shadow-xs"
              />
            </div>

            {/* 3. Password Field */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#f8fafc] border border-slate-200/90 rounded-xl pl-4 pr-12 py-3.5 text-base text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all font-normal shadow-xs"
                />
                {/* Eye Toggle Button */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    // Eye Open
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  ) : (
                    // Eye Slash
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                      />
                    </svg>
                  )}
                </button>
              </div>

              {/* Password Helper Guidelines */}
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                At least 12 characters, no more than 20 characters. Uppercase
                letters, lowercase letters, numbers, and symbols.
              </p>
            </div>

            {/* Primary Action Button: "Continue" */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white py-3.5 sm:py-4 rounded-xl font-semibold text-base transition-all shadow-md shadow-blue-500/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8H4z"
                    />
                  </svg>
                  <span>Processing...</span>
                </>
              ) : (
                <span>Continue</span>
              )}
            </button>
          </form>

          {/* Switch Between Log in and Sign up */}
          <div className="text-center mt-4">
            <span className="text-sm text-slate-500">
              {mode === "register"
                ? "Already have an account? "
                : "Don't have an account? "}
            </span>
            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setFeedback(null);
              }}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
            >
              {mode === "register" ? "Log in" : "Sign up"}
            </button>
          </div>

          {/* "Or" Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-4 text-slate-400 font-medium">Or</span>
            </div>
          </div>

          {/* Google Authentication Button */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            className="w-full bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 text-slate-700 py-3.5 rounded-xl font-medium text-sm sm:text-base flex items-center justify-center gap-3 transition-colors shadow-xs cursor-pointer"
          >
            {/* Google colored G logo */}
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Sign in with Google</span>
          </button>

          {/* Quick Demo Access Button for fast review */}
          <button
            type="button"
            onClick={handleDemoLogin}
            className="w-full mt-2.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 py-3 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>⚡ One-Click Counsel Demo Access</span>
          </button>

          {/* Legal Notice */}
          <p className="text-xs text-slate-400 text-center leading-relaxed mt-6">
            By signing up I confirm that I carefully have read and agree to the
            Ninth{" "}
            <a
              href="#terms"
              className="text-blue-600 hover:underline font-medium"
            >
              Privacy Policy
            </a>{" "}
            and{" "}
            <a
              href="#terms"
              className="text-blue-600 hover:underline font-medium"
            >
              Terms of Service
            </a>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
