"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

const SLIDES = [
  {
    id: 1,
    tag: "Senior Judicial Intelligence",
    tagColor: "bg-blue-50 text-blue-700 border-blue-200/80",
    title: "Transform Case Files into Legal Intelligence",
    description:
      "Extract statutory provisions, verify landmark citations, and prepare courtroom oral arguments in seconds with CourtAI.",
    buttonText: "Launch AI Advisor →",
    buttonLink: "/main/advisor",
    bgGradient: "from-blue-50/80 via-indigo-50/60 to-purple-100/70",
    accentColor: "from-blue-600 to-indigo-600",
    illustration: (
      <div className="relative w-44 h-40 sm:w-56 sm:h-48 md:w-64 md:h-52 flex items-center justify-center shrink-0">
        {/* Glow */}
        <div className="absolute inset-0 bg-blue-400/20 rounded-full blur-2xl" />
        {/* Mockup Card */}
        <div className="relative bg-white/90 backdrop-blur-md border border-white/80 p-4 rounded-2xl shadow-xl space-y-2.5 w-full max-w-[240px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
              Civil / Criminal Brief
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Sec. 482 CrPC</span>
          </div>
          <div className="space-y-1.5">
            <div className="h-2 bg-slate-200 rounded-full w-4/5" />
            <div className="h-2 bg-slate-100 rounded-full w-full" />
            <div className="h-2 bg-blue-100 rounded-full w-3/4" />
          </div>
          <div className="flex items-center gap-1.5 pt-1 text-[11px] font-bold text-emerald-600">
            <span>✓</span>
            <span>Precedents Verified</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 2,
    tag: "Real-time Cause List",
    tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    title: "Track Court Appearances & Hearing Dates",
    description:
      "Live courtroom schedules synchronized with courtroom hall numbers, presiding benches, and item positions across courts.",
    buttonText: "Open Cause List →",
    buttonLink: "/main/hearings",
    bgGradient: "from-emerald-50/80 via-teal-50/60 to-sky-100/70",
    accentColor: "from-emerald-600 to-teal-600",
    illustration: (
      <div className="relative w-44 h-40 sm:w-56 sm:h-48 md:w-64 md:h-52 flex items-center justify-center shrink-0">
        <div className="absolute inset-0 bg-emerald-400/20 rounded-full blur-2xl" />
        <div className="relative bg-white/90 backdrop-blur-md border border-white/80 p-4 rounded-2xl shadow-xl space-y-2.5 w-full max-w-[240px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              Courtroom 4 • High Court
            </span>
            <span className="text-[10px] text-rose-500 font-bold">10:30 AM</span>
          </div>
          <p className="text-xs font-bold text-slate-800 line-clamp-1">
            State of Delhi v. Arvind
          </p>
          <div className="flex items-center justify-between text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded-lg">
            <span>Item No. 14</span>
            <span className="text-blue-600 font-semibold">Final Arguments</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 3,
    tag: "Litigation Portfolio",
    tagColor: "bg-amber-50 text-amber-700 border-amber-200/80",
    title: "Complete Client Case Records Portfolio",
    description:
      "Maintain detailed pleadings, contact phone numbers, evidence exhibits, and procedural stages in one private dashboard.",
    buttonText: "Manage Case Records →",
    buttonLink: "/main/cases",
    bgGradient: "from-amber-50/80 via-orange-50/60 to-pink-100/70",
    accentColor: "from-amber-600 to-orange-600",
    illustration: (
      <div className="relative w-44 h-40 sm:w-56 sm:h-48 md:w-64 md:h-52 flex items-center justify-center shrink-0">
        <div className="absolute inset-0 bg-amber-400/20 rounded-full blur-2xl" />
        <div className="relative bg-white/90 backdrop-blur-md border border-white/80 p-4 rounded-2xl shadow-xl space-y-2.5 w-full max-w-[240px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              Active Case File
            </span>
            <span className="text-[10px] text-emerald-600 font-bold">● In Progress</span>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-800">Mehta v. Northstar Solutions</p>
            <p className="text-[10px] text-slate-500">📞 +91 98765 43210 • Client Record</p>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div className="bg-amber-500 h-full w-2/3 rounded-full" />
          </div>
        </div>
      </div>
    ),
  },
];

export default function AdvertisementBanner() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-advance slides every 5 seconds (pause on hover)
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [isPaused]);

  const slide = SLIDES[currentSlide];

  return (
    <div
      className="space-y-3"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Banner Container */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-slate-200/90 shadow-sm bg-gradient-to-br ${slide.bgGradient} transition-all duration-500 p-6 sm:p-8 md:p-9`}
      >
        {/* Soft background ambient shapes */}
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-white/40 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          
          {/* Left Text & CTA */}
          <div className="max-w-xl space-y-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${slide.tagColor} shadow-2xs backdrop-blur-xs`}
            >
              <span>✦</span>
              <span>{slide.tag}</span>
            </span>

            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {slide.title}
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              {slide.description}
            </p>

            <div className="pt-2">
              <Link
                href={slide.buttonLink}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FF5C8A] via-[#F43F5E] to-[#E11D48] hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-500/25 transition-all transform hover:-translate-y-0.5 cursor-pointer"
              >
                <span>{slide.buttonText}</span>
              </Link>
            </div>
          </div>

          {/* Right Graphical Illustration */}
          <div className="self-center md:self-auto shrink-0 animate-in fade-in duration-500">
            {slide.illustration}
          </div>

        </div>

        {/* Previous & Next Clickable Overlay Arrows on sides */}
        <button
          onClick={() =>
            setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)
          }
          aria-label="Previous Slide"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-slate-700 shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity cursor-pointer text-xs"
        >
          ‹
        </button>
        <button
          onClick={() => setCurrentSlide((prev) => (prev + 1) % SLIDES.length)}
          aria-label="Next Slide"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white text-slate-700 shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity cursor-pointer text-xs"
        >
          ›
        </button>
      </div>

      {/* Pagination Indicators matching Clario (pill for active, dots for inactive) */}
      <div className="flex items-center justify-center gap-1.5 pt-1">
        {SLIDES.map((s, index) => {
          const isActive = index === currentSlide;
          return (
            <button
              key={s.id}
              onClick={() => setCurrentSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`transition-all duration-300 cursor-pointer ${
                isActive
                  ? "w-7 h-2 bg-blue-600 rounded-full shadow-xs"
                  : "w-2 h-2 bg-slate-300 hover:bg-slate-400 rounded-full"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
