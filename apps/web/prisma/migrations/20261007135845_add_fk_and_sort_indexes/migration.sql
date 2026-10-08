-- CreateIndex
CREATE INDEX "band_genre_genre_id_idx" ON "band_genre"("genre_id");

-- CreateIndex
CREATE INDEX "band_instrument_need_instrument_id_idx" ON "band_instrument_need"("instrument_id");

-- CreateIndex
CREATE INDEX "band_invite_invited_user_id_status_idx" ON "band_invite"("invited_user_id", "status");

-- CreateIndex
CREATE INDEX "band_invite_band_id_idx" ON "band_invite"("band_id");

-- CreateIndex
CREATE INDEX "band_member_user_id_idx" ON "band_member"("user_id");

-- CreateIndex
CREATE INDEX "conversation_participant_user_id_idx" ON "conversation_participant"("user_id");

-- CreateIndex
CREATE INDEX "event_starts_at_idx" ON "event"("starts_at");

-- CreateIndex
CREATE INDEX "event_creator_id_idx" ON "event"("creator_id");

-- CreateIndex
CREATE INDEX "event_rsvp_user_id_idx" ON "event_rsvp"("user_id");

-- CreateIndex
CREATE INDEX "musician_genre_genre_id_idx" ON "musician_genre"("genre_id");

-- CreateIndex
CREATE INDEX "musician_instrument_instrument_id_idx" ON "musician_instrument"("instrument_id");

-- CreateIndex
CREATE INDEX "notification_user_id_created_at_idx" ON "notification"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "review_reviewed_id_created_at_idx" ON "review"("reviewed_id", "created_at");

-- CreateIndex
CREATE INDEX "saved_profile_saved_id_idx" ON "saved_profile"("saved_id");

-- CreateIndex
CREATE INDEX "user_last_active_at_idx" ON "user"("last_active_at");

-- CreateIndex
CREATE INDEX "user_created_at_idx" ON "user"("created_at");
