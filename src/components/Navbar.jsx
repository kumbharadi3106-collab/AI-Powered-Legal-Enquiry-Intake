import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

export default function Navbar({ session, onSignOut }) {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path) =>
    path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);

  const linkClass = (path) =>
    `text-sm px-3 py-1.5 rounded-lg transition-all duration-150 ${
      isActive(path)
        ? "bg-stone-900 text-stone-50 font-medium shadow-xs"
        : "text-stone-600 hover:text-stone-900 hover:bg-stone-200/60"
    }`;

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 group"
        >
          <span className="w-8 h-8 rounded-lg bg-stone-900 text-amber-200 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
            >
              <path d="M12 3v18" />
              <path d="M5 7h14" />
              <path d="M3 14l2-7 2 7a2 2 0 0 1-4 0Z" />
              <path d="M17 14l2-7 2 7a2 2 0 0 1-4 0Z" />
              <path d="M8 21h8" />
            </svg>
          </span>
          <div className="leading-tight">
            <span className="font-semibold text-sm sm:text-base tracking-tight text-stone-900 block">
              Legal Enquiry Intake
            </span>
            <span className="text-[11px] text-stone-500 font-normal block">
              Case Study #191
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-1.5">
          <Link to="/" className={linkClass("/")}>Home</Link>
          <Link to="/submit" className={linkClass("/submit")}>Submit Enquiry</Link>
          <Link to="/samples" className={linkClass("/samples")}>Sample Cases</Link>
          <Link to="/checklist" className={linkClass("/checklist")}>Checklist &amp; Prompt</Link>

          <span className="h-4 w-px bg-stone-300 mx-1" aria-hidden="true" />

          {session ? (
            <>
              <Link to="/dashboard" className={linkClass("/dashboard")}>Staff Dashboard</Link>
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs bg-stone-100 text-stone-800 border border-stone-300 px-3 py-1.5 rounded-lg font-medium transition-colors hover:bg-stone-200/70"
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className={linkClass("/login")}>Staff Login</Link>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-lg text-stone-700 hover:bg-stone-200/60 transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="w-5 h-5"
          >
            {mobileOpen ? (
              <path d="M6 6l12 12M6 18L18 6" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-stone-200/80 bg-[#FAF8F5] px-4 py-3 flex flex-col gap-1.5 animate-fade-in">
          <Link to="/" onClick={() => setMobileOpen(false)} className={linkClass("/")}>
            Home
          </Link>
          <Link to="/submit" onClick={() => setMobileOpen(false)} className={linkClass("/submit")}>
            Submit Enquiry
          </Link>
          <Link to="/samples" onClick={() => setMobileOpen(false)} className={linkClass("/samples")}>
            Sample Cases
          </Link>
          <Link to="/checklist" onClick={() => setMobileOpen(false)} className={linkClass("/checklist")}>
            Checklist &amp; Prompt
          </Link>
          <div className="border-t border-stone-200 my-1" />
          {session ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={linkClass("/dashboard")}
              >
                Staff Dashboard
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="text-xs bg-stone-100 text-stone-800 border border-stone-300 px-3 py-1.5 rounded-lg font-medium"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link to="/login" onClick={() => setMobileOpen(false)} className={linkClass("/login")}>
              Staff Login
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
