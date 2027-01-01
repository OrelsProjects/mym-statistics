/** Fixed permission keys. PUT /api/user-permissions accepts only these. */
export const PERMISSIONS = [
  "supplier_prices:view",
  "activity",
  "activity:intro",
  "activity:guided",
  "activity:refresher",
  "messages",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ACTIVITY_CHILD_PERMISSIONS = ["activity:intro", "activity:guided", "activity:refresher"] as const;
export type ActivityChildPermission = (typeof ACTIVITY_CHILD_PERMISSIONS)[number];

export const ACTIVITY_KEY_TO_PERMISSION: Record<"intro" | "guided" | "refresher", ActivityChildPermission> = {
  intro: "activity:intro",
  guided: "activity:guided",
  refresher: "activity:refresher",
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  "supplier_prices:view": "מחירון ספקים",
  activity: "פעילויות",
  "activity:intro": "צלילות היכרות",
  "activity:guided": "צלילות מודרכות",
  "activity:refresher": "צלילות רענון",
  messages: "עמוד ההודעות",
};

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && (PERMISSIONS as readonly string[]).includes(value);
}

export function normalizePermissionEmail(email?: string | null): string {
  return (email || "").trim().toLowerCase();
}

export type PermissionMap = Record<Permission, boolean>;

export function emptyPermissionMap(): PermissionMap {
  return {
    "supplier_prices:view": false,
    activity: false,
    "activity:intro": false,
    "activity:guided": false,
    "activity:refresher": false,
    messages: false,
  };
}

export function allPermissionsOn(): PermissionMap {
  return {
    "supplier_prices:view": true,
    activity: true,
    "activity:intro": true,
    "activity:guided": true,
    "activity:refresher": true,
    messages: true,
  };
}

/**
 * Effective toggles for one email.
 * Owner: everything on.
 * Messages-allowlist staff: messages + activity (and children) stay on unless a deny was recorded.
 * Everyone else: only explicit grants. A child activity needs the master toggle too.
 */
export function resolvePermissionMap(opts: {
  owner?: boolean;
  staff?: boolean;
  grants?: Iterable<string>;
  denies?: Iterable<string>;
}): PermissionMap {
  if (opts.owner) return allPermissionsOn();
  const grants = new Set(opts.grants ?? []);
  const denies = new Set(opts.denies ?? []);
  const staff = !!opts.staff;
  const on = (key: Permission) => {
    if (denies.has(key)) return false;
    if (grants.has(key)) return true;
    if (staff && key !== "supplier_prices:view") return true;
    return false;
  };
  const activity = on("activity");
  return {
    "supplier_prices:view": on("supplier_prices:view"),
    activity,
    "activity:intro": activity && on("activity:intro"),
    "activity:guided": activity && on("activity:guided"),
    "activity:refresher": activity && on("activity:refresher"),
    messages: on("messages"),
  };
}

export function hasAnyPermission(map: PermissionMap): boolean {
  return PERMISSIONS.some(key => map[key]);
}

/** First page a limited user should land on after sign-in. */
export function firstPermittedPath(map: PermissionMap): string {
  if (map.messages) return "/messages";
  if (map.activity) return "/activity";
  if (map["supplier_prices:view"]) return "/prices?tab=suppliers";
  return "/login";
}

export function navHrefAllowed(href: string, map: PermissionMap, staff: boolean, owner: boolean): boolean {
  if (owner) return true;
  if (href === "/messages" || href === "/folders") return map.messages;
  if (href === "/activity") return map.activity;
  if (href === "/prices?tab=suppliers") return map["supplier_prices:view"];
  if (staff) return true;
  return false;
}
