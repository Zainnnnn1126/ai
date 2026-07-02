import { Resend } from "resend";

interface SendEmailParams {
  to: string;
  subject: string;
  body: string;
}

/**
 * Sends an email via Resend.
 * Falls back to console.error logging if the API key is missing or the call fails.
 */
export async function sendEmail({
  to,
  subject,
  body,
}: SendEmailParams): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error(
      "[sendEmail] RESEND_API_KEY is not set. Cannot send email."
    );
    return;
  }

  try {
    const resend = new Resend(apiKey);

    const { error } = await resend.emails.send({
      from: "OmniShelf <hello@omnishelf.ai>",
      to,
      subject,
      html: body,
    });

    if (error) {
      console.error("[sendEmail] Resend returned an error:", error);
    }
  } catch (err) {
    console.error("[sendEmail] Unexpected error:", err);
  }
}