-- CreateIndex
CREATE INDEX "message_sender_id_idx" ON "message"("sender_id");

-- CreateIndex
CREATE INDEX "message_conversation_id_sender_id_idx" ON "message"("conversation_id", "sender_id");

-- CreateIndex
CREATE INDEX "message_created_at_idx" ON "message"("created_at");
