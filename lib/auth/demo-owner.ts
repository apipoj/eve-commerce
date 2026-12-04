import { createHmac } from "node:crypto";
import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { lt, lte, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { demoOwnerLimits, user } from "@/lib/db/schema";
import { env } from "@/lib/environment/env";
import { demoOwnerConfig, demoOwnerSignInStatus } from "@/lib/admin/demo-owner-policy";

export function demoOwnerPlugin() {
  return {
    id: "demo-owner",
    endpoints: {
      demoOwnerSignIn: createAuthEndpoint("/demo-owner/sign-in", {
        method: "POST",
        body: z.object({ accessCode: z.string().max(512).optional() }),
      }, async (ctx) => {
        if (!demoOwnerConfig(env).enabled) throw new APIError("NOT_FOUND");
        const origin = ctx.headers?.get("origin") ?? null;
        if (!ctx.request || !origin || !ctx.context.isTrustedOrigin(origin)) {
          throw new APIError("FORBIDDEN", { message: "ต้นทางไม่ถูกต้อง / Invalid origin" });
        }
        // The platform proxy supplies this address; store only a keyed digest.
        const ip = ctx.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
        const recipientKey = createHmac("sha256", ctx.context.secret).update(`demo-owner:${ip}`).digest("hex");
        const expired = lte(demoOwnerLimits.windowEndsAt, sql`now()`);
        const windowEnd = sql`now() + interval '5 minutes'`;
        const [reservation] = await db.insert(demoOwnerLimits).values({ recipientKey, attempts: 1, windowEndsAt: windowEnd })
          .onConflictDoUpdate({
            target: demoOwnerLimits.recipientKey, set: {
              attempts: sql`case when ${expired} then 1 else ${demoOwnerLimits.attempts} + 1 end`,
              windowEndsAt: sql`case when ${expired} then ${windowEnd} else ${demoOwnerLimits.windowEndsAt} end`,
            }, setWhere: or(expired, lt(demoOwnerLimits.attempts, 5))
          }).returning();
        if (!reservation) throw new APIError("TOO_MANY_REQUESTS", { message: "กรุณารอสักครู่แล้วลองอีกครั้ง / Try again later" });
        const status = demoOwnerSignInStatus(env, { code: ctx.body.accessCode, origin, requestUrl: ctx.request.url, trusted: true });
        if (status !== 200) throw new APIError("UNAUTHORIZED", { message: "รหัสเข้าใช้งานไม่ถูกต้อง / Invalid access code" });
        const [owner] = await db.insert(user).values({
          id: "demo-owner", email: "demo-owner@users.invalid", name: "เจ้าของร้านทดลอง", role: "owner", emailVerified: false,
        }).onConflictDoUpdate({ target: user.id, set: { role: "owner", updatedAt: new Date() } }).returning();
        if (!owner) throw new APIError("INTERNAL_SERVER_ERROR");
        const session = await ctx.context.internalAdapter.createSession(owner.id, true, {
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        }, true);
        if (!session) throw new APIError("INTERNAL_SERVER_ERROR");
        await setSessionCookie(ctx, { session, user: owner }, true, { maxAge: 60 * 60 });
        return ctx.json({ ok: true });
      }),
    },
  } satisfies BetterAuthPlugin;
}
