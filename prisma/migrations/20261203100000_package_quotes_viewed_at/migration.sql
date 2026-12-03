-- When Itzik opened a quote request; null means new / unopened (drives the purple nav button).
ALTER TABLE "package_quotes" ADD COLUMN IF NOT EXISTS "viewed_at" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "package_quotes_viewed_at_idx" ON "package_quotes"("viewed_at");
