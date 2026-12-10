import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import { supabase } from "./lib/supabase";
import ChecklistPage from "./pages/ChecklistPage";
import EnquiryDetailPage from "./pages/EnquiryDetailPage";
import EnquiryFormPage from "./pages/EnquiryFormPage";
import HomePage from "./pages/HomePage";
import SampleCasesPage from "./pages/SampleCasesPage";
import StaffDashboardPage from "./pages/StaffDashboardPage";
import StaffLoginPage from "./pages/StaffLoginPage";
import SummaryPage from "./pages/SummaryPage";

export default function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar session={session} onSignOut={handleSignOut} />
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/submit" element={<EnquiryFormPage />} />
            <Route path="/summary/:referenceId" element={<SummaryPage />} />
            <Route path="/samples" element={<SampleCasesPage />} />
            <Route path="/checklist" element={<ChecklistPage />} />
            <Route path="/login" element={<StaffLoginPage />} />
            <Route path="/dashboard" element={<StaffDashboardPage session={session} />} />
            <Route path="/dashboard/enquiry/:id" element={<EnquiryDetailPage session={session} />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
