import { defineDynamic } from "eve/tools";
import { db } from "@/lib/db";
import { createOwnerTools, ownerToolsForAuth } from "@/lib/admin/owner-tools";
import { revalidateStore } from "@/lib/admin/revalidate";
export default defineDynamic((ctx) => ownerToolsForAuth(ctx.session.auth, () => createOwnerTools(db, revalidateStore)));
