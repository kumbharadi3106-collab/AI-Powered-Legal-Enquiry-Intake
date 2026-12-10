import { Link } from "react-router-dom";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Secure Enquiry Form",
    description:
      "Prospective clients provide contact details, location or jurisdiction, matter description, and any important dates.",
  },
  {
    step: "02",
    title: "Gemini AI Extraction",
    description:
      "The backend sends the enquiry to Google Gemini with strict non-advice instructions to extract structured JSON facts.",
  },
  {
    step: "03",
    title: "Urgency & Conflict Routing",
    description:
      "Time-sensitive deadlines and potential party matches are flagged for qualified legal staff to review.",
  },
  {
    step: "04",
    title: "Receipt & Neutral Follow-Up",
    description:
      "Users receive a confirmation email (via Resend) and neutral administrative questions if any details are missing.",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="card-surface p-6 sm:p-8 animate-fade-up">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4EFE6] border border-stone-200 text-xs font-medium text-stone-700 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-700" />
          Pre-Consultation Portal
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 mb-3">
          AI-Powered Legal Enquiry Intake
        </h1>

        <p className="text-stone-600 text-sm sm:text-base leading-relaxed max-w-2xl mb-6">
          Welcome to our pre-consultation enquiry portal. Our legal services firm uses this system
          to collect, organize, and route new client enquiries to qualified staff before an initial
          consultation.
        </p>

        <div className="bg-amber-50/80 border border-amber-200/90 text-amber-950 rounded-xl p-4 text-sm mb-6 flex items-start gap-3">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="w-5 h-5 text-amber-800 shrink-0 mt-0.5"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4" strokeLinecap="round" />
            <circle cx="12" cy="16" r="0.6" fill="currentColor" />
          </svg>
          <div>
            <strong className="font-semibold">No Legal Advice &amp; No Representation:</strong>{" "}
            Submitting an enquiry through this website does <strong>not</strong> establish an
            attorney-client relationship and does not mean our firm has accepted your case. The AI
            assistant only organizes administrative facts.
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/submit" className="btn-primary">
            Submit an Enquiry
            <span aria-hidden="true">&rarr;</span>
          </Link>
          <Link to="/samples" className="btn-secondary">
            View Synthetic Test Cases
          </Link>
          <Link to="/login" className="btn-secondary">
            Staff Dashboard Login
          </Link>
        </div>
      </section>

      <section className="card-surface p-6 sm:p-8 animate-fade-up delay-75">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-stone-900">
            How the System Works
          </h2>
          <span className="text-xs text-stone-400 uppercase tracking-wider font-medium">
            4-Step Intake
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="group bg-[#FAF8F5] border border-stone-200/80 rounded-xl p-5 transition-all duration-200 hover:bg-white hover:border-stone-300 hover:shadow-sm hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-stone-900 text-amber-200 text-xs font-semibold tabular-nums transition-transform duration-200 group-hover:scale-105">
                  {item.step}
                </span>
                <h3 className="font-semibold text-stone-900">{item.title}</h3>
              </div>
              <p className="text-stone-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
