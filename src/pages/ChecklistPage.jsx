import { useEffect, useState } from "react";
import { fetchDeliverables } from "../lib/api";

export default function ChecklistPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchDeliverables()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  async function handleCopyPrompt() {
    if (!data?.promptText) return;
    try {
      await navigator.clipboard.writeText(data.promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="space-y-6">
      <div className="card-surface p-6 sm:p-8 animate-fade-up">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4EFE6] border border-stone-200 text-xs font-medium text-stone-700 mb-3">
          Deliverables 2 &amp; 4
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 mb-1.5">
          Confidentiality &amp; Non-Advice Checklist
        </h1>
        <p className="text-sm text-stone-600 mb-5 leading-relaxed">
          Verification checklist for data protection, Supabase RLS, retention limits,
          non-legal-advice rules, and the complete Gemini extraction prompt.
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-900 p-3.5 rounded-xl text-sm">
            {error}
          </div>
        )}

        {!data && !error && (
          <div className="text-sm text-stone-500 py-4 animate-fade-in">
            Loading checklist and prompt...
          </div>
        )}

        {data && (
          <pre className="bg-[#FAF8F5] border border-stone-200/90 rounded-xl p-4 sm:p-5 text-xs text-stone-800 leading-relaxed overflow-x-auto whitespace-pre-wrap font-mono">
            {data.checklistText}
          </pre>
        )}
      </div>

      {data && (
        <div className="card-surface p-6 sm:p-8 animate-fade-up delay-75">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-stone-900">
                Administrative AI Extraction Prompt (Gemini)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Loaded directly from{" "}
                <code className="bg-stone-100 px-1.5 py-0.5 rounded text-stone-700">
                  prompts/intake_extraction_prompt.txt
                </code>
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              {copied ? "Copied!" : "Copy Prompt"}
            </button>
          </div>
          <pre className="bg-[#FAF8F5] border border-stone-200/90 rounded-xl p-4 sm:p-5 text-xs text-stone-800 leading-relaxed overflow-x-auto whitespace-pre-wrap font-mono">
            {data.promptText}
          </pre>
        </div>
      )}
    </div>
  );
}
