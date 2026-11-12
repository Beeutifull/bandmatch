"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { ConfirmNewEmail } from "@/emails/confirm-new-email";
import { EmailChanged } from "@/emails/email-changed";
import { PasswordChanged } from "@/emails/password-changed";
import { auth, signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { logDevEmailLink, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/security-events";
import { disconnectUserSockets } from "@/lib/socket";
import { changePasswordSchema, deleteAccountSchema, emailChangeSchema } from "@/lib/validators";

const EMAIL_CHANGE_EXPIRY_MINUTES = 24 * 60;

// ==================== PASSWORD CHANGE ====================

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ success: true; signedOut?: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const { success: rlOk } = rateLimit(`password-check:${session.user.id}`, 5, 15 * 60 * 1000);
  if (!rlOk) return { error: "Previše pokušaja. Sačekaj 15 minuta." };

  const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user?.passwordHash) {
    return { error: "Korisnik ne postoji ili koristi OAuth prijavu" };
  }

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return { error: "Trenutna lozinka nije tačna" };

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  // tokenVersion++ invalidira SVE sesije (i druge uređaje), ne samo trenutnu.
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash, tokenVersion: { increment: 1 } },
  });
  disconnectUserSockets(user.id);

  await logSecurityEvent({ userId: user.id, type: "PASSWORD_CHANGED" });

  // Notifikacioni email (best-effort; ne ruši akciju ako padne)
  try {
    await sendEmail({
      to: user.email,
      subject: "Lozinka je promenjena — BandMatch",
      react: PasswordChanged({ name: user.name }),
    });
  } catch (_err) {}

  // tokenVersion++ (gore) je već invalidirao sve sesije; signOut čisti i trenutni cookie.
  await signOut({ redirect: false });

  return { success: true, signedOut: true };
}

// ==================== EMAIL CHANGE REQUEST ====================

export async function requestEmailChange(
  newEmail: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const parsed = emailChangeSchema.safeParse({ newEmail });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const normalized = parsed.data.newEmail.trim().toLowerCase();

  // Rate limit: 3 pokušaja po korisniku / 10 min
  const { success } = rateLimit(`email-change:${session.user.id}`, 3, 10 * 60 * 1000);
  if (!success) {
    return { error: "Previše pokušaja. Sačekaj 10 minuta." };
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { error: "Korisnik ne postoji" };

  if (user.email.toLowerCase() === normalized) {
    return { error: "Ovo je već tvoja trenutna email adresa" };
  }

  // Check if new email is taken by another user
  const taken = await db.user.findUnique({ where: { email: normalized } });
  if (taken) return { error: "Ovaj email je već zauzet" };

  const token = randomBytes(32).toString("hex");
  const expiry = new Date(Date.now() + EMAIL_CHANGE_EXPIRY_MINUTES * 60 * 1000);

  await db.user.update({
    where: { id: user.id },
    data: {
      pendingEmail: normalized,
      pendingEmailToken: token,
      pendingEmailExpiry: expiry,
    },
  });

  await logSecurityEvent({
    userId: user.id,
    type: "EMAIL_CHANGE_REQUESTED",
    metadata: { newEmail: normalized },
  });

  const confirmUrl = `${process.env.NEXT_PUBLIC_APP_URL}/potvrdi-novi-email/${token}`;
  logDevEmailLink(`potvrda nove email adrese → ${normalized}`, confirmUrl);

  try {
    await sendEmail({
      to: normalized,
      subject: "Potvrdi novu email adresu — BandMatch",
      react: ConfirmNewEmail({ name: user.name, confirmUrl }),
    });
  } catch (_err) {
    await db.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiry: null,
      },
    });
    return { error: "Greška pri slanju emaila. Pokušaj kasnije." };
  }

  return { success: true };
}

// ==================== EMAIL CHANGE VERIFY ====================

export type EmailChangeResult =
  | { status: "success"; newEmail: string; signedOut?: true }
  | { status: "invalid" };

