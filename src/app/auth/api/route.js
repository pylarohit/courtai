import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// ============================================================================
// BACKEND API ROUTE (Supabase Authentication)
// File: src/app/auth/api/route.js
// URL Endpoint: /auth/api
// Connected to Supabase Project: https://xengpvxzeyctgweerrcr.supabase.co
// ============================================================================

export async function POST(request) {
  try {
    // 1. Check if Supabase anon key is provided in .env.local
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!anonKey || anonKey.trim() === "" || anonKey.includes("placeholder")) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Supabase Anon Key is missing! Please paste your anon public key into .env.local as NEXT_PUBLIC_SUPABASE_ANON_KEY.",
        },
        { status: 500 }
      );
    }

    // Detect if user accidentally pasted only the project ID (e.g. xengpvxzeyctgweerrcr)
    if (anonKey === "xengpvxzeyctgweerrcr" || anonKey.length < 30) {
      return NextResponse.json(
        {
          success: false,
          message:
            "You pasted the Project Reference ID ('" +
            anonKey +
            "') instead of the API key. Please copy the 'Publishable key' (starts with sb_publishable_) or click 'View legacy API keys' to get your anon public key.",
        },
        { status: 400 }
      );
    }

    // 2. Parse request payload
    const body = await request.json();
    const {
      mode = "register",
      name = "",
      fullName = "",
      email = "",
      password = "",
    } = body;

    const userName = (name || fullName).trim();
    const userEmail = email.trim().toLowerCase();

    // ========================================================================
    // 3. REGISTRATION (Sign Up via Supabase Auth)
    // ========================================================================
    if (mode === "register") {
      if (!userName) {
        return NextResponse.json(
          { success: false, message: "Please enter your name." },
          { status: 200 }
        );
      }

      if (!userEmail || !userEmail.includes("@")) {
        return NextResponse.json(
          { success: false, message: "Please enter a valid email address." },
          { status: 200 }
        );
      }

      if (!password || password.length < 6) {
        return NextResponse.json(
          {
            success: false,
            message: "Password must be at least 6 characters long.",
          },
          { status: 200 }
        );
      }

      // Create new user in Supabase Auth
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
        return NextResponse.json(
          { success: false, message: error.message },
          { status: 200 }
        );
      }

      // Check if email confirmation is required by your Supabase project settings
      const isEmailConfirmationRequired = data?.user && !data?.session;

      return NextResponse.json(
        {
          success: true,
          message: isEmailConfirmationRequired
            ? `Welcome, ${userName}! A verification email has been sent to ${userEmail}. Please verify your email to log in.`
            : `Welcome aboard, ${userName}! Account created successfully.`,
          user: data.user,
          session: data.session,
        },
        { status: 200 }
      );
    }

    // ========================================================================
    // 4. LOGIN (Sign In via Supabase Auth)
    // ========================================================================
    if (mode === "login") {
      if (!userEmail) {
        return NextResponse.json(
          { success: false, message: "Please enter your email." },
          { status: 200 }
        );
      }

      if (!password) {
        return NextResponse.json(
          { success: false, message: "Please enter your password." },
          { status: 200 }
        );
      }

      // Authenticate with Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: password,
      });

      if (error) {
        let errorMsg = error.message;
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          errorMsg = "Invalid email or password. If you don't have an account yet, switch to 'Join Us' to register.";
        } else if (error.message.toLowerCase().includes("email not confirmed")) {
          errorMsg = "Your email is not confirmed yet. Check your inbox for the confirmation email, or turn off 'Confirm email' in Supabase Auth Settings to log in directly.";
        }

        return NextResponse.json(
          { success: false, message: errorMsg },
          { status: 200 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Logged in successfully! Redirecting...",
          user: data.user,
          session: data.session,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Invalid authentication mode." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Server error occurred. Please try again." },
      { status: 500 }
    );
  }
}
