import { accessScopeForUser } from "../auth/scope.ts";
import { getOwnerAccess, type OwnerReaders } from "./authz.ts";
import { UnauthenticatedError } from "eve/channels/auth";
export async function authenticateOwner(request: Request, readers?: OwnerReaders) {
  if (request.headers.get("x-eve-surface") !== "admin") return null;
  const access = await getOwnerAccess(request.headers, readers);
  if (access.status !== 200) throw new UnauthenticatedError({ message: "กรุณาเข้าสู่ระบบเจ้าของร้าน / Owner sign-in required" });
  const scope = accessScopeForUser(`better-auth:${access.userId}`);
  return {
    authenticator: "better-auth-owner", issuer: "eve-commerce-owner",
    principalId: scope.userId, principalType: "user" as const,
    attributes: { role: "owner", workspaceId: scope.workspaceId, conversationChannel: "admin-chat" },
  };
}
