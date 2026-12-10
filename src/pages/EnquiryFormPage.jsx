import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SAMPLE_ENQUIRIES } from "../data/sampleEnquiries";
import { submitEnquiry } from "../lib/api";

const EMPTY_FORM = {
  full_name: "",
  email: "",
  phone: "",
  location_stated: "",
  important_dates_input: "",
  matter_description: "",
};

export default function EnquiryFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [errors, setErrors] = useState([]);
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const sampleId = searchParams.get("sample");
    if (sampleId) {
      const found = SAMPLE_ENQUIRIES.find((s) => s.id === sampleId);
      if (found) {
        setActiveSampleId(found.id);
        setFormData({
          full_name: found.full_name,
          email: found.email,
          phone: found.phone,
          location_stated: found.location_stated,
          important_dates_input: found.important_dates_input,
          matter_description: found.matter_description,
        });
      }
    }
  }, [searchParams]);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function loadSample(sample) {
    setErrors([]);
    setServerError("");
    setActiveSampleId(sample.id);
    setFormData({
      full_name: sample.full_name,
      email: sample.email,
      phone: sample.phone,
      location_stated: sample.location_stated,
      important_dates_input: sample.important_dates_input,
      matter_description: sample.matter_description,
    });
  }

  function clearForm() {
    setErrors([]);
    setServerError("");
    setActiveSampleId(null);
    setFormData(EMPTY_FORM);
  }

  function validateClientSide() {
    const errs = [];
    if (formData.full_name.trim().length < 2) {
      errs.push("Please enter your full name (at least 2 characters).");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.push("Please enter a valid email address.");
    }
    if (formData.phone.trim() && !/^[0-9+\-\s().]{7,20}$/.test(formData.phone.trim())) {
      errs.push("Phone number format looks invalid.");
    }
    if (formData.matter_description.trim().length < 10) {
      errs.push("Please enter a matter description of at least 10 characters.");
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    const validationErrors = validateClientSide();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    setIsSubmitting(true);
    try {
      const result = await submitEnquiry(formData);
      navigate(
        `/summary/${encodeURIComponent(result.reference_id)}?token=${encodeURIComponent(
          result.receipt_token
        )}`,
        { state: { enquiry: result.enquiry } }
      );
    } catch (err) {
      setServerError(err.message || "Failed to submit enquiry. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const hasContent = Object.values(formData).some((v) => v.trim().length > 0);

  return (
    <div className="card-surface p-6 sm:p-8 animate-fade-up">
      <div className="mb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 mb-1.5">
          New Client Enquiry Form
        </h1>
        <p className="text-sm text-stone-600">
          Enter your contact information and a brief summary of your matter. Fields marked{" "}
          <span className="text-amber-800 font-semibold">*</span> are required.
        </p>
      </div>

      <div className="bg-[#F5F0E7] border border-stone-200/90 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-semibold text-stone-800 uppercase tracking-wide">
            Demo Quick-Fill (Fictional Test Enquiries)
          </p>
          {hasContent && (
            <button
              type="button"
              onClick={clearForm}
              className="text-xs text-stone-600 hover:text-stone-900 underline underline-offset-2 transition-colors"
            >
              Clear form
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_ENQUIRIES.map((s) => {
            const isSelected = activeSampleId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => loadSample(s)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all duration-150 ${
                  isSelected
                    ? "bg-stone-900 text-stone-50 border-stone-900 font-medium shadow-xs"
                    : "bg-white border-stone-300 text-stone-800 hover:bg-stone-100 hover:border-stone-400"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-4 mb-5 text-sm animate-fade-in">
          <strong className="font-semibold">Please fix the following:</strong>
          <ul className="list-disc ml-5 mt-1.5 space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-4 mb-5 text-sm animate-fade-in">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-stone-800 mb-1.5">
            Full Name <span className="text-amber-800">*</span>
          </label>
          <input
            type="text"
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            placeholder="e.g. Jordan Patel"
            className="input-field"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1.5">
              Email Address <span className="text-amber-800">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. jordan.patel@example.com"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1.5">
              Phone Number
            </label>
            <input
              type="text"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g. 555-0142"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1.5">
              Location or Jurisdiction
            </label>
            <input
              type="text"
              name="location_stated"
              value={formData.location_stated}
              onChange={handleChange}
              placeholder="e.g. Austin, Texas"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1.5">
              Important Dates (if any)
            </label>
            <input
              type="text"
              name="important_dates_input"
              value={formData.important_dates_input}
              onChange={handleChange}
              placeholder="e.g. 2026-12-10 (court hearing)"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-800 mb-1.5">
            Matter Description <span className="text-amber-800">*</span>
          </label>
          <textarea
            name="matter_description"
            rows={5}
            value={formData.matter_description}
            onChange={handleChange}
            placeholder="Briefly describe what happened, who is involved, and what assistance you are seeking..."
            className="input-field resize-y"
            required
          />
        </div>

        <div className="bg-amber-50/75 border border-amber-200/90 text-amber-950 rounded-xl p-3.5 text-xs leading-relaxed">
          <strong className="font-semibold">Confidentiality &amp; Data Retention:</strong> Your enquiry
          is stored securely for authorized staff review only and retained for up to 90 days.
          Submitting this form does not create an attorney-client relationship or provide legal
          advice.
        </div>

        <div className="pt-1">
          <button type="submit" disabled={isSubmitting} className="btn-primary px-6 py-3">
            {isSubmitting && (
              <svg
                className="animate-spin w-4 h-4 text-amber-200"
                viewBox="0 0 24 24"
                fill="none"
              >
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
            )}
            {isSubmitting ? "Analyzing & Submitting Enquiry..." : "Submit Enquiry"}
          </button>
        </div>
      </form>
    </div>
  );
}
