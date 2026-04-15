import type { ReactElement } from "react";
import { Resend } from "resend";

const FROM_ADDRESS = "BandMatch <onboarding@resend.dev>";

let resend: Resend | null = null;

function getResend(): Resend | null {
  if (!resend && process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

export async function sendNotificationEmail(
  to: string,
  subject: string,
  html: string,
): Promise<void> {
  const client = getResend();
  if (!client) {
    console.error("[email] RESEND_API_KEY nije postavljen — email se ne šalje", { to, subject });
    return;
  }

  const result = await client.emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
  });
  if (result.error) {
    console.error("[email] Resend greška (notification):", result.error, { to, subject });
  } else {
    console.log("[email] poslat (notification):", { to, subject, id: result.data?.id });
  }
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<void> {
  const client = getResend();
  if (!client) {
    console.error("[email] RESEND_API_KEY nije postavljen — email se ne šalje", {
      to: params.to,
      subject: params.subject,
    });
    return;
  }

  const result = await client.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: params.subject,
    react: params.react,
  });
  if (result.error) {
    console.error("[email] Resend greška:", result.error, {
      to: params.to,
      subject: params.subject,
    });
  } else {
    console.log("[email] poslat:", { to: params.to, subject: params.subject, id: result.data?.id });
  }
}
