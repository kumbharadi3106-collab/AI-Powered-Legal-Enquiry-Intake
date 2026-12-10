import { Resend } from "resend";

/**
 * Sends a confirmation email via Resend after successful enquiry submission.
 * Falls back cleanly to an on-screen confirmation if RESEND_API_KEY is not set.
 */
export async function sendConfirmationEmail({ toEmail, fullName, referenceId, matterCategory }) {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev").trim();

  if (!apiKey) {
    return {
      sent: false,
      status: "Resend not configured (On-screen confirmation displayed)",
    };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      subject: `Enquiry Receipt Confirmation (${referenceId})`,
      text: [
        `Dear ${fullName},`,
        "",
        `Thank you for contacting our legal services firm. We have received your enquiry and assigned Reference ID: ${referenceId}.`,
        `Administrative Category: ${matterCategory}`,
        "",
        "IMPORTANT NOTICE:",
        "Receiving this enquiry does NOT mean our firm has accepted your case, agreed to represent you, or established an attorney-client relationship.",
        "Qualified legal staff will review your administrative intake summary before scheduling any consultation.",
        "",
        "Sincerely,",
        "Legal Intake Administration",
      ].join("\n"),
    });

    if (error) {
      return {
        sent: false,
        status: `Email delivery skipped (${error.message}) — On-screen confirmation displayed`,
      };
    }

    return {
      sent: true,
      status: `Confirmation email sent via Resend to ${toEmail}`,
    };
  } catch (err) {
    return {
      sent: false,
      status: `Email error (${err.message}) — On-screen confirmation displayed`,
    };
  }
}
