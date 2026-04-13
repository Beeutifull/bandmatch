-- Normalize all existing emails to lowercase (prevents case-sensitivity login collisions)
UPDATE "user" SET "email" = LOWER("email") WHERE "email" != LOWER("email");

-- Grandfather existing credentials users (pre email-verify) so they aren't blocked on next login
UPDATE "user" SET "email_verified" = NOW()
  WHERE "email_verified" IS NULL
    AND "password_hash" IS NOT NULL;
