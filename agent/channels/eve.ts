import { eveChannel } from "eve/channels/eve";
import { localDev, placeholderAuth, vercelOidc } from "eve/channels/auth";
import { authenticateOwner } from "@/lib/admin/owner-authenticator";
import { DEMO_TENANT, guestIdFromCookieHeader } from "@/lib/auth/guest";
import { accessScopeForUser, localDeveloperUserId } from "@/lib/auth/scope";

// Users reach Shop over Web Chat at /chat, or the local `eve dev`
// terminal UI, evals, and your team's Vercel tooling.
const authenticateLocalDev = localDev();

function authenticateGuest(request: Request) {
  const guestId = guestIdFromCookieHeader(request.headers.get("cookie"));
  if (!guestId) return null;
  const scope = accessScopeForUser(guestId);
  return {
    authenticator: "guest-demo",
    issuer: "eve-commerce-guest",
    principalId: scope.userId,
    principalType: "user" as const,
    attributes: {
      conversationChannel: "web-chat",
      tenant: DEMO_TENANT,
      workspaceId: scope.workspaceId,
    },
  };
}

export default eveChannel({
  auth: [
    authenticateOwner,
    vercelOidc(),
    async (request) => {
      const local = await authenticateLocalDev(request);
      if (!local) return null;
      // The local developer acts as one fixed shopper so tools that need a
      // shopper identity work without signing in.
      const scope = accessScopeForUser(localDeveloperUserId);
      return {
        ...local,
        // Keep local operator introspection after mapping the caller to a user.
        allowAgentInfo: true,
        // Evals can replace tools with fixed responses so they never reach
        // external services. `localDev()` admits only local callers, and eve
        // drops the grant before it saves the identity.
        allowToolStubs: true,
        attributes: {
          ...local.attributes,
          conversationChannel: "local",
          workspaceId: scope.workspaceId,
        },
        issuer: "eve-commerce-local",
        principalId: scope.userId,
        principalType: "user" as const,
      };
    },
    authenticateGuest,
    placeholderAuth(),
  ],
});
