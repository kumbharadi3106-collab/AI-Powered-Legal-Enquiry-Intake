import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { fetchReceiptSummary } from "../lib/api";

function UrgencyBadge({ status }) {
  const styles = {
    Urgent: "bg-red-100 text-red-800 border-red-200",
    "Attention Required": "bg-amber-100 text-amber-900 border-amber-200",
    Normal: "bg-stone-200/70 text-stone-800 border-stone-300",
  };
  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-md border ${
        styles[status] || styles.Normal
      }`}
    >
      {status}
    </span>
  );
}

export default function SummaryPage() {
  const { referenceId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [enquiry, setEnquiry] = useState(location.state?.enquiry || null);
  const [loading, setLoading] = useState(!location.state?.enquiry);
  const [error, setError] = useState("");

  useEffect(() => {
    if (enquiry) return;
    const token = searchParams.get("token") || "";
    fetchReceiptSummary(referenceId, token)
      .then((res) => setEnquiry(res.enquiry))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [enquiry, referenceId, searchParams]);

  if (loading) {
    return (
      <div className="card-surface p-8 flex items-center gap-3 text-sm text-stone-600 animate-fade-in">
        <svg className="animate-spin w-4 h-4 text-amber-800" viewBox="0 0 24 24" fill="none">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
          />
        </svg>
        Loading intake summary...
      </div>
    );
  }

  if (error || !enquiry) {
    return (
      <div className="card-surface border-red-200 p-6 animate-fade-up">
        <h1 className="font-serif text-xl font-semibold text-red-900 mb-2">
          Unable to View Summary
        </h1>
        <p className="text-sm text-red-700 mb-4">{error || "Enquiry record not found."}</p>
        <Link to="/" className="btn-secondary text-xs">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-emerald-50/85 border border-emerald-200 rounded-xl p-5 sm:p-6 text-emerald-950 animate-fade-up">
        <div className="flex items-start gap-3">
          <span className="w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path
                fillRule="evenodd"
                d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.414 0l-3.25-3.25a1 1 0 111.414-1.42l2.543 2.544 6.543-6.544a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold mb-1">
              Enquiry Received — Confirmation
            </h1>
            <p className="text-sm leading-relaxed">
              Thank you, <strong>{enquiry.full_name}</strong>. Your enquiry has been logged under
              Reference ID{" "}
              <span className="inline-block bg-white/80 border border-emerald-300 px-2 py-0.5 rounded font-semibold tabular-nums">
                {enquiry.reference_id}
              </span>
              .
            </p>
            <p className="text-xs mt-2 text-emerald-800">
              Email Status: <span className="font-medium">{enquiry.email_status}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 animate-fade-up delay-75">
        <strong className="font-semibold">Important Notice — No Legal Representation:</strong>{" "}
        Receiving this enquiry does <strong>not</strong> establish an attorney-client relationship
        or mean our firm has accepted your case. Qualified legal staff will review your intake
        summary before any consultation.
      </div>

      {enquiry.legal_advice_requested && (
        <div className="bg-[#F5EFE6] border border-amber-300/80 rounded-xl p-4 text-sm text-stone-900 animate-fade-up delay-75">
          <strong className="font-semibold text-amber-900">Note Regarding Your Question:</strong>{" "}
          {enquiry.non_advice_notice ||
            "This system only collects and organizes enquiry information. A qualified legal professional can discuss your situation during a consultation."}
        </div>
      )}

      <div className="card-surface p-6 sm:p-8 space-y-6 animate-fade-up delay-150">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200/80 pb-4">
          <h2 className="font-serif text-xl font-semibold text-stone-900">
            Structured Intake Summary
          </h2>
          <p className="text-xs text-stone-500">Processed by: {enquiry.ai_model_used}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1">
              Matter Category
            </div>
            <div className="font-semibold text-stone-900">{enquiry.matter_category}</div>
          </div>
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1">
              Stated Jurisdiction
            </div>
            <div className="font-semibold text-stone-900">{enquiry.jurisdiction_stated}</div>
          </div>
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1.5">
              Urgency Status
            </div>
            <UrgencyBadge status={enquiry.urgency_status} />
            <div className="text-xs text-stone-600 mt-1.5">{enquiry.urgency_reason}</div>
          </div>
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1.5">
              Conflict Check
            </div>
            {enquiry.conflict_flag ? (
              <span className="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                Flagged for Staff Review
              </span>
            ) : (
              <span className="text-xs font-medium text-stone-700">Staff Will Verify</span>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-stone-900 mb-1.5">Brief Issue Summary</h3>
          <p className="text-sm text-stone-700 leading-relaxed">{enquiry.brief_issue_summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-stone-200/70">
          <div>
            <h3 className="text-sm font-semibold text-stone-900 mb-2">Important Dates</h3>
            {enquiry.important_dates?.length > 0 ? (
              <ul className="list-disc ml-5 text-sm text-stone-700 space-y-1.5">
                {enquiry.important_dates.map((d, i) => (
                  <li key={i}>
                    <strong className="text-stone-900">{d.date_text}</strong> — {d.description}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-stone-500">Not provided.</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-stone-900 mb-2">Involved Parties</h3>
            {enquiry.involved_parties?.length > 0 ? (
              <ul className="list-disc ml-5 text-sm text-stone-700 space-y-1.5">
                {enquiry.involved_parties.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-stone-500">Not provided.</p>
            )}
          </div>
        </div>
      </div>

      {(enquiry.missing_administrative_info?.length > 0 ||
        enquiry.neutral_follow_up_questions?.length > 0) && (
        <div className="card-surface p-6 sm:p-8 animate-fade-up delay-225">
          <h2 className="font-serif text-lg font-semibold text-stone-900 mb-3">
            Missing Administrative Information &amp; Follow-Up Questions
          </h2>
          {enquiry.missing_administrative_info?.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1.5">
                Missing Details
              </p>
              <ul className="list-disc ml-5 text-sm text-stone-700 space-y-1">
                {enquiry.missing_administrative_info.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {enquiry.neutral_follow_up_questions?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1.5">
                Neutral Follow-Up Questions
              </p>
              <ul className="list-disc ml-5 text-sm text-stone-700 space-y-1">
                {enquiry.neutral_follow_up_questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        <Link to="/submit" className="btn-primary">
          Submit Another Enquiry
        </Link>
        <Link to="/" className="btn-secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
