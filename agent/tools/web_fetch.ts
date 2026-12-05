import { defineDynamic } from "eve/tools";
import { isOwnerPrincipal } from "@/lib/admin/identity";
import webFetch from "eve/tools/web_fetch";
export default defineDynamic((ctx) => isOwnerPrincipal(ctx.session.auth.current ?? ctx.session.auth.initiator) ? null : webFetch);
