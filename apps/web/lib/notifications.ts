import { db } from "@/lib/db";
import { sendNotificationEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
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
  // Email za novu poruku ide samo za prvu nepročitanu notifikaciju u tom
  // razgovoru. Bez ovoga svaka poruka šalje email, pa jedan nalog može da
  // zatrpa nečiji inbox i potroši kvotu Resend-a.
  const emailable = type === "NEW_MESSAGE" || type === "NEW_MATCH";
  const alreadyNotified =
    type === "NEW_MESSAGE" && link
      ? await db.notification.findFirst({
          where: { userId, type, link, read: false },
          select: { id: true },
        })
      : null;

  const notification = await db.notification.create({
    data: { userId, type, title, body, link },
  });

  const io = getIO();
  if (io) {
    io.to(`user:${userId}`).emit("notification:new", notification);
  }

  // Dnevni plafon po primaocu je druga linija odbrane (npr. mnogo razgovora).
  if (
    emailable &&
    !alreadyNotified &&
    rateLimit(`notify-email:${userId}`, 20, 24 * 60 * 60 * 1000).success
  ) {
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
