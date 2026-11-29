# CourtAI — AI Court Judgment Summarizer & Judicial Intelligence Assistant

> **"From analysis to verdict."**  
> An advanced legal intelligence platform that transforms voluminous court judgments, petitions, and legal briefs into structured, evidence-backed courtroom insights, real-time cause lists, and client case portfolios.

---

## 📌 Problem

Modern legal practitioners, law firms, and judicial researchers face critical bottlenecks when dealing with litigation and courtroom preparation:

1. **Information Overload**: Court judgments and case files often exceed 50–100+ pages of dense legal prose. Sifting through pleadings, testimony excerpts, and judicial observations to extract the ratio decidendi takes hours.
2. **Scattered Hearing Dates & Cause Lists**: Tracking court appearance schedules across multiple benches, forums (Supreme Court, High Courts, District Tribunals), courtroom numbers, and item positions is error-prone and chaotic.
3. **Pleading & Citation Verification Gap**: Cross-referencing statutory provisions (e.g., CrPC, IPC, CPC, Arbitration Act) and landmark precedents under tight filing deadlines leads to missed ratio nuances and procedural defects.
4. **Fragmented Workflows**: Legal research, client contact records, cause list diaries, and case briefs are separated across disjointed tools, paper registers, and static PDF viewers without live synchronization.

---

## 💡 Solution Provided

**CourtAI** bridges the gap between deep judicial research and daily litigation management through an integrated, AI-powered counsel workspace:

- **Multimodal Legal Ingestion**: Upload complete court judgment PDFs or input complex legal queries. CourtAI's specialized judicial prompt architecture conducts a meticulous, 100% factually grounded legal analysis.
- **Strict Point-Wise Legal Intelligence**: Replaces dense paragraphs with structured, actionable insights:
  - 3–5 concise summary bullet points (What happened, The dispute, Ruling, Final outcome).
  - Key legal arguments, ratio decidendi, and procedural takeaways for counsel.
  - Extracted statutory sections, landmark precedents, and citations.
- **Interactive Judicial Hearing Calendar**: Automatically extracts next hearing dates, courtroom numbers, and presiding benches from case briefs and synchronizes them directly with an interactive cause list calendar.
- **Client Case Records Portfolio**: A centralized litigation dashboard providing client contact tracking, procedural stage management, and instant two-way synchronization with Supabase.
- **End-to-End Counsel Experience**: Designed with a clean, Clario-inspired layout featuring ambient dark hero banners, sliding case history drawers, and real-time Postgres change streams.

---

## ✨ Features

### ⚖️ 1. AI Legal Advisor & Case Briefing
- **Multimodal Document Upload**: Ingest judgments, petitions, and FIRs in PDF format directly into the advisor workspace.
- **Point-Wise Summaries**: Clear, simple, bulleted breakdown of the case background, contentions, and final decree.
- **Strategic Courtroom Takeaways**: Tailored legal strategies, burden of proof standards, and procedural objection points.
- **Statutory Provisions & Precedents**: Automated extraction and verification of applicable sections and reported citations (SCC, AIR, etc.).
- **Sliding Case History Drawer**: Pinned drawer on the right side of the chat interface allowing counsel to review, search, and reload past research sessions instantly.

### 📅 2. Interactive Judicial Hearing Calendar
- **Full Month Matrix Navigation**: Seamlessly navigate months and years with quick `< Month Year >` switcher and a 1-click **Today** jump.
- **Day-by-Day Cause List Filter**: Click any day cell on the calendar to instantly filter and view all hearings scheduled for that specific date in the right cause list.
- **Courtroom & Bench Details**: Displays allocated courtroom numbers, presiding judges, and cause list item positions (Regular / Supplementary list).
- **Urgent Listing Indicators**: Visual tags and priority banners for time-sensitive matters (Bail, Injunction, Stay orders).

