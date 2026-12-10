import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

const DEFAULT_KNOWN_PARTIES = [
  { party_name: "Apex Logistics Ltd", relationship: "Existing Corporate Client", matter_ref: "MAT-2025-104" },
  { party_name: "Greenfield Properties", relationship: "Former Client", matter_ref: "MAT-2024-088" },
  { party_name: "Marcus Vance", relationship: "Opposing Party in Active Matter", matter_ref: "MAT-2026-019" },
];

// Used only when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not yet configured
const memoryStore = {
  enquiries: [],
  knownParties: [...DEFAULT_KNOWN_PARTIES],
};

export function getSupabaseAdmin() {
  const rawUrl = (process.env.SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!rawUrl || !key) return null;
  let cleanUrl = rawUrl;
  try {
    cleanUrl = new URL(rawUrl).origin;
  } catch {
    cleanUrl = rawUrl.replace(/\/+$/, "");
  }
  return createClient(cleanUrl, key, { auth: { persistSession: false } });
}

export function isSupabaseConfigured() {
  return Boolean(
    (process.env.SUPABASE_URL || "").trim() &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim()
  );
}

export function getRetentionDays() {
  const parsed = Number.parseInt(process.env.RETENTION_DAYS || "90", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 90;
}

export function generateReferenceId(existingCount = 0) {
  const year = new Date().getUTCFullYear();
  const rand = crypto.randomInt(100, 999);
  return `ENQ-${year}-${String(existingCount + 1).padStart(3, "0")}-${rand}`;
}

export function generateReceiptToken() {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Checks extracted parties and description against known_parties.
 * Never decides whether a legal conflict exists — only flags for qualified staff review.
 */
export async function checkPotentialConflicts(involvedParties = [], matterDescription = "") {
  const supabase = getSupabaseAdmin();
  let knownParties = memoryStore.knownParties;

  if (supabase) {
    const { data, error } = await supabase
      .from("known_parties")
      .select("party_name, relationship, matter_ref");
    if (!error && Array.isArray(data)) {
      knownParties = data;
    }
  }

  const lowerParties = involvedParties.map((p) => String(p).toLowerCase());
  const lowerDesc = String(matterDescription).toLowerCase();
  const matches = [];

  for (const kp of knownParties) {
    const knownLower = kp.party_name.toLowerCase();
    const matchedInParties = lowerParties.some(
      (p) => p.length >= 4 && (p.includes(knownLower) || knownLower.includes(p))
    );
    const matchedInDesc = lowerDesc.includes(knownLower);

    if (matchedInParties || matchedInDesc) {
      matches.push({
        party_name: kp.party_name,
        relationship: kp.relationship,
        matter_ref: kp.matter_ref,
      });
    }
  }

  return matches;
}

export async function createEnquiryRecord(payload) {
  const supabase = getSupabaseAdmin();
  const retentionDays = getRetentionDays();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000);

  if (!supabase) {
    const record = {
      id: crypto.randomUUID(),
      reference_id: generateReferenceId(memoryStore.enquiries.length),
      ...payload,
      staff_status: "Awaiting Review",
      staff_notes: "",
      reviewed_by: "",
      reviewed_at: null,
      created_at: now.toISOString(),
      retention_expires_at: expiresAt.toISOString(),
    };
    memoryStore.enquiries.unshift(record);
    return record;
  }

  const { count } = await supabase
    .from("enquiries")
    .select("*", { count: "exact", head: true });

  const recordToInsert = {
    reference_id: generateReferenceId(count || 0),
    ...payload,
    staff_status: "Awaiting Review",
    retention_expires_at: expiresAt.toISOString(),
  };

  const { data, error } = await supabase
    .from("enquiries")
    .insert(recordToInsert)
    .select()
    .single();

  if (error) {
    throw new Error(`Supabase insert failed: ${error.message}`);
  }
  return data;
}

export async function getEnquiryByReference(referenceId) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return memoryStore.enquiries.find((e) => e.reference_id === referenceId) || null;
  }

  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .eq("reference_id", referenceId)
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase fetch failed: ${error.message}`);
  }
  return data;
}

export async function listAllEnquiries() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return [...memoryStore.enquiries];
  }

  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Supabase list failed: ${error.message}`);
  }
  return data || [];
}

export async function getEnquiryById(id) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return memoryStore.enquiries.find((e) => e.id === id) || null;
  }

  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase detail failed: ${error.message}`);
  }
  return data;
}

export async function updateEnquiryReview(id, { staff_status, staff_notes, reviewed_by }) {
  const allowed = ["Awaiting Review", "Reviewed", "Archived"];
  const safeStatus = allowed.includes(staff_status) ? staff_status : "Awaiting Review";
  const nowIso = new Date().toISOString();

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const idx = memoryStore.enquiries.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    memoryStore.enquiries[idx] = {
      ...memoryStore.enquiries[idx],
      staff_status: safeStatus,
      staff_notes: String(staff_notes || "").trim(),
      reviewed_by: reviewed_by || "",
      reviewed_at: nowIso,
    };
    return memoryStore.enquiries[idx];
  }

  const { data, error } = await supabase
    .from("enquiries")
    .update({
      staff_status: safeStatus,
      staff_notes: String(staff_notes || "").trim(),
      reviewed_by: reviewed_by || "",
      reviewed_at: nowIso,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(`Supabase update failed: ${error.message}`);
  }
  return data;
}

export async function deleteEnquiryById(id) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const before = memoryStore.enquiries.length;
    memoryStore.enquiries = memoryStore.enquiries.filter((e) => e.id !== id);
    return before !== memoryStore.enquiries.length;
  }

  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) {
    throw new Error(`Supabase delete failed: ${error.message}`);
  }
  return true;
}

export async function purgeExpiredEnquiries() {
  const supabase = getSupabaseAdmin();
  const nowIso = new Date().toISOString();

  if (!supabase) {
    const before = memoryStore.enquiries.length;
    memoryStore.enquiries = memoryStore.enquiries.filter((e) => e.retention_expires_at > nowIso);
    return before - memoryStore.enquiries.length;
  }

  const { data, error } = await supabase
    .from("enquiries")
    .delete()
    .lte("retention_expires_at", nowIso)
    .select("id");

  if (error) {
    throw new Error(`Supabase purge failed: ${error.message}`);
  }
  return (data || []).length;
}
