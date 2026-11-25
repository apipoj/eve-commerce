import { WebChat } from "@/components/shop/web-chat";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { anthropicDirectConfigured, liveGatewayConfigured } from "@/lib/environment/gateway";

export const metadata = {
  title: "Chat",
  description: "Thai and English Web Chat for the first-party catalog shopping agent.",
};

export default async function ChatPage() {
  await getOrSetGuestId();
  const liveTurnsEnabled = liveGatewayConfigured();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <h1 className="type-page-title">แชทเว็บ / Web Chat</h1>
        <p className="type-body mt-2 text-muted-foreground">
          ช่องทางหลักของร้าน ใช้บัญชีผู้เยี่ยมชมร่วมกับตะกร้าและออเดอร์บนหน้าร้าน
        </p>
      </div>
      {liveTurnsEnabled ? (
        <p className="type-caption rounded-lg border border-border bg-muted px-3 py-2">
          {anthropicDirectConfigured() ? (
            <>
              Live turns use direct Claude Sonnet 5.5 via <code>ANTHROPIC_API_KEY</code>.
              The fallback is <code>AI_GATEWAY_API_KEY</code> / Vercel AI Gateway OIDC.
            </>
          ) : (
            <>
              Live turns use Vercel AI Gateway via <code>AI_GATEWAY_API_KEY</code> or Vercel
              AI Gateway OIDC. Set <code>ANTHROPIC_API_KEY</code> to use direct Claude Sonnet 5.5.
            </>
          )}
        </p>
      ) : (
        <div className="type-body rounded-lg border border-border bg-muted px-3 py-2">
          <p>
            The chat shell builds and typechecks without a model key. Live agent turns need{" "}
            <code>ANTHROPIC_API_KEY</code> for direct Claude Sonnet 5.5, or{" "}
            <code>AI_GATEWAY_API_KEY</code> / Vercel AI Gateway OIDC.
          </p>
          <p className="mt-2 type-caption text-muted-foreground">
            Do not copy a model or gateway key already on this machine. Set a Captain-approved key
            as <code>ANTHROPIC_API_KEY</code> or <code>AI_GATEWAY_API_KEY</code> in{" "}
            <code>.env.local</code>, then restart <code>pnpm dev</code>.
          </p>
        </div>
      )}
      <WebChat liveTurnsEnabled={liveTurnsEnabled} />
    </div>
  );
}
