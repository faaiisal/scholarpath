import type { Logger } from "../utils/logger.js";

// Thin transactional email adapter using Resend's HTTP API through native
// fetch. No SDK and no additional dependency. Secrets, tokens, URLs and
// recipient addresses are never logged.

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface EmailMessage {
  to: EmailRecipient;
  subject: string;
  html: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

function page(title: string, message: string, action: string, url: string): string {
  const safeTitle = title.replace(/[<>&]/g, "");
  const safeMessage = message.replace(/[<>&]/g, "");
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f4f0;font-family:Arial,sans-serif;color:#1b1c1c"><table role="presentation" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px"><tr><td><h1 style="font-size:20px;margin:0 0 16px">${safeTitle}</h1><p style="font-size:15px;line-height:1.5;margin:0 0 24px">${safeMessage}</p><a href="${url}" style="display:inline-block;background:#f5d90a;color:#1b1c1c;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">${action}</a><p style="font-size:12px;color:#6b6a63;margin:24px 0 0">If you did not request this email, you can ignore it.</p></td></tr></table></body></html>`;
}

export function createResendEmailSender({
  apiKey,
  from,
  logger,
  endpoint = RESEND_ENDPOINT,
  fetchImpl = fetch,
}: {
  apiKey: string;
  from: string;
  logger: Logger;
  endpoint?: string;
  fetchImpl?: typeof fetch;
}): EmailSender {
  return {
    async send(message) {
      let response: Response;
      try {
        response = await fetchImpl(endpoint, {
          method: "POST",
          headers: {
            authorization: `Bearer ${apiKey}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [message.to.email],
            subject: message.subject,
            html: message.html,
          }),
        });
      } catch (err) {
        logger.error("email_provider_unreachable", {
          error: err instanceof Error ? err.name : "unknown",
        });
        throw new Error("Email delivery is temporarily unavailable.");
      }

      if (!response.ok) {
        // Never log the provider body: it can echo addresses or link content.
        logger.error("email_provider_rejected", { status: response.status });
        throw new Error("Email delivery failed. Please try again later.");
      }
    },
  };
}

export function verificationEmail(sender: EmailSender, input: { email: string; name?: string; url: string }): Promise<void> {
  return sender.send({
    to: { email: input.email, name: input.name },
    subject: "Verify your ScholarPath email",
    html: page(
      "Verify your email",
      "Confirm your email address to activate your ScholarPath account.",
      "Verify email",
      input.url
    ),
  });
}

export function passwordResetEmail(
  sender: EmailSender,
  input: { email: string; name?: string; url: string }
): Promise<void> {
  return sender.send({
    to: { email: input.email, name: input.name },
    subject: "Reset your ScholarPath password",
    html: page(
      "Reset your password",
      "Use this link to choose a new password for your ScholarPath account.",
      "Reset password",
      input.url
    ),
  });
}
