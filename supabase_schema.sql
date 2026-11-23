-- ============================================================================
-- COURT AI - PRODUCTION SUPABASE DATABASE SCHEMA
-- File: supabase_schema.sql
-- 
-- Tables Included:
-- 1. profiles           -> Lawyer Profile & Credentials linked to auth.users
-- 2. case_records       -> Case Records with Client Name & Status (Pending, Completed, etc.)
-- 3. hearing_dates      -> Hearing Calendar & Courtroom Dates
-- 4. judgment_library   -> Uploaded / Extracted Judgment Precedents & Citations
-- 5. advisor_sessions   -> AI Court Advisor Analyses & History
--
-- Instructions to run in Supabase:
-- 1. Open your Supabase Dashboard: https://supabase.com/dashboard/project/xengpvxzeyctgweerrcr
-- 2. Go to the "SQL Editor" tab on the left sidebar.
-- 3. Click "New query", paste this entire script, and click "RUN".
-- ============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. PROFILES TABLE (Lawyer & User Credentials)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    full_name TEXT,
    email TEXT,
    phone TEXT,
    bar_id TEXT,
    court TEXT DEFAULT 'Supreme Court of India & High Courts',
    specialization TEXT DEFAULT 'Criminal Appeals, Writs & Commercial Law',
    chamber_address TEXT,
    avatar_url TEXT
);

-- Trigger to automatically create a profile row upon new Supabase auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, phone)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Counsel'),
        new.email,
        COALESCE(new.raw_user_meta_data->>'phone', '')
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if already exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to read profiles"
    ON public.profiles FOR SELECT
    USING (true);

CREATE POLICY "Allow users to insert/update their profile"
    ON public.profiles FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow users to update profiles"
    ON public.profiles FOR UPDATE
    USING (true);

-- ============================================================================
-- 2. CASE RECORDS TABLE (Client Cases, Status: Pending, Completed, In Progress)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.case_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    client_phone TEXT,
    client_email TEXT,
    case_title TEXT NOT NULL,
    case_number TEXT NOT NULL,
    court TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Criminal Appeal',
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'in_progress' | 'completed' | 'urgent'
    filing_date DATE DEFAULT CURRENT_DATE,
    next_hearing_date DATE,
    bench TEXT,
    stage TEXT,
    summary TEXT
);

CREATE INDEX IF NOT EXISTS idx_case_records_user_id ON public.case_records (user_id);
CREATE INDEX IF NOT EXISTS idx_case_records_status ON public.case_records (status);
CREATE INDEX IF NOT EXISTS idx_case_records_created_at ON public.case_records (created_at DESC);

ALTER TABLE public.case_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to case_records"
    ON public.case_records FOR SELECT
    USING (true);

CREATE POLICY "Allow insert access to case_records"
    ON public.case_records FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow update access to case_records"
    ON public.case_records FOR UPDATE
    USING (true);

CREATE POLICY "Allow delete access to case_records"
    ON public.case_records FOR DELETE
    USING (true);

-- ============================================================================
-- 3. HEARING DATES TABLE (Upcoming Hearings Calendar)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hearing_dates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    case_id UUID REFERENCES public.case_records(id) ON DELETE SET NULL,
    case_title TEXT NOT NULL,
    case_number TEXT,
    client_name TEXT,
    court TEXT NOT NULL,
    courtroom TEXT DEFAULT 'Courtroom 1',
    bench TEXT,
    hearing_date TIMESTAMP WITH TIME ZONE NOT NULL,
    item_no TEXT,
    stage TEXT,
    citations TEXT,
    is_urgent BOOLEAN DEFAULT false,
    status TEXT DEFAULT 'scheduled' -- 'scheduled' | 'adjourned' | 'concluded'
);

CREATE INDEX IF NOT EXISTS idx_hearing_dates_hearing_date ON public.hearing_dates (hearing_date ASC);
CREATE INDEX IF NOT EXISTS idx_hearing_dates_user_id ON public.hearing_dates (user_id);

ALTER TABLE public.hearing_dates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to hearing_dates"
    ON public.hearing_dates FOR SELECT
    USING (true);

CREATE POLICY "Allow insert access to hearing_dates"
    ON public.hearing_dates FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow update access to hearing_dates"
    ON public.hearing_dates FOR UPDATE
    USING (true);

CREATE POLICY "Allow delete access to hearing_dates"
    ON public.hearing_dates FOR DELETE
    USING (true);

-- ============================================================================
-- 4. JUDGMENT LIBRARY TABLE (Stored Court Judgments, Precedents & Citations)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.judgment_library (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    citation TEXT NOT NULL,
    court TEXT NOT NULL,
    bench TEXT,
    judgment_date DATE DEFAULT CURRENT_DATE,
    pages INTEGER DEFAULT 1,
    sections TEXT,
    ratio TEXT,
    summary TEXT,
    pdf_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_judgment_library_created_at ON public.judgment_library (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_judgment_library_court ON public.judgment_library (court);

ALTER TABLE public.judgment_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to judgment_library"
    ON public.judgment_library FOR SELECT
    USING (true);

CREATE POLICY "Allow insert access to judgment_library"
    ON public.judgment_library FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow update access to judgment_library"
    ON public.judgment_library FOR UPDATE
    USING (true);

CREATE POLICY "Allow delete access to judgment_library"
    ON public.judgment_library FOR DELETE
    USING (true);

-- ============================================================================
-- 5. ADVISOR SESSIONS TABLE (AI Court Advisor Sessions & Analyses)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.advisor_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    user_query TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'CRIMINAL LAW',
    summary TEXT NOT NULL,
    key_points JSONB DEFAULT '[]'::jsonb,
    citations JSONB DEFAULT '[]'::jsonb,
    similar_judgments JSONB DEFAULT '[]'::jsonb,
    hearing_info JSONB DEFAULT '{}'::jsonb,
    rating NUMERIC(3, 1) DEFAULT 4.8,
    citation_count INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_advisor_sessions_created_at ON public.advisor_sessions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_advisor_sessions_category ON public.advisor_sessions (category);

ALTER TABLE public.advisor_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to advisor_sessions"
    ON public.advisor_sessions FOR SELECT
    USING (true);

CREATE POLICY "Allow insert access to advisor_sessions"
    ON public.advisor_sessions FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow update access to advisor_sessions"
    ON public.advisor_sessions FOR UPDATE
    USING (true);

CREATE POLICY "Allow delete access to advisor_sessions"
    ON public.advisor_sessions FOR DELETE
    USING (true);

-- ============================================================================
-- 6. ENABLE REAL-TIME REPLICATION FOR ALL TABLES
-- Enables live Supabase websocket updates (postgres_changes)
-- ============================================================================
DO $$
BEGIN
    -- Add tables to supabase_realtime publication if not already present
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'profiles'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'case_records'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.case_records;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'hearing_dates'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.hearing_dates;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'judgment_library'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.judgment_library;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'advisor_sessions'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.advisor_sessions;
    END IF;
END $$;
