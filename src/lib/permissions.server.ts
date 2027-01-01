import prisma from "@/app/api/_db/db";
import { isOwnerEmail } from "@/app/api/_utils/requireOwner";
import { isMessagesEmail } from "@/lib/messagesAllowlist.server";
import { DEFAULT_SUPPLIER_VIEWER_EMAILS } from "@/lib/supplierViewers";
import {
  ACTIVITY_CHILD_PERMISSIONS,
  emptyPermissionMap,
  isPermission,
  normalizePermissionEmail,
  resolvePermissionMap,
  type Permission,
  type PermissionMap,
} from "@/lib/permissions";

let ready: Promise<void> | null = null;

/**
 * Create permission tables on first use. Production cannot run a manual migration,
 * so every statement is IF NOT EXISTS, same pattern as message attachments.
 */
export function ensureUserPermissionsSchema(): Promise<void> {
  if (!ready) {
    ready = bootstrap().catch(error => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function execIgnoreExists(sql: string): Promise<void> {
  try {
    await prisma.$executeRawUnsafe(sql);
  } catch (error: any) {
    const message = String(error?.message || error);
    if (/already exists|duplicate/i.test(message)) return;
    throw error;
  }
}

async function bootstrap(): Promise<void> {
  await execIgnoreExists(`
    CREATE TABLE IF NOT EXISTS "user_permissions" (
      "email" TEXT NOT NULL,
      "permission" TEXT NOT NULL,
      "granted_by" TEXT,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "user_permissions_pkey" PRIMARY KEY ("email", "permission")
    )
  `);
  await execIgnoreExists(`
    CREATE TABLE IF NOT EXISTS "user_permission_audit" (
      "id" TEXT NOT NULL,
      "email" TEXT NOT NULL,
      "permission" TEXT NOT NULL,
      "enabled" BOOLEAN NOT NULL,
      "granted_by" TEXT,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "user_permission_audit_pkey" PRIMARY KEY ("id")
    )
  `);
  await execIgnoreExists(
    `CREATE INDEX IF NOT EXISTS "user_permission_audit_email_created_at_idx" ON "user_permission_audit"("email", "created_at")`,
  );
  await execIgnoreExists(`
    CREATE TABLE IF NOT EXISTS "user_permission_denies" (
      "email" TEXT NOT NULL,
      "permission" TEXT NOT NULL,
      "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "user_permission_denies_pkey" PRIMARY KEY ("email", "permission")
    )
  `);
  await execIgnoreExists(`
    CREATE TABLE IF NOT EXISTS "user_permissions_meta" (
      "id" TEXT NOT NULL,
      "done_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "user_permissions_meta_pkey" PRIMARY KEY ("id")
    )
  `);
  await seedSupplierViewers();
}

/** One-time: copy the hotfix supplier-viewer emails into supplier_prices:view grants. */
async function seedSupplierViewers(): Promise<void> {
  const marker = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM user_permissions_meta WHERE id = 'seed_supplier_viewers_v1' LIMIT 1
  `;
  if (marker[0]) return;
  for (const email of DEFAULT_SUPPLIER_VIEWER_EMAILS) {
    await prisma.$executeRaw`
      INSERT INTO user_permissions (email, permission, granted_by, updated_at)
      VALUES (${email}, 'supplier_prices:view', 'hotfix-migrate', CURRENT_TIMESTAMP)
      ON CONFLICT (email, permission) DO NOTHING
    `;
  }
  await prisma.$executeRaw`
    INSERT INTO user_permissions_meta (id, done_at)
    VALUES ('seed_supplier_viewers_v1', CURRENT_TIMESTAMP)
    ON CONFLICT (id) DO NOTHING
  `;
}

async function loadGrants(email: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ permission: string }[]>`
    SELECT permission FROM user_permissions WHERE email = ${email}
  `;
  return rows.map(r => r.permission);
}

async function loadDenies(email: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ permission: string }[]>`
    SELECT permission FROM user_permission_denies WHERE email = ${email}
  `;
  return rows.map(r => r.permission);
}

export async function permissionsForEmail(email?: string | null): Promise<PermissionMap> {
  const n = normalizePermissionEmail(email);
  if (!n) return emptyPermissionMap();
  try {
    await ensureUserPermissionsSchema();
    if (isOwnerEmail(n)) return resolvePermissionMap({ owner: true });
    const staff = await isMessagesEmail(n, { fresh: true });
    const [grants, denies] = await Promise.all([loadGrants(n), loadDenies(n)]);
    return resolvePermissionMap({ staff, grants, denies });
  } catch {
    return emptyPermissionMap();
  }
}

/** Fresh DB read. Owners always allowed. Any error denies. */
export async function can(email: string | null | undefined, permission: Permission): Promise<boolean> {
  try {
    const map = await permissionsForEmail(email);
    return !!map[permission];
  } catch {
    return false;
  }
}

export async function emailsWithAnyGrant(): Promise<string[]> {
  try {
    await ensureUserPermissionsSchema();
    const rows = await prisma.$queryRaw<{ email: string }[]>`SELECT DISTINCT email FROM user_permissions`;
    return rows.map(r => normalizePermissionEmail(r.email)).filter(Boolean);
  } catch {
    return [];
  }
}

export async function hasAnyGrant(email?: string | null): Promise<boolean> {
  const n = normalizePermissionEmail(email);
  if (!n) return false;
  try {
    await ensureUserPermissionsSchema();
    const rows = await prisma.$queryRaw<{ email: string }[]>`
      SELECT email FROM user_permissions WHERE email = ${n} LIMIT 1
    `;
    return !!rows[0];
  } catch {
    return false;
  }
}

export async function setPermission(opts: {
  email: string;
  permission: Permission;
  enabled: boolean;
  grantedBy: string;
}): Promise<void> {
  await ensureUserPermissionsSchema();
  const email = normalizePermissionEmail(opts.email);
  const permission = opts.permission;
  if (!email || !isPermission(permission)) throw new Error("invalid");

  // Turning messages off for an allowlisted user removes the allowlist row, so the next request loses messages access.
  // Turning messages on for a new email writes a grant only, so they stay limited and do not become full staff.
  if (permission === "messages" && !opts.enabled && !isOwnerEmail(email)) {
    await prisma.messagesAllowlist.deleteMany({ where: { email } });
    const { invalidateMessagesAllowlistCache } = await import("@/lib/messagesAllowlist.server");
    invalidateMessagesAllowlistCache();
  }

  if (opts.enabled) {
    await prisma.$executeRaw`
      INSERT INTO user_permissions (email, permission, granted_by, updated_at)
      VALUES (${email}, ${permission}, ${opts.grantedBy}, CURRENT_TIMESTAMP)
      ON CONFLICT (email, permission) DO UPDATE SET granted_by = ${opts.grantedBy}, updated_at = CURRENT_TIMESTAMP
    `;
    await prisma.$executeRaw`
      DELETE FROM user_permission_denies WHERE email = ${email} AND permission = ${permission}
    `;
    if (permission === "activity") {
      for (const child of ACTIVITY_CHILD_PERMISSIONS) {
        await prisma.$executeRaw`
          INSERT INTO user_permissions (email, permission, granted_by, updated_at)
          VALUES (${email}, ${child}, ${opts.grantedBy}, CURRENT_TIMESTAMP)
          ON CONFLICT (email, permission) DO NOTHING
        `;
        await prisma.$executeRaw`
          DELETE FROM user_permission_denies WHERE email = ${email} AND permission = ${child}
        `;
      }
    }
  } else {
    await prisma.$executeRaw`
      DELETE FROM user_permissions WHERE email = ${email} AND permission = ${permission}
    `;
    await prisma.$executeRaw`
      INSERT INTO user_permission_denies (email, permission, updated_at)
      VALUES (${email}, ${permission}, CURRENT_TIMESTAMP)
      ON CONFLICT (email, permission) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
    `;
    if (permission === "activity") {
      for (const child of ACTIVITY_CHILD_PERMISSIONS) {
        await prisma.$executeRaw`
          DELETE FROM user_permissions WHERE email = ${email} AND permission = ${child}
        `;
        await prisma.$executeRaw`
          INSERT INTO user_permission_denies (email, permission, updated_at)
          VALUES (${email}, ${child}, CURRENT_TIMESTAMP)
          ON CONFLICT (email, permission) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
        `;
      }
    }
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await prisma.$executeRaw`
    INSERT INTO user_permission_audit (id, email, permission, enabled, granted_by, created_at)
    VALUES (${id}, ${email}, ${permission}, ${opts.enabled}, ${opts.grantedBy}, CURRENT_TIMESTAMP)
  `;
}
