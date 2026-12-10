import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI } from "@google/generative-ai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROMPT_PATH = path.resolve(__dirname, "../../prompts/intake_extraction_prompt.txt");

const FORBIDDEN_ADVICE_PHRASES = [
  "you should sue",
  "you have a strong case",
  "you have a weak case",
  "likely to win",
  "likely to lose",
  "we recommend filing",
  "your legal rights were violated",
];

export function loadExtractionPrompt() {
  return fs.readFileSync(PROMPT_PATH, "utf-8");
}

function sanitizeNonAdviceOutput(data) {
  const safe = { ...data };

  let summary = String(safe.brief_issue_summary || "").trim();
  const lowerSummary = summary.toLowerCase();
  if (FORBIDDEN_ADVICE_PHRASES.some((phrase) => lowerSummary.includes(phrase))) {
    summary =
      "Prospective client submitted an administrative enquiry for pre-consultation review. Facts have been organized without legal evaluation.";
  }
  safe.brief_issue_summary = summary;

  if (Array.isArray(safe.neutral_follow_up_questions)) {
    safe.neutral_follow_up_questions = safe.neutral_follow_up_questions
      .map((q) => String(q).trim())
      .filter((q) => q && !FORBIDDEN_ADVICE_PHRASES.some((p) => q.toLowerCase().includes(p)));
  } else {
    safe.neutral_follow_up_questions = [];
  }

  const allowedUrgency = ["Normal", "Attention Required", "Urgent"];
  if (!allowedUrgency.includes(safe.urgency_status)) {
    safe.urgency_status = "Normal";
  }

  return safe;
}

/**
 * Fallback administrative extractor used only if GEMINI_API_KEY is not configured
 * or if the external API is unreachable during offline testing.
 */
