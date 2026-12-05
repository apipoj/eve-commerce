import assert from "node:assert/strict";
import test from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";
import { authAdapterUser } from "./adapter-user.ts";
import { user } from "../db/schema/auth.ts";

test("Better Auth user queries exclude DB-only owner role, which remains available to authz", () => {
  const db = drizzle.mock();
  const authSql = db.select().from(authAdapterUser).toSQL().sql;
  assert.ok(authSql.includes('"phoneNumber"'));
  assert.ok(!authSql.includes('"role"'));
  assert.ok(db.select({ role: user.role }).from(user).toSQL().sql.includes('"role"'));
});