### 📁 3. Client Case Records Portfolio
- **3-Column Compact Grid**: Responsive cards displaying client name, verified phone number, case number, filing date, court/forum, and stage.
- **Status Management**: 1-click toggle between `Active / Pending` and `Completed / Disposed` statuses, automatically syncing with the cause list.
- **Integrated Case Briefing**: Direct "💬 View Case & Chat" button routing any case record into the AI Advisor with case metadata preloaded.
- **Full CRUD Support**: Add new cases or edit courtroom allocations and hearing dates via modal forms with instant Supabase persistence.

### 🔄 4. Real-Time Cloud Synchronization
- **Postgres Realtime WebSockets**: Automatic data propagation between `case_records`, `hearing_dates`, and `advisor_sessions` without manual page refreshes.
- **Data Privacy & Security**: All records are strictly isolated by `user_id` utilizing Supabase Row Level Security (RLS).

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | [Next.js 16 (Turbopack)](https://nextjs.org/) (App Router, Partial Prerendering) |
| **UI Library** | [React 19](https://react.dev/) |
| **Styling & Design** | [Tailwind CSS v4](https://tailwindcss.com/) with custom design system |
| **Motion & Visuals** | [Motion (Framer Motion)](https://motion.dev/), [Rough Notation](https://roughnotation.com/) |
| **AI / LLM Engine** | [Google Gemini 2.5 / 1.5 Pro](https://ai.google.dev/) (Multimodal Document Intelligence) |
| **Database & Realtime** | [Supabase](https://supabase.com/) (PostgreSQL, WebSocket Realtime channels) |
| **Authentication** | Supabase Auth (Email / Password, Google OAuth, Counsel Demo Access) |
| **Language** | JavaScript (ES6+), TypeScript |

---

## 🔄 System Workflow & Architecture

```mermaid
flowchart TD
    subgraph Client ["Client (Next.js 16 + React 19)"]
        UI["Counsel Dashboard / Advisor / Calendar / Cases"]
        Upload["PDF Judgment Upload / Query Input"]
        RealtimeSub["Supabase Realtime Channel Listeners"]
    end

    subgraph Server ["Next.js Server API Routes"]
        AdvisorAPI["/api/advisor (Multimodal Processing)"]
        CasesAPI["/api/cases"]
        AuthAPI["/auth/api"]
    end

    subgraph AI ["AI Engine"]
        Gemini["Google Gemini Multimodal API"]
        PromptEngine["Judicial Prompt & Ratio Extraction Engine"]
    end

    subgraph Database ["Supabase (PostgreSQL Cloud)"]
        SessionsTable[("advisor_sessions")]
        CasesTable[("case_records")]
        HearingsTable[("hearing_dates")]
    end

    Upload -->|Base64 PDF + Prompt| AdvisorAPI
    AdvisorAPI --> PromptEngine --> Gemini
    Gemini -->|Point-Wise Legal JSON| AdvisorAPI
    AdvisorAPI -->|Persist Session & Hearing| SessionsTable
    AdvisorAPI -->|Sync Next Hearing Date| HearingsTable
    AdvisorAPI -->|Structured Brief Output| UI

    UI -->|Create / Update Case| CasesAPI --> CasesTable
    CasesTable -->|Trigger Hearing Sync| HearingsTable

    SessionsTable -.->|Postgres Changes| RealtimeSub
    CasesTable -.->|Postgres Changes| RealtimeSub
    HearingsTable -.->|Postgres Changes| RealtimeSub
    RealtimeSub -->|Live State Refresh| UI
```

---

## 🗄️ Database Schema Setup (Supabase)

Run the following SQL queries in your [Supabase SQL Editor](https://supabase.com/dashboard) to initialize the tables:

```sql
-- 1. Client Case Records Table
CREATE TABLE IF NOT EXISTS public.case_records (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_phone TEXT,
  client_email TEXT,
  case_title TEXT NOT NULL,
  case_number TEXT NOT NULL,
  court TEXT NOT NULL,
  category TEXT DEFAULT 'Civil Suit',
  status TEXT DEFAULT 'pending', -- 'pending' | 'completed'
  filing_date DATE DEFAULT CURRENT_DATE,
  next_hearing_date DATE,
  bench TEXT DEFAULT 'Assigned Bench',
  stage TEXT DEFAULT 'Under Proceedings',
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Judicial Hearing Dates Table
CREATE TABLE IF NOT EXISTS public.hearing_dates (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  case_title TEXT NOT NULL,
  case_number TEXT,
  client_name TEXT,
  client_phone TEXT,
  court TEXT NOT NULL,
  courtroom TEXT DEFAULT 'Courtroom 1',
  bench TEXT DEFAULT 'Hon. Bench',
  hearing_date TIMESTAMPTZ NOT NULL,
  item_no TEXT DEFAULT 'Regular Cause List',
  stage TEXT DEFAULT 'Hearing',
  citations TEXT,
  is_urgent BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'scheduled',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. AI Advisor Sessions Table
CREATE TABLE IF NOT EXISTS public.advisor_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'CRIMINAL LAW',
  query TEXT,
  file_name TEXT,
  response JSONB NOT NULL,
  hearing_info JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.case_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hearing_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisor_sessions ENABLE ROW LEVEL SECURITY;

-- Allow users to manage only their own data
CREATE POLICY "Users can manage their case_records" ON public.case_records
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their hearing_dates" ON public.hearing_dates
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their advisor_sessions" ON public.advisor_sessions
  FOR ALL USING (auth.uid() = user_id);
```

---

## 🚀 Installation & Local Setup

### 1. Prerequisites
- **Node.js**: `v18.18.0` or higher (Node 20+ recommended)
- **Package Manager**: `npm`, `pnpm`, or `yarn`
- **Supabase Account**: Free project on [supabase.com](https://supabase.com)
- **Google AI Studio Key**: API Key from [aistudio.google.com](https://aistudio.google.com/)

---

### 2. Clone the Repository
```bash
git clone https://github.com/your-username/ai-court-summarizer.git
cd ai-court-summarizer
```

---

### 3. Install Dependencies
```bash
npm install
```

---

### 4. Configure Environment Variables
Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Google Gemini API Key for Judicial Intelligence
GEMINI_API_KEY=your-gemini-api-key
NEXT_PUBLIC_GEMINI_API_KEY=your-gemini-api-key
```

---

### 5. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### 6. Build for Production
To test the production build with Turbopack optimizations:

```bash
npm run build
npm run start
```

---

## 📂 Project Directory Structure

```plaintext
ai-court-summarizer/
├── public/                     # Static media & icons
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/
│   │   │   ├── advisor/route.js# Gemini AI judicial intelligence engine
│   │   │   └── cases/route.js  # Cases query endpoint
│   │   ├── auth/               # Authentication page & OAuth callback
│   │   ├── main/
│   │   │   ├── layout.js       # App shell: Brand sidebar & header
│   │   │   ├── dashboard/      # Clario-style overview dashboard
│   │   │   ├── advisor/        # Multimodal AI Legal Advisor & Case History drawer
│   │   │   ├── cases/          # Case Records portfolio & status filter
│   │   │   ├── hearings/       # 2-column Cause List & Court Calendar
│   │   │   └── profile/        # Counsel profile & security
│   │   ├── layout.js           # Root HTML layout
│   │   └── page.js             # Root landing page
│   ├── components/
│   │   ├── cases/
│   │   │   └── CaseBanner.jsx  # Dark judicial hero banner
│   │   ├── dashboard/
│   │   │   ├── ActivityPanel.jsx
│   │   │   ├── AdvertisementBanner.jsx
│   │   │   ├── QuickActions.jsx
│   │   │   └── SideCalendar.jsx
│   │   ├── hearings/
│   │   │   └── CourtCalendar.jsx # Interactive judicial month matrix
│   │   └── ui/                 # Reusable typography & animated components
│   └── lib/
│       └── supabase.ts         # Supabase client & realtime configuration
├── .env.local                  # Environment credentials
├── package.json
└── README.md                   # Project documentation
```

---

## 🛡️ License

Distributed under the **MIT License**. See `LICENSE` for details.
