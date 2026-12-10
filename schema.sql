-- ============================================================================
-- Case Study No. 191: AI-Powered Legal Enquiry Intake
-- Supabase PostgreSQL Schema & Row Level Security (RLS) Policies
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Enquiries Table
CREATE TABLE IF NOT EXISTS public.enquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_id TEXT UNIQUE NOT NULL,
    receipt_token TEXT NOT NULL,

    -- Submitted client fields
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    location_stated TEXT DEFAULT '',
    matter_description TEXT NOT NULL,
    important_dates_input TEXT DEFAULT '',

    -- AI-extracted administrative fields
    matter_category TEXT NOT NULL DEFAULT 'Other / General',
    jurisdiction_stated TEXT NOT NULL DEFAULT 'Not provided',
    brief_issue_summary TEXT NOT NULL,
    important_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
    involved_parties JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_administrative_info JSONB NOT NULL DEFAULT '[]'::jsonb,
    neutral_follow_up_questions JSONB NOT NULL DEFAULT '[]'::jsonb,

    -- Triage & Flags (for staff review only)
    urgency_status TEXT NOT NULL DEFAULT 'Normal'
        CHECK (urgency_status IN ('Normal', 'Attention Required', 'Urgent')),
    urgency_reason TEXT DEFAULT 'No urgent deadlines mentioned.',
    conflict_flag BOOLEAN NOT NULL DEFAULT FALSE,
    conflict_matches JSONB NOT NULL DEFAULT '[]'::jsonb,
    legal_advice_requested BOOLEAN NOT NULL DEFAULT FALSE,
    non_advice_notice TEXT DEFAULT '',

    -- Email & Processing metadata
    ai_model_used TEXT NOT NULL DEFAULT 'gemini-2.0-flash',
    email_status TEXT NOT NULL DEFAULT 'Not configured (On-screen receipt shown)',

    -- Staff workflow fields
    staff_status TEXT NOT NULL DEFAULT 'Awaiting Review'
        CHECK (staff_status IN ('Awaiting Review', 'Reviewed', 'Archived')),
    staff_notes TEXT DEFAULT '',
    reviewed_by TEXT DEFAULT '',
    reviewed_at TIMESTAMPTZ,

    -- Timestamps & Retention Policy (default 90 days)
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    retention_expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '90 days')
);

-- 2. Known Parties Table (for preliminary conflict-check flagging)
CREATE TABLE IF NOT EXISTS public.known_parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    party_name TEXT UNIQUE NOT NULL,
    relationship TEXT NOT NULL,
    matter_ref TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed fictional known parties for testing conflict-check flags
INSERT INTO public.known_parties (party_name, relationship, matter_ref)
VALUES
    ('Apex Logistics Ltd', 'Existing Corporate Client', 'MAT-2025-104'),
    ('Greenfield Properties', 'Former Client', 'MAT-2024-088'),
    ('Marcus Vance', 'Opposing Party in Active Matter', 'MAT-2026-019')
ON CONFLICT (party_name) DO NOTHING;

-- 3. Row Level Security (RLS) & Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.enquiries TO service_role;
GRANT ALL ON TABLE public.known_parties TO service_role;
GRANT SELECT, UPDATE, DELETE ON TABLE public.enquiries TO authenticated;
GRANT SELECT ON TABLE public.known_parties TO authenticated;

ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.known_parties ENABLE ROW LEVEL SECURITY;

-- Public (anon) users CANNOT read, update, or delete enquiries directly.
-- All public submissions go through the Express backend using the Service Role key.
DROP POLICY IF EXISTS "Authenticated staff can view enquiries" ON public.enquiries;
CREATE POLICY "Authenticated staff can view enquiries"
    ON public.enquiries
    FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated staff can update enquiries" ON public.enquiries;
CREATE POLICY "Authenticated staff can update enquiries"
    ON public.enquiries
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated staff can delete enquiries" ON public.enquiries;
CREATE POLICY "Authenticated staff can delete enquiries"
    ON public.enquiries
    FOR DELETE
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated staff can view known parties" ON public.known_parties;
CREATE POLICY "Authenticated staff can view known parties"
    ON public.known_parties
    FOR SELECT
    TO authenticated
    USING (true);

-- 4. Data Retention Helper Function
CREATE OR REPLACE FUNCTION public.purge_expired_enquiries()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.enquiries
    WHERE retention_expires_at <= NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;
