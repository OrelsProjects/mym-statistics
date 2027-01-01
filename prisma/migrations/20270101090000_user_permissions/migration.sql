-- Per-user permission toggles. Production also creates these tables at runtime
-- (CREATE TABLE IF NOT EXISTS) because a manual migrate cannot be run there.
CREATE TABLE IF NOT EXISTS "user_permissions" (
    "email" TEXT NOT NULL,
    "permission" TEXT NOT NULL,
    "granted_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_permissions_pkey" PRIMARY KEY ("email", "permission")
);

CREATE TABLE IF NOT EXISTS "user_permission_audit" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "permission" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "granted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_permission_audit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "user_permission_audit_email_created_at_idx" ON "user_permission_audit"("email", "created_at");

CREATE TABLE IF NOT EXISTS "user_permission_denies" (
    "email" TEXT NOT NULL,
    "permission" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_permission_denies_pkey" PRIMARY KEY ("email", "permission")
);

CREATE TABLE IF NOT EXISTS "user_permissions_meta" (
    "id" TEXT NOT NULL,
    "done_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_permissions_meta_pkey" PRIMARY KEY ("id")
);
