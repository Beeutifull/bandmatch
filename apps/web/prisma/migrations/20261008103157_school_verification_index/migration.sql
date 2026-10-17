-- CreateIndex
CREATE INDEX "school_verification_school_id_verified_at_idx" ON "school_verification"("school_id", "verified_at" DESC);
