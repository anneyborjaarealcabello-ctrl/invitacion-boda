-- Referencia no secreta del borrador local (Fase 2): idempotencia de POST /api/v1/invitations
ALTER TABLE "Invitation" ADD COLUMN "clientRef" TEXT;

CREATE UNIQUE INDEX "Invitation_clientRef_key" ON "Invitation"("clientRef");
