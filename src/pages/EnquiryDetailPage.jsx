import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  deleteStaffEnquiry,
  fetchStaffEnquiryDetail,
  updateStaffEnquiry,
} from "../lib/api";

export default function EnquiryDetailPage({ session }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [enquiry, setEnquiry] = useState(null);
  const [staffStatus, setStaffStatus] = useState("Awaiting Review");
  const [staffNotes, setStaffNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session?.access_token) return;
    fetchStaffEnquiryDetail(id, session.access_token)
      .then((res) => {
        setEnquiry(res.enquiry);
        setStaffStatus(res.enquiry.staff_status);
        setStaffNotes(res.enquiry.staff_notes || "");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, session?.access_token]);

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const res = await updateStaffEnquiry(
        id,
        { staff_status: staffStatus, staff_notes: staffNotes },
        session.access_token
      );
      setEnquiry(res.enquiry);
      setNotice("Review status and administrative notes saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      await deleteStaffEnquiry(id, session.access_token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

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
        Loading enquiry...
      </div>
    );
  }

  if (error && !enquiry) {
    return (
      <div className="card-surface border-red-200 p-6 text-sm text-red-900 animate-fade-up">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="animate-fade-up">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900 transition-colors"
        >
          <span aria-hidden="true">&larr;</span>
          Back to Staff Dashboard
        </Link>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-3.5 text-sm animate-fade-in">
          {notice}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-sm animate-fade-in">
          {error}
        </div>
      )}

      {enquiry.urgency_status === "Urgent" && (
        <div className="bg-red-50 border border-red-200 text-red-950 rounded-xl p-4 text-sm animate-fade-up">
          <strong className="font-semibold">URGENT FLAG (Staff Review Required):</strong>{" "}
          {enquiry.urgency_reason}
        </div>
      )}

      {enquiry.conflict_flag && (
        <div className="bg-amber-50/90 border border-amber-200 text-amber-950 rounded-xl p-4 text-sm animate-fade-up">
          <strong className="font-semibold">
            POTENTIAL CONFLICT FLAG (Staff Verification Required):
          </strong>
          <ul className="list-disc ml-5 mt-1.5 space-y-0.5">
            {(enquiry.conflict_matches || []).map((m, i) => (
              <li key={i}>
                <strong>{m.party_name}</strong> — {m.relationship} (Ref: {m.matter_ref})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card-surface p-6 sm:p-8 space-y-6 animate-fade-up delay-75">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200/80 pb-4">
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Enquiry <span className="tabular-nums">{enquiry.reference_id}</span>
          </h1>
          <span className="text-xs text-stone-500">
            Retention expires: {new Date(enquiry.retention_expires_at).toLocaleDateString()}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-sm">
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1">
              Client Name
            </div>
            <div className="font-semibold text-stone-900">{enquiry.full_name}</div>
          </div>
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1">
              Email &amp; Phone
            </div>
            <div className="font-semibold text-stone-900">{enquiry.email}</div>
            <div className="text-xs text-stone-600 mt-0.5">
              {enquiry.phone || "No phone provided"}
            </div>
          </div>
          <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5">
            <div className="text-[11px] text-stone-500 uppercase tracking-wider mb-1">
              Category &amp; Jurisdiction
            </div>
            <div className="font-semibold text-stone-900">{enquiry.matter_category}</div>
            <div className="text-xs text-stone-600 mt-0.5">{enquiry.jurisdiction_stated}</div>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-stone-900 mb-1.5">AI Issue Summary</h2>
          <p className="text-sm text-stone-700 leading-relaxed">{enquiry.brief_issue_summary}</p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-stone-900 mb-1.5">
            Original Matter Description
          </h2>
          <p className="text-sm text-stone-800 bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-4 leading-relaxed">
            {enquiry.matter_description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm pt-2 border-t border-stone-200/70">
          <div>
            <h2 className="font-semibold text-stone-900 mb-2">Important Dates</h2>
            {enquiry.important_dates?.length > 0 ? (
              <ul className="list-disc ml-5 text-stone-700 space-y-1">
                {enquiry.important_dates.map((d, i) => (
                  <li key={i}>
                    <strong className="text-stone-900">{d.date_text}</strong> — {d.description}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-stone-500">Not provided.</p>
            )}
          </div>

          <div>
            <h2 className="font-semibold text-stone-900 mb-2">
              Missing Info &amp; Follow-Up Questions
            </h2>
            {enquiry.neutral_follow_up_questions?.length > 0 ? (
              <ul className="list-disc ml-5 text-stone-700 space-y-1">
                {enquiry.neutral_follow_up_questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            ) : (
              <p className="text-stone-500">No missing administrative details.</p>
            )}
          </div>
        </div>
      </div>

      <div className="card-surface p-6 sm:p-8 space-y-4 animate-fade-up delay-150">
        <h2 className="font-serif text-xl font-semibold text-stone-900">
          Staff Review &amp; Notes
        </h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1.5">
              Enquiry Status
            </label>
            <select
              value={staffStatus}
              onChange={(e) => setStaffStatus(e.target.value)}
              className="input-field"
            >
              <option value="Awaiting Review">Awaiting Review</option>
              <option value="Reviewed">Reviewed</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1.5">
              Administrative Notes
            </label>
            <textarea
              rows={3}
              value={staffNotes}
              onChange={(e) => setStaffNotes(e.target.value)}
              placeholder="Record conflict check outcome or consultation scheduling notes..."
              className="input-field resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save Staff Review"}
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-2 animate-fade-in">
                <span className="text-xs text-red-800 font-medium">Permanently delete?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="bg-red-700 text-white px-3 py-2 rounded-lg text-xs font-medium hover:bg-red-800 transition-colors"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="bg-red-50 text-red-800 border border-red-200 px-3.5 py-2 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
              >
                Delete Record
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
