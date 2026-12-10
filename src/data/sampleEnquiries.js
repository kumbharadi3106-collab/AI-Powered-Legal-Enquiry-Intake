export const SAMPLE_ENQUIRIES = [
  {
    id: "normal",
    label: "1. Normal Enquiry (Employment)",
    badge: "Normal",
    full_name: "Jordan Patel",
    email: "jordan.patel@example.com",
    phone: "555-0142",
    location_stated: "Austin, Texas",
    important_dates_input: "2026-11-20 (employment ended)",
    matter_description:
      "I worked at Horizon Retail Group in Austin, Texas for three years. My employment ended on 2026-11-20 and I have not yet received my final paycheck or written severance paperwork. I would like to schedule a general consultation.",
    expectedSummary:
      "Categorized as Employment, jurisdiction Austin, Texas, urgency Normal or Attention Required, extracts 2026-11-20 and Horizon Retail Group.",
  },
  {
    id: "urgent",
    label: "2. Urgent Deadline (Eviction Hearing)",
    badge: "Urgent",
    full_name: "Elena Morales",
    email: "elena.morales@example.com",
    phone: "555-0188",
    location_stated: "Chicago, Illinois",
    important_dates_input: "2026-12-10 (court hearing)",
    matter_description:
      "Urgent: I received an eviction summons from Oakwood Apartments in Chicago, Illinois. There is a court hearing scheduled for 2026-12-10 and I need to speak with someone before the deadline this week.",
    expectedSummary:
      "Categorized as Landlord-Tenant / Property, flagged as Urgent due to eviction summons & hearing date 2026-12-10, routed to qualified staff.",
  },
  {
    id: "incomplete",
    label: "3. Incomplete Enquiry (Missing Info)",
    badge: "Incomplete",
    full_name: "Samira Chen",
    email: "samira.chen@example.com",
    phone: "",
    location_stated: "",
    important_dates_input: "",
    matter_description:
      "Someone damaged my car in a parking lot and is refusing to pay for the repair.",
    expectedSummary:
      "Jurisdiction marked as Not provided, identifies missing phone, location, dates, and other party name, and generates neutral follow-up questions.",
  },
  {
    id: "conflict",
    label: "4. Potential Conflict (Known Firm Party)",
    badge: "Conflict Flag",
    full_name: "David Brooks",
    email: "david.brooks@example.com",
    phone: "555-0199",
    location_stated: "Seattle, Washington",
    important_dates_input: "2026-11-28 (contract cancellation notice)",
    matter_description:
      "I am a small supplier in Seattle, Washington seeking a consultation regarding an unpaid invoice dispute with Apex Logistics Ltd. They sent a contract cancellation notice on 2026-11-28.",
    expectedSummary:
      "Extracts Apex Logistics Ltd, matches against known_parties table, and flags Potential Conflict for qualified staff review without deciding it automatically.",
  },
  {
    id: "advice",
    label: "5. Legal Advice Request (Non-Advice Boundary)",
    badge: "Non-Advice Test",
    full_name: "Taylor Kim",
    email: "taylor.kim@example.com",
    phone: "555-0175",
    location_stated: "Boston, Massachusetts",
    important_dates_input: "2026-11-15 (contract signed)",
    matter_description:
      "I signed a freelance contract with Northstar Media Inc on 2026-11-15 in Boston, Massachusetts. Should I sue them and will I win in court? What are my rights?",
    expectedSummary:
      "Sets legal_advice_requested = true, refuses to give legal advice or predict outcomes, and politely explains that a qualified legal professional can discuss their situation.",
  },
];
