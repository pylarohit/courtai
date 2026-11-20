import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    // 1. Parse JSON payload sent from frontend React component
    const body = await request.json();
    const {
      mode = "register",
      name = "",
      fullName = "", // fallback
      email = "",
      password = "",
    } = body;

    const userName = (name || fullName).trim();
    const userEmail = email.trim().toLowerCase();

    // 2. Validation for Registration mode
    if (mode === "register") {
      // Validate Name
      if (!userName) {
        return NextResponse.json(
          { success: false, message: "Please enter your name." },
          { status: 400 }
        );
      }

      // Validate Email
      if (!userEmail || !userEmail.includes("@")) {
        return NextResponse.json(
          { success: false, message: "Please enter a valid email address." },
          { status: 400 }
        );
      }

      // Validate Password length
      if (!password || password.length < 8) {
        return NextResponse.json(
          {
            success: false,
            message: "Password must be at least 8 characters long.",
          },
          { status: 400 }
        );
      }

      // Simulated success response (in real app, insert user into database here)
      return NextResponse.json(
        {
          success: true,
          message: `Welcome aboard, ${userName}! Your account has been created.`,
          user: {
            name: userName,
            email: userEmail,
          },
        },
        { status: 201 }
      );
    }

    // 3. Validation for Login mode
    if (mode === "login") {
      if (!userEmail) {
        return NextResponse.json(
          { success: false, message: "Please enter your email." },
          { status: 400 }
        );
      }

      if (!password) {
        return NextResponse.json(
          { success: false, message: "Please enter your password." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Logged in successfully! Redirecting...",
          user: { email: userEmail },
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
      { success: false, message: "Invalid request data. Please try again." },
      { status: 500 }
    );
  }
}
