const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function submitEnquiry(payload) {
  return request("/api/enquiries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchReceiptSummary(referenceId, token) {
  return request(`/api/enquiries/receipt/${encodeURIComponent(referenceId)}?token=${encodeURIComponent(token)}`);
}

export function fetchDeliverables() {
  return request("/api/deliverables");
}

export function fetchHealth() {
  return request("/api/health");
}

export function fetchStaffEnquiries(accessToken) {
  return request("/api/staff/enquiries", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function fetchStaffEnquiryDetail(id, accessToken) {
  return request(`/api/staff/enquiries/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function updateStaffEnquiry(id, payload, accessToken) {
  return request(`/api/staff/enquiries/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(payload),
  });
}

export function deleteStaffEnquiry(id, accessToken) {
  return request(`/api/staff/enquiries/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function purgeExpiredStaffEnquiries(accessToken) {
  return request("/api/staff/purge", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}
