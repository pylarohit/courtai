"use client";

import React, { useState } from "react";

export default function AdvisorPage() {
  const [messages, setMessages] = useState([
    {
      id: "m1",
      sender: "ai",
      text: "Hello Counsel! I have indexed all your uploaded court judgments and client case records. Ask me anything regarding legal citations, ratio decidendi, precedent matching, or upcoming hearing arguments.",
    },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputQuery.trim()) return;

    const userText = inputQuery;
    const userMsg = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: userText,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery("");
    setIsTyping(true);

    setTimeout(() => {
      let aiReply = "Based on Supreme Court precedents (including 2024 SCC and 2017 landmark rulings), circumstantial convictions require an unbroken chain without missing forensic links. Under Section 27 Evidence Act, discovery alone without corroborative witness testimony does not substitute substantive evidence.";
      if (userText.toLowerCase().includes("bail")) {
        aiReply = "For regular bail applications under Section 439 CrPC, as established in Arnesh Kumar v. State of Bihar and Satender Kumar Antil (2022), custody is an exception. You can argue parity, completion of investigation, and absence of flight risk.";
      } else if (userText.toLowerCase().includes("arbitration")) {
        aiReply = "Under Section 34 of the Arbitration and Conciliation Act, the court's interference with arbitral awards is strictly limited to patent illegality or conflict with public policy, as held in Associate Builders v. DDA.";
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: "ai",
          text: aiReply,
        },
      ]);
      setIsTyping(false);
    }, 900);
  };

  const samplePrompts = [
    "Draft ratio decidendi for Sec 302 IPC appeal",
    "Precedents on delay in sending FIR under Sec 157 CrPC",
    "Grounds for setting aside arbitral award under Sec 34",
    "Checklist for bail in financial economic offences",
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">AI Legal Advisor Chat</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Ask legal queries, request judicial ratio analyses, and query precedents across Indian law and your uploaded judgments.
        </p>
      </div>

      {/* Suggested Prompts */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-400">Quick queries:</span>
        {samplePrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => setInputQuery(prompt)}
            className="text-[11px] bg-white hover:bg-blue-50 hover:text-blue-600 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-600 transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Window */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs h-[520px] flex flex-col justify-between">
        
        {/* Messages Scroll Area */}
        <div className="space-y-4 overflow-y-auto pr-2 flex-1 scrollbar-thin">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.sender === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                  msg.sender === "user"
                    ? "bg-slate-900 text-white"
                    : "bg-blue-600 text-white"
                }`}
              >
                {msg.sender === "user" ? "You" : "AI"}
              </div>
              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-xl ${
                  msg.sender === "user"
                    ? "bg-blue-600 text-white rounded-tr-none"
                    : "bg-slate-50 border border-slate-100 text-slate-800 rounded-tl-none shadow-2xs"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                AI
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-500 rounded-tl-none flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                <span className="ml-1 text-[11px]">Analyzing legal precedents...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSendMessage} className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Type your legal query, act citation, or case question..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white transition-all text-slate-800"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-xl cursor-pointer transition-colors shadow-sm"
          >
            Send
          </button>
        </form>

      </div>

    </div>
  );
}

