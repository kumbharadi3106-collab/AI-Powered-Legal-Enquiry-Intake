export default function Footer() {
  return (
    <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 mt-10 border-t border-stone-200/90 text-xs text-stone-500 leading-relaxed">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
        <span className="font-medium text-stone-700">Legal Enquiry Intake Portal</span>
        <span className="text-stone-400">90-Day Data Retention Policy</span>
      </div>
      <p>
        <strong className="text-stone-700 font-medium">Important Notice:</strong> This web
        application is for administrative pre-consultation enquiry intake only. It does not provide
        legal advice, evaluate case merits, or establish an attorney-client relationship. Submitted
        records are subject to our 90-day data retention policy.
      </p>
    </footer>
  );
}
