import { eq } from "drizzle-orm";
import { user } from "../db/schema/auth.ts";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { ownerRoleEnabled, type DemoConfig } from "./demo-owner-policy.ts";

type AuthSession = { user: { id: string; }; } | null;
export type OwnerAccess = { status: 200; userId: string; } | { status: 401 | 403; };
export type OwnerReaders = {
  getSession: (headers: Headers) => Promise<AuthSession>;
  isOwner: (id: string) => Promise<boolean>;
};

export async function hasOwnerRole<T extends Record<string, unknown>>(database: NodePgDatabase<T>, id: string, config: DemoConfig = process.env) {
  if (!ownerRoleEnabled(id, config)) return false;
  try {
    const [row] = await database.select({ role: user.role }).from(user).where(eq(user.id, id)).limit(1);
    return row?.role === "owner";
  } catch {
    return false;
  }
}

export async function getOwnerAccess(headers: Headers, readers?: OwnerReaders, config: DemoConfig = process.env): Promise<OwnerAccess> {
  const dependencies = readers ?? {
    async getSession(headers: Headers) {
      const { getAuth } = await import("../auth/better-auth.ts");
      const auth = await getAuth();
      return auth.api.getSession({ headers });
    },
    async isOwner(id: string) {
      const { db } = await import("../db/index.ts");
      return hasOwnerRole(db, id, config);
    },
  };
  let session: AuthSession;
  try { session = await dependencies.getSession(headers); } catch { return { status: 401 }; }
  if (!session) return { status: 401 };
  if (!ownerRoleEnabled(session.user.id, config)) return { status: 403 };
  try {
    return await dependencies.isOwner(session.user.id)
      ? { status: 200, userId: session.user.id }
      : { status: 403 };
  } catch { return { status: 403 }; }
}

export function ownerAccessResponse(access: OwnerAccess) {
  return access.status === 200 ? null : Response.json({
    error: access.status === 401 ? "กรุณาเข้าสู่ระบบ / Sign in required" : "สำหรับเจ้าของร้านเท่านั้น / Owner access required",
  }, { status: access.status, headers: { "Cache-Control": "no-store" } });
}

export async function requirePageOwner() {
  const { headers } = await import("next/headers");
  const { redirect, forbidden } = await import("next/navigation");
  const access = await getOwnerAccess(await headers());
  if (access.status === 401) redirect("/admin/sign-in");
  if (access.status === 403) forbidden();
  return access as Extract<OwnerAccess, { status: 200; }>;
}
