import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";

import { requireStaffAuth } from "./middleware/auth.js";
import { sendConfirmationEmail } from "./services/emailService.js";
import { analyzeEnquiryWithAI, loadExtractionPrompt } from "./services/geminiService.js";
import {
  checkPotentialConflicts,
  createEnquiryRecord,
  deleteEnquiryById,
  generateReceiptToken,
  getEnquiryById,
  getEnquiryByReference,
  getRetentionDays,
  isSupabaseConfigured,
  listAllEnquiries,
  purgeExpiredEnquiries,
  updateEnquiryReview,
} from "./services/supabaseService.js";

if (process.env.NODE_ENV !== "test") {
  dotenv.config();
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CHECKLIST_PATH = path.resolve(__dirname, "../docs/confidentiality_and_non_advice_checklist.md");

const app = express();
const PORT = process.env.PORT || 5001;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(helmet());
app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json({ limit: "1mb" }));

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s().]{7,20}$/;

function validateEnquiryInput(body) {
  const errors = [];
  const full_name = String(body.full_name || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();
  const location_stated = String(body.location_stated || "").trim();
  const important_dates_input = String(body.important_dates_input || "").trim();
  const matter_description = String(body.matter_description || "").trim();

  if (full_name.length < 2) {
    errors.push("Full name must be at least 2 characters.");
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push("Please provide a valid email address.");
  }
  if (phone && !PHONE_REGEX.test(phone)) {
    errors.push("Phone number format looks invalid (use 7-20 digits, spaces, or dashes).");
  }
  if (matter_description.length < 10) {
    errors.push("Please provide a matter description of at least 10 characters.");
  }

  return {
    errors,
    cleaned: {
      full_name,
      email,
      phone,
      location_stated,
      important_dates_input,
      matter_description,
    },
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
    resendConfigured: Boolean((process.env.RESEND_API_KEY || "").trim()),
    retentionDays: getRetentionDays(),
  });
});

app.get("/api/deliverables", (_req, res) => {
  const promptText = loadExtractionPrompt();
  const checklistText = fs.readFileSync(CHECKLIST_PATH, "utf-8");
  res.json({
    promptText,
    checklistText,
    retentionDays: getRetentionDays(),
  });
});

// Public endpoint: submit a new enquiry
app.post("/api/enquiries", async (req, res) => {
  try {
    const { errors, cleaned } = validateEnquiryInput(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join(" "), errors });
    }

    // 1. Run Gemini AI administrative extraction
    const aiResult = await analyzeEnquiryWithAI(cleaned);

    // 2. Check for potential party conflicts (flag only, never decide)
    const allParties = Array.from(
      new Set([...(aiResult.involved_parties || []), ...(aiResult.conflict_check_parties || [])])
    );
    const conflictMatches = await checkPotentialConflicts(allParties, cleaned.matter_description);

    // 3. Send confirmation email via Resend (or graceful fallback)
    const receiptToken = generateReceiptToken();
    const preRecord = {
      ...cleaned,
      matter_category: aiResult.matter_category,
      jurisdiction_stated: aiResult.jurisdiction_stated,
      brief_issue_summary: aiResult.brief_issue_summary,
      important_dates: aiResult.important_dates || [],
      involved_parties: aiResult.involved_parties || [],
      missing_administrative_info: aiResult.missing_administrative_info || [],
      neutral_follow_up_questions: aiResult.neutral_follow_up_questions || [],
      urgency_status: aiResult.urgency_status,
      urgency_reason: aiResult.urgency_reason,
      conflict_flag: conflictMatches.length > 0,
      conflict_matches: conflictMatches,
      legal_advice_requested: Boolean(aiResult.legal_advice_requested),
      non_advice_notice: aiResult.non_advice_notice || "",
      ai_model_used: aiResult.ai_model_used,
      receipt_token: receiptToken,
      email_status: "Pending",
    };

    const saved = await createEnquiryRecord(preRecord);
    const emailResult = await sendConfirmationEmail({
      toEmail: cleaned.email,
      fullName: cleaned.full_name,
      referenceId: saved.reference_id,
      matterCategory: saved.matter_category,
    });

    saved.email_status = emailResult.status;

    return res.status(201).json({
      reference_id: saved.reference_id,
      receipt_token: saved.receipt_token,
      enquiry: {
        reference_id: saved.reference_id,
        full_name: saved.full_name,
        matter_category: saved.matter_category,
        jurisdiction_stated: saved.jurisdiction_stated,
        brief_issue_summary: saved.brief_issue_summary,
        important_dates: saved.important_dates,
        involved_parties: saved.involved_parties,
        missing_administrative_info: saved.missing_administrative_info,
        neutral_follow_up_questions: saved.neutral_follow_up_questions,
        urgency_status: saved.urgency_status,
        urgency_reason: saved.urgency_reason,
        conflict_flag: saved.conflict_flag,
        legal_advice_requested: saved.legal_advice_requested,
        non_advice_notice: saved.non_advice_notice,
        ai_model_used: saved.ai_model_used,
        email_status: emailResult.status,
        created_at: saved.created_at,
        retention_expires_at: saved.retention_expires_at,
      },
    });
  } catch (err) {
    console.error("Error submitting enquiry:", err);
    return res.status(500).json({
      error: "Failed to process enquiry. Please verify backend configuration and try again.",
    });
  }
});

