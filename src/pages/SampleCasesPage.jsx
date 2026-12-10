import { Link } from "react-router-dom";
import { SAMPLE_ENQUIRIES } from "../data/sampleEnquiries";

export default function SampleCasesPage() {
  return (
    <div className="space-y-5">
      <div className="card-surface p-6 sm:p-8 animate-fade-up">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4EFE6] border border-stone-200 text-xs font-medium text-stone-700 mb-3">
          Deliverable 3
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 mb-1.5">
          Synthetic Test Enquiries
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed max-w-2xl">
          Fictional test cases covering Normal, Urgent Deadline, Incomplete, Potential Conflict, and
          Legal Advice Request scenarios. Click &ldquo;Load in Form&rdquo; to test the live
          workflow.
        </p>
      </div>

      <div className="space-y-4">
        {SAMPLE_ENQUIRIES.map((s, idx) => (
          <div
            key={s.id}
            style={{ animationDelay: `${Math.min(idx * 60, 240)}ms` }}
            className="card-surface p-5 sm:p-6 transition-all duration-200 hover:border-stone-300 hover:shadow-md animate-fade-up"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h2 className="font-serif text-lg font-semibold text-stone-900">{s.label}</h2>
              <Link to={`/submit?sample=${s.id}`} className="btn-primary px-3.5 py-1.5 text-xs">
                Load in Form
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600 mb-3">
              <span>
                <strong className="text-stone-800">Client:</strong> {s.full_name}
              </span>
              <span>
                <strong className="text-stone-800">Location:</strong>{" "}
                {s.location_stated || "Not provided"}
              </span>
              <span>
                <strong className="text-stone-800">Dates:</strong>{" "}
                {s.important_dates_input || "Not provided"}
              </span>
            </div>

            <p className="text-sm text-stone-800 bg-[#FAF8F5] border border-stone-200/90 rounded-lg p-3.5 mb-3 leading-relaxed">
              {s.matter_description}
            </p>

            <p className="text-xs text-stone-600 leading-relaxed">
              <strong className="text-amber-900 font-semibold">Expected AI Extraction:</strong>{" "}
              {s.expectedSummary}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
