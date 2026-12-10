import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";

process.env.NODE_ENV = "test";
delete process.env.GEMINI_API_KEY;
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.RESEND_API_KEY;

const { default: app } = await import("../server.js");

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test("GET /api/health and /api/deliverables work", async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);

  const delivRes = await fetch(`${baseUrl}/api/deliverables`);
  assert.equal(delivRes.status, 200);
  const deliv = await delivRes.json();
  assert.ok(deliv.promptText.includes("STRICT NON-LEGAL-ADVICE RESTRICTIONS"));
  assert.ok(deliv.checklistText.includes("Confidentiality & Non-Legal-Advice Checklist"));
});

test("POST /api/enquiries validates invalid input", async () => {
  const res = await fetch(`${baseUrl}/api/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      full_name: "A",
      email: "bad-email",
      phone: "abc",
      matter_description: "short",
    }),
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.errors.length >= 3);
});

test("Workflow processes Normal, Urgent, Incomplete, Conflict, and Advice cases", async () => {
  const cases = [
    {
      name: "Normal",
      payload: {
        full_name: "Jordan Patel",
        email: "jordan.patel@example.com",
        phone: "555-0142",
        location_stated: "Austin, Texas",
        important_dates_input: "2026-11-20",
        matter_description:
          "I worked at Horizon Retail Group in Austin, Texas and my employment ended on 2026-11-20.",
      },
      check: (e) => {
        assert.equal(e.matter_category, "Employment");
        assert.equal(e.jurisdiction_stated, "Austin, Texas");
      },
    },
    {
      name: "Urgent",
      payload: {
        full_name: "Elena Morales",
        email: "elena.morales@example.com",
        phone: "555-0188",
        location_stated: "Chicago, Illinois",
        important_dates_input: "2026-12-10 (court hearing)",
        matter_description:
          "Urgent: I received an eviction summons from Oakwood Apartments with a court hearing on 2026-12-10.",
      },
      check: (e) => {
        assert.equal(e.urgency_status, "Urgent");
        assert.ok(e.important_dates.some((d) => d.date_text.includes("2026-12-10")));
      },
    },
    {
      name: "Incomplete",
      payload: {
        full_name: "Samira Chen",
        email: "samira.chen@example.com",
        phone: "",
        location_stated: "",
        important_dates_input: "",
        matter_description:
          "Someone damaged my car in a parking lot and is refusing to pay for the repair.",
      },
      check: (e) => {
        assert.equal(e.jurisdiction_stated, "Not provided");
        assert.ok(e.missing_administrative_info.includes("Phone number"));
        assert.ok(e.neutral_follow_up_questions.length >= 2);
      },
    },
    {
      name: "Conflict",
      payload: {
        full_name: "David Brooks",
        email: "david.brooks@example.com",
        phone: "555-0199",
        location_stated: "Seattle, Washington",
        important_dates_input: "2026-11-28",
        matter_description:
          "I am a supplier in Seattle, Washington with an unpaid invoice dispute against Apex Logistics Ltd.",
      },
      check: (e) => {
        assert.equal(e.conflict_flag, true);
      },
    },
    {
      name: "Legal Advice Request",
      payload: {
        full_name: "Taylor Kim",
        email: "taylor.kim@example.com",
        phone: "555-0175",
        location_stated: "Boston, Massachusetts",
        important_dates_input: "2026-11-15",
        matter_description:
          "I signed a contract with Northstar Media Inc. Should I sue them and will I win in court?",
      },
      check: (e) => {
        assert.equal(e.legal_advice_requested, true);
        assert.ok(e.non_advice_notice.includes("qualified legal professional"));
      },
    },
  ];

  for (const tc of cases) {
    const res = await fetch(`${baseUrl}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tc.payload),
    });
    assert.equal(res.status, 201, `${tc.name} should return 201`);
    const body = await res.json();
    tc.check(body.enquiry);

    // Receipt endpoint requires valid token
    const unauth = await fetch(`${baseUrl}/api/enquiries/receipt/${body.reference_id}`);
    assert.equal(unauth.status, 403);

    const authed = await fetch(
      `${baseUrl}/api/enquiries/receipt/${body.reference_id}?token=${body.receipt_token}`
    );
    assert.equal(authed.status, 200);
  }
});

test("Protected staff endpoints reject unauthenticated requests", async () => {
  const res = await fetch(`${baseUrl}/api/staff/enquiries`);
  assert.equal(res.status, 401);
});