export async function verifyEmailChange(token: string): Promise<EmailChangeResult> {
  const user = await db.user.findUnique({
    where: { pendingEmailToken: token },
  });

  if (!user?.pendingEmail || !user.pendingEmailExpiry) {
    return { status: "invalid" };
  }

  if (user.pendingEmailExpiry < new Date()) {
    // Clear expired request
    await db.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiry: null,
      },
    });
    return { status: "invalid" };
  }

  // Re-check new email not taken between request and confirm (unique race)
  const conflict = await db.user.findUnique({ where: { email: user.pendingEmail } });
  if (conflict && conflict.id !== user.id) {
    await db.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiry: null,
      },
    });
    return { status: "invalid" };
  }

  const oldEmail = user.email;
  const newEmail = user.pendingEmail;

  await db.user.update({
    where: { id: user.id },
    data: {
      email: newEmail,
      emailVerified: new Date(),
      pendingEmail: null,
      pendingEmailToken: null,
      pendingEmailExpiry: null,
      // Invalidira sve sesije (uključujući one vezane za staru email adresu).
      tokenVersion: { increment: 1 },
    },
  });
  disconnectUserSockets(user.id);

  await logSecurityEvent({
    userId: user.id,
    type: "EMAIL_CHANGED",
    metadata: { oldEmail, newEmail },
  });

  // Notify OLD email (security awareness; best-effort)
  try {
    await sendEmail({
      to: oldEmail,
      subject: "Email adresa je promenjena — BandMatch",
      react: EmailChanged({ name: user.name, newEmail }),
    });
  } catch (_err) {}

  // Invalidacija trenutne sesije — korisnik mora ponovo da se prijavi sa novom email adresom.
  // Ova funkcija se zove iz renderovanja stranice, gde kolačići ne mogu da se
  // menjaju, pa signOut tu baca grešku. Sesija je svakako već nevažeća zbog
  // uvećanog tokenVersion; brisanje kolačića je samo čišćenje.
  try {
    await signOut({ redirect: false });
  } catch (_err) {}

  return { status: "success", newEmail, signedOut: true };
}

// ==================== NOTIFICATION PREFERENCES ====================

export async function updateNotificationPreferences(
  emailNotifications: boolean,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  if (typeof emailNotifications !== "boolean") {
    return { error: "Nevažeća vrednost" };
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { emailNotifications },
  });

  return { success: true };
}

// ==================== ACCOUNT DELETE ====================

export async function deleteAccount(
  password: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const { success: rlOk } = rateLimit(`password-check:${session.user.id}`, 5, 15 * 60 * 1000);
  if (!rlOk) return { error: "Previše pokušaja. Sačekaj 15 minuta." };

  const parsed = deleteAccountSchema.safeParse({ password });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user?.passwordHash) {
    return { error: "Korisnik ne postoji ili koristi OAuth prijavu" };
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) return { error: "Lozinka nije tačna" };

  const userId = user.id;

  // Conversations the user participates in — deleted wholesale so the other
  // party doesn't keep a "ghost" conversation with a non-existent user.
  const convRows = await db.conversationParticipant.findMany({
    where: { userId },
    select: { conversationId: true },
  });
  const convIds = convRows.map((c) => c.conversationId);

  // Log before delete — cascade will sweep this event with the user,
  // giving a short in-session audit window for support inquiries.
  await logSecurityEvent({ userId, type: "ACCOUNT_DELETED" });

  // Delete all user-related data in a single transaction.
  // Order: delete references FROM user outward, then bands they created (cascades),
  // then events they created (cascades), then the user (cascades: Account, Session,
  // MusicianProfile, Media, Notification).
  await db.$transaction([
    db.bandInvite.deleteMany({
      where: { OR: [{ invitedUserId: userId }, { invitedById: userId }] },
    }),
    db.bandMember.deleteMany({ where: { userId } }),
    db.band.deleteMany({ where: { createdById: userId } }),
    db.review.deleteMany({
      where: { OR: [{ reviewerId: userId }, { reviewedId: userId }] },
    }),
    db.report.deleteMany({
      where: { OR: [{ reporterId: userId }, { reportedId: userId }] },
    }),
    db.savedProfile.deleteMany({
      where: { OR: [{ saverId: userId }, { savedId: userId }] },
    }),
    db.schoolVerification.deleteMany({ where: { userId } }),
    db.eventRSVP.deleteMany({ where: { userId } }),
    db.event.deleteMany({ where: { creatorId: userId } }),
    // Remove the user's conversations entirely (messages + all participants),
    // so the other party doesn't see a broken/empty thread.
    db.message.deleteMany({ where: { conversationId: { in: convIds } } }),
    db.conversationParticipant.deleteMany({ where: { conversationId: { in: convIds } } }),
    db.conversation.deleteMany({ where: { id: { in: convIds } } }),
    db.user.delete({ where: { id: userId } }),
  ]);
  // Obrisan nalog ne sme da zadrži otvorenu socket konekciju (prima poruke uživo).
  disconnectUserSockets(userId);

  // Sign out after delete — server-side signOut invalidates JWT on next request
  await signOut({ redirect: false });

  return { success: true };
}
