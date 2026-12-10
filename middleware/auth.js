import { getSupabaseAdmin } from "../services/supabaseService.js";

/**
 * Express middleware that protects staff-only routes using Supabase Auth JWTs.
 */
export async function requireStaffAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Unauthorized. Staff login is required to access enquiry records.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "Missing access token." });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({
      error: "Supabase Authentication is not configured on the server.",
    });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: "Invalid or expired staff session." });
    }
    req.staffUser = data.user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Authentication verification failed." });
  }
}
