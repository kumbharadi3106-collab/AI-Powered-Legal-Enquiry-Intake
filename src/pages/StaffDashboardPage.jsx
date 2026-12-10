import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { fetchStaffEnquiries, purgeExpiredStaffEnquiries } from "../lib/api";

export default function StaffDashboardPage({ session }) {
  const [enquiries, setEnquiries] = useState([]);
  const [stats, setStats] = useState(null);
  const [retentionDays, setRetentionDays] = useState(90);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadDashboard() {
    if (!session?.access_token) return;
    setLoading(true);
    setError("");
    try {
      const data = await fetchStaffEnquiries(session.access_token);
      setEnquiries(data.enquiries || []);
      setStats(data.stats || null);
      if (data.retentionDays) setRetentionDays(data.retentionDays);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [session?.access_token]);

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  async function handlePurge() {
    setNotice("");
    try {
      const res = await purgeExpiredStaffEnquiries(session.access_token);
      setNotice(`Retention cleanup complete. Removed ${res.deletedCount} expired record(s).`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered = enquiries.filter((e) => {
    if (filter === "urgent") return e.urgency_status === "Urgent";
    if (filter === "conflict") return e.conflict_flag;
    if (filter === "awaiting") return e.staff_status === "Awaiting Review";
    return true;
  });

  const filterTabs = [
    ["all", "All", enquiries.length],
    ["urgent", "Urgent", enquiries.filter((e) => e.urgency_status === "Urgent").length],
    ["conflict", "Potential Conflicts", enquiries.filter((e) => e.conflict_flag).length],
    ["awaiting", "Awaiting Review", enquiries.filter((e) => e.staff_status === "Awaiting Review").length],
  ];

  return (
    <div className="space-y-5">
      <div className="card-surface p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3 animate-fade-up">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Staff Intake Dashboard
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Signed in as <span className="font-medium text-stone-700">{session.user?.email}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handlePurge}
          className="btn-secondary px-3.5 py-2 text-xs"
        >
          Purge Expired Records ({retentionDays}-Day Policy)
        </button>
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

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 animate-fade-up delay-75">
          <div className="card-surface p-4 text-center">
            <div className="text-2xl font-semibold text-stone-900 tabular-nums">{stats.total}</div>
            <div className="text-xs text-stone-500 mt-0.5">Total Enquiries</div>
          </div>
          <div className="card-surface p-4 text-center">
            <div className="text-2xl font-semibold text-stone-700 tabular-nums">{stats.normal}</div>
            <div className="text-xs text-stone-500 mt-0.5">Normal</div>
          </div>
          <div className="card-surface p-4 text-center border-red-200/80">
            <div className="text-2xl font-semibold text-red-700 tabular-nums">{stats.urgent}</div>
            <div className="text-xs text-stone-500 mt-0.5">Urgent</div>
          </div>
          <div className="card-surface p-4 text-center border-amber-200/80">
            <div className="text-2xl font-semibold text-amber-700 tabular-nums">
              {stats.awaitingReview}
            </div>
            <div className="text-xs text-stone-500 mt-0.5">Awaiting Review</div>
          </div>
          <div className="card-surface p-4 text-center border-amber-200/80 col-span-2 sm:col-span-1">
            <div className="text-2xl font-semibold text-amber-800 tabular-nums">
              {stats.potentialConflicts}
            </div>
            <div className="text-xs text-stone-500 mt-0.5">Conflict Flags</div>
          </div>
        </div>
      )}

      <div className="card-surface p-5 sm:p-6 animate-fade-up delay-150">
        <div className="flex flex-wrap gap-2 mb-5">
          {filterTabs.map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150 inline-flex items-center gap-1.5 ${
                filter === key
                  ? "bg-stone-900 text-stone-50 border-stone-900 shadow-xs"
                  : "bg-white text-stone-700 border-stone-300 hover:bg-stone-50 hover:border-stone-400"
              }`}
            >
              <span>{label}</span>
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] tabular-nums ${
                  filter === key ? "bg-stone-700 text-stone-200" : "bg-stone-100 text-stone-600"
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-6 text-sm text-stone-500 flex items-center gap-2.5">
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
            Loading enquiries...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center text-sm text-stone-500 bg-[#FAF8F5] rounded-xl border border-stone-200/70">
            No enquiries match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-[11px] text-stone-500 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-2.5 px-3 rounded-tl-lg">Reference</th>
                  <th className="py-2.5 px-3">Client</th>
                  <th className="py-2.5 px-3">Category &amp; Jurisdiction</th>
                  <th className="py-2.5 px-3">Urgency</th>
                  <th className="py-2.5 px-3">Flags</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 rounded-tr-lg text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-stone-100 transition-colors hover:bg-[#FAF8F5]"
                  >
                    <td className="py-3 px-3 font-medium text-stone-900 tabular-nums">
                      {item.reference_id}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-stone-900">{item.full_name}</div>
                      <div className="text-xs text-stone-500">{item.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-stone-800">{item.matter_category}</div>
                      <div className="text-xs text-stone-500">{item.jurisdiction_stated}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-md border ${
                          item.urgency_status === "Urgent"
                            ? "bg-red-100 text-red-800 border-red-200"
                            : item.urgency_status === "Attention Required"
                            ? "bg-amber-100 text-amber-900 border-amber-200"
                            : "bg-stone-100 text-stone-700 border-stone-200"
                        }`}
                      >
                        {item.urgency_status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {item.conflict_flag ? (
                        <span className="inline-block px-2 py-0.5 text-xs font-semibold rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                          Conflict Check
                        </span>
                      ) : (
                        <span className="text-xs text-stone-400">None</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-stone-700">{item.staff_status}</td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        to={`/dashboard/enquiry/${item.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-900 bg-stone-100 hover:bg-stone-200 px-2.5 py-1 rounded-md transition-colors"
                      >
                        Review &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
