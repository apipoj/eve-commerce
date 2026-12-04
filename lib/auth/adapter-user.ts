import { pgTable } from "drizzle-orm/pg-core";
import { authUserFields } from "../db/schema/auth.ts";

// Better Auth must also avoid selecting owner columns before migration 0003 is applied.
// Keep this adapter projection out of the exported Drizzle migration schema.
export const authAdapterUser = pgTable("auth_user", authUserFields());