// Token-protected receipt endpoint (prevents public browsing of other clients' enquiries)
app.get("/api/enquiries/receipt/:referenceId", async (req, res) => {
  try {
    const token = String(req.query.token || "").trim();
    const record = await getEnquiryByReference(req.params.referenceId);
    if (!record) {
      return res.status(404).json({ error: "Enquiry not found." });
    }
    if (!token || token !== record.receipt_token) {
      return res.status(403).json({
        error: "Access denied. A valid receipt token is required to view this summary.",
      });
    }
    return res.json({ enquiry: record });
  } catch (err) {
    return res.status(500).json({ error: "Could not load receipt summary." });
  }
});

// Protected Staff Routes (requires valid Supabase Auth JWT)
app.get("/api/staff/enquiries", requireStaffAuth, async (_req, res) => {
  try {
    const enquiries = await listAllEnquiries();
    const stats = {
      total: enquiries.length,
      normal: enquiries.filter((e) => e.urgency_status === "Normal").length,
      attention: enquiries.filter((e) => e.urgency_status === "Attention Required").length,
      urgent: enquiries.filter((e) => e.urgency_status === "Urgent").length,
      awaitingReview: enquiries.filter((e) => e.staff_status === "Awaiting Review").length,
      potentialConflicts: enquiries.filter((e) => e.conflict_flag).length,
    };
    return res.json({ enquiries, stats, retentionDays: getRetentionDays() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/staff/enquiries/:id", requireStaffAuth, async (req, res) => {
  try {
    const enquiry = await getEnquiryById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ error: "Enquiry not found." });
    }
    return res.json({ enquiry });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch("/api/staff/enquiries/:id", requireStaffAuth, async (req, res) => {
  try {
    const { staff_status, staff_notes } = req.body || {};
    const updated = await updateEnquiryReview(req.params.id, {
      staff_status,
      staff_notes,
      reviewed_by: req.staffUser?.email || "Authorized Staff",
    });
    if (!updated) {
      return res.status(404).json({ error: "Enquiry not found." });
    }
    return res.json({ enquiry: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete("/api/staff/enquiries/:id", requireStaffAuth, async (req, res) => {
  try {
    await deleteEnquiryById(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/staff/purge", requireStaffAuth, async (_req, res) => {
  try {
    const deletedCount = await purgeExpiredEnquiries();
    return res.json({ deletedCount });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
  });
}

export default app;
