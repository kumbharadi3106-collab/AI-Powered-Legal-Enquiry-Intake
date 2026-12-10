# Confidentiality & Non-Legal-Advice Checklist
**Case Study No. 191 — AI-Powered Legal Enquiry Intake**

## 1. Non-Legal-Advice & AI Boundaries
- [x] **No Legal Advice:** The Gemini prompt (`prompts/intake_extraction_prompt.txt`) strictly forbids recommending legal actions or advising users on their rights.
- [x] **No Case Merit Assessment:** The AI never evaluates whether a case is strong, weak, or likely to succeed.
- [x] **No Outcome Prediction:** The AI never predicts court decisions or settlement values.
- [x] **No Invented Facts:** Missing dates, locations, or party names are marked as `"Not provided"` or listed in `missing_administrative_info`.
- [x] **Polite Non-Advice Handling:** If a user asks for legal advice, the system flags `legal_advice_requested = true` and displays a neutral notice explaining that only a qualified legal professional can discuss their situation.
- [x] **Staff-Only Conflict Decisions:** Matching a party name against `known_parties` only raises an administrative flag (`conflict_flag = true`) for qualified staff to verify.

## 2. Confidentiality & Access Controls
- [x] **Backend-Only Secrets:** `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY` are stored in `backend/.env` and never exposed to the React frontend.
- [x] **Supabase Authentication:** Staff dashboard routes require a valid Supabase Auth JWT verified by Express middleware (`backend/middleware/auth.js`).
- [x] **Row Level Security (RLS):** Enabled on `public.enquiries` and `public.known_parties` in `supabase/schema.sql` so unauthenticated users cannot query confidential records.
- [x] **Receipt Token Access:** After submission, the user's receipt summary is only accessible with the unique `receipt_token` generated for that submission.
- [x] **No Public Enquiry Listing:** Public endpoints never list or search submitted enquiries.

## 3. Receipt Confirmation & Representation Disclaimer
- [x] **Resend Email Confirmation:** Sends an email confirmation (with graceful on-screen confirmation fallback when Resend is not yet configured).
- [x] **Explicit Non-Representation Notice:** Both the email and on-screen receipt clearly state that submitting an enquiry does **not** establish an attorney-client relationship or confirm legal representation.

## 4. Data Retention Policy
- [x] **Configurable Retention Period:** Controlled via `RETENTION_DAYS` in `backend/.env` (default: `90` days).
- [x] **Automated Expiry Timestamp:** Every enquiry stores `retention_expires_at`.
- [x] **Staff Purge Action:** Authorized staff can purge expired records from the Staff Dashboard or run `purge_expired_enquiries()` in Supabase.
