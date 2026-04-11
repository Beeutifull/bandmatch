import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendNotificationEmail(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY) return;

  await resend.emails.send({
    from: "BandMatch <noreply@bandmatch.rs>",
    to,
    subject,
    html,
  });
}
