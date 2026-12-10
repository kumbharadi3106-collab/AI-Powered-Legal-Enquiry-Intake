import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { isSupabaseFrontendConfigured, supabase } from "../lib/supabase";

export default function StaffLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    if (!supabase) {
      setError("Supabase Authentication is not configured in frontend/.env.");
      return;
    }

    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(authError.message);
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError("Login failed. Please check your credentials and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto card-surface p-6 sm:p-8 mt-6 animate-fade-up">
      <div className="w-10 h-10 rounded-xl bg-stone-900 text-amber-200 flex items-center justify-center mb-4">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-5 h-5"
        >
          <rect x="4" y="11" width="16" height="9" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      </div>

      <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-1">
        Staff Dashboard Login
      </h1>
      <p className="text-sm text-stone-600 mb-5 leading-relaxed">
        Protected by Supabase Authentication. Only authorized legal staff may view client enquiries.
      </p>

      {!isSupabaseFrontendConfigured && (
        <div className="bg-amber-50/85 border border-amber-200 text-amber-950 rounded-xl p-3.5 text-xs mb-4 leading-relaxed">
          <strong>Setup Required:</strong> Add{" "}
          <code className="bg-amber-100/80 px-1 py-0.5 rounded">VITE_SUPABASE_URL</code> and{" "}
          <code className="bg-amber-100/80 px-1 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> to{" "}
          <code className="bg-amber-100/80 px-1 py-0.5 rounded">frontend/.env</code>, and create a
          staff user in your Supabase Auth dashboard.
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-sm mb-4 animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-800 mb-1.5">Staff Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@example.com"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-800 mb-1.5">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="input-field"
            required
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 mt-1">
          {loading && (
            <svg className="animate-spin w-4 h-4 text-amber-200" viewBox="0 0 24 24" fill="none">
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
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}
