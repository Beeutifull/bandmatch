import type { ReactElement } from "react";
import { Resend } from "resend";

const FROM_ADDRESS = "BandMatch <noreply@bandmatch.rs>";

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
  if (!client) return;

  await client.emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
  });
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<void> {
  const client = getResend();
  if (!client) return;

  await client.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: params.subject,
    react: params.react,
  });
}
