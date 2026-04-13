-- Normalize existing emails to lowercase and grandfather credentials users.
-- Wrapped in transaction + pre-flight duplicate check for safety on production.

BEGIN;

-- Pre-flight: detect case-variant duplicates that would collide on LOWER()
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "user"
    GROUP BY LOWER("email")
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate emails detected after lowercasing — resolve conflicts manually before migrating';
  END IF;
END $$;

-- Normalize all existing emails to lowercase
UPDATE "user" SET "email" = LOWER("email") WHERE "email" != LOWER("email");

-- Grandfather existing credentials users (pre email-verify) so they aren't blocked on next login
UPDATE "user" SET "email_verified" = NOW()
  WHERE "email_verified" IS NULL
    AND "password_hash" IS NOT NULL;

COMMIT;
