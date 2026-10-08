import { db } from "@/lib/db";
import { sendNotificationEmail } from "@/lib/email";
import { getIO } from "@/lib/socket";

// Namerno NIJE "use server" fajl: sve što se exportuje iz "use server" fajla
// postaje javni endpoint (server akcija). createNotification nema auth proveru
// i šalje notifikaciju + email bilo kom korisniku, pa mora ostati interna.

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function createNotification(
  userId: string,
  type:
    | "NEW_MESSAGE"
    | "NEW_MATCH"
    | "PROFILE_VIEW"
    | "EVENT_REMINDER"
    | "REVIEW_RECEIVED"
    | "SCHOOL_VERIFIED"
    | "BAND_INVITE"
    | "BAND_ACCEPTED",
  title: string,
  body: string,
  link?: string,
) {
  const notification = await db.notification.create({
    data: { userId, type, title, body, link },
  });

  const io = getIO();
  if (io) {
    io.to(`user:${userId}`).emit("notification:new", notification);
  }

  if (type === "NEW_MESSAGE" || type === "NEW_MATCH") {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true, emailNotifications: true },
    });
    if (user?.email && user.emailNotifications) {
      // Fire-and-forget: akcija (npr. slanje poruke) ne čeka Resend API.
      // Pad email servisa samo se loguje, poruka/notifikacija je već upisana.
      sendNotificationEmail(
        user.email,
        escapeHtml(title),
        `<p>Zdravo ${escapeHtml(user.name)},</p><p>${escapeHtml(body)}</p>${link ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL}${encodeURI(link)}">Pogledaj</a></p>` : ""}`,
      ).catch((err) => console.error("[notification-email] send failed", err));
    }
  }

  return notification;
}
