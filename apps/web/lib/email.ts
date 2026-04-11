import { Resend } from "resend";

let resend: Resend | null = null;

function getResend() {
  if (!resend && process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

export async function sendNotificationEmail(to: string, subject: string, html: string) {
  const client = getResend();
  if (!client) return;

  await client.emails.send({
    from: "BandMatch <noreply@bandmatch.rs>",
    to,
    subject,
    html,
  });
}