function runOfflineFallback(enquiry) {
  const desc = (enquiry.matter_description || "").trim();
  const lower = desc.toLowerCase();
  const datesInput = (enquiry.important_dates_input || "").trim();
  const location = (enquiry.location_stated || "").trim();
  const phone = (enquiry.phone || "").trim();

  // 1. Matter category
  const categoryRules = [
    ["Employment", ["employment", "employer", "fired", "terminated", "paycheck", "severance", "wages", "workplace"]],
    ["Landlord-Tenant / Property", ["landlord", "tenant", "eviction", "lease", "rent", "apartment", "deposit"]],
    ["Contract / Commercial", ["contract", "invoice", "vendor", "supplier", "breach", "agreement", "logistics"]],
    ["Family", ["divorce", "custody", "child support", "alimony", "marriage"]],
    ["Personal Injury", ["accident", "injury", "car", "hospital", "parking lot", "crash"]],
    ["Consumer Dispute", ["refund", "warranty", "defective", "merchant"]],
  ];
  let matter_category = "Other / General";
  for (const [cat, keywords] of categoryRules) {
    if (keywords.some((k) => lower.includes(k))) {
      matter_category = cat;
      break;
    }
  }

  // 2. Important dates
  const important_dates = [];
  const seenDates = new Set();
  if (datesInput) {
    important_dates.push({
      date_text: datesInput,
      description: "Provided in Important Dates field",
    });
    seenDates.add(datesInput.toLowerCase());
  }
  const isoMatches = desc.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [];
  for (const d of isoMatches) {
    if (!seenDates.has(d.toLowerCase())) {
      seenDates.add(d.toLowerCase());
      important_dates.push({
        date_text: d,
        description: "Calendar date mentioned in matter description",
      });
    }
  }

  // 3. Involved parties (companies with suffixes & two-word proper names)
  const parties = new Set();
  const orgMatches =
    desc.match(
      /\b[A-Z][A-Za-z0-9&'-]+(?:\s+[A-Z][A-Za-z0-9&'-]+){0,3}\s+(?:Ltd|LLC|Inc|Corp|Properties|Group|Services|Apartments)\b/g
    ) || [];
  orgMatches.forEach((m) => parties.add(m));

  const ignoreFirst = new Set([
    "January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December",
    "Austin", "Chicago", "Seattle", "Texas", "Illinois", "Washington",
  ]);
  const personMatches = desc.match(/\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/g) || [];
  for (const p of personMatches) {
    const first = p.split(" ")[0];
    if (!ignoreFirst.has(first) && p.toLowerCase() !== enquiry.full_name.toLowerCase()) {
      const alreadyInOrg = [...parties].some((org) => org.includes(p));
      if (!alreadyInOrg) parties.add(p);
    }
  }

  // 4. Urgency detection
  let urgency_status = "Normal";
  let urgency_reason = "No urgent deadlines mentioned.";
  const urgentTerms = ["urgent", "eviction", "hearing", "summons", "tomorrow", "this week", "deadline"];
  const foundUrgent = urgentTerms.filter((t) => `${datesInput} ${desc}`.toLowerCase().includes(t));
  if (foundUrgent.length > 0) {
    urgency_status = "Urgent";
    urgency_reason = `Time-sensitive term(s) detected: ${foundUrgent.slice(0, 3).join(", ")}.`;
  } else if (important_dates.length > 0 && (lower.includes("notice") || lower.includes("ended"))) {
    urgency_status = "Attention Required";
    urgency_reason = "Recent event or notice date requires timely staff scheduling.";
  }

  // 5. Missing administrative info & neutral follow-up questions
  const missing_administrative_info = [];
  const neutral_follow_up_questions = [];

  if (!phone) {
    missing_administrative_info.push("Phone number");
    neutral_follow_up_questions.push("Could you please provide a phone number where our staff can reach you?");
  }
  if (!location) {
    missing_administrative_info.push("Location or jurisdiction");
    neutral_follow_up_questions.push("Could you provide the city and state where this matter occurred?");
  }
  if (important_dates.length === 0) {
    missing_administrative_info.push("Important dates");
    neutral_follow_up_questions.push("Could you share the approximate date of the incident or any upcoming deadlines?");
  }
  if (parties.size === 0) {
    missing_administrative_info.push("Names of other involved individuals or organizations");
    neutral_follow_up_questions.push("Could you provide the name of the other person or organization involved for our conflict check?");
  }

  // 6. Legal advice request detection
  const advicePatterns = ["should i sue", "will i win", "what are my rights", "do i have a case", "what should i do legally"];
  const legal_advice_requested = advicePatterns.some((p) => lower.includes(p));
  const non_advice_notice = legal_advice_requested
    ? "This intake system only collects and organizes enquiry information. It cannot provide legal advice or assess your case; a qualified legal professional can discuss your situation during a consultation."
    : "";

  const jurisdiction_stated = location || "Not provided";
  const brief_issue_summary = `Prospective client ${enquiry.full_name} submitted an enquiry categorized as ${matter_category} (stated jurisdiction: ${jurisdiction_stated}). ${
    important_dates.length > 0
      ? `Key date noted: ${important_dates[0].date_text}.`
      : "No specific dates were provided."
  }`;

  return sanitizeNonAdviceOutput({
    matter_category,
    jurisdiction_stated,
    brief_issue_summary,
    important_dates,
    involved_parties: [...parties],
    missing_administrative_info,
    neutral_follow_up_questions,
    urgency_status,
    urgency_reason,
    conflict_check_parties: [...parties],
    legal_advice_requested,
    non_advice_notice,
    ai_model_used: "Offline Administrative Fallback (Set GEMINI_API_KEY for live Gemini)",
  });
}

/**
 * Analyze a legal enquiry using Google Gemini API with the administrative prompt.
 */
export async function analyzeEnquiryWithAI(enquiry) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return runOfflineFallback(enquiry);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.8-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const systemPrompt = loadExtractionPrompt();
    const userInput = [
      `full_name: ${enquiry.full_name}`,
      `email: ${enquiry.email}`,
      `phone: ${enquiry.phone || "Not provided"}`,
      `location_stated: ${enquiry.location_stated || "Not provided"}`,
      `important_dates_input: ${enquiry.important_dates_input || "Not provided"}`,
      `matter_description: ${enquiry.matter_description}`,
    ].join("\n");

    const result = await model.generateContent(`${systemPrompt}\n\nSUBMITTED ENQUIRY:\n${userInput}`);
    const rawText = result.response.text();
    const parsed = JSON.parse(rawText);
    parsed.ai_model_used = "Google Gemini (gemini-3.8-flash)";
    return sanitizeNonAdviceOutput(parsed);
  } catch (err) {
    console.error("Gemini API error, using fallback:", err.message);
    return runOfflineFallback(enquiry);
  }
}
