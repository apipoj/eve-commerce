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
    <section className="mx-auto flex min-h-[calc(100dvh-var(--shop-chrome-height))] w-full max-w-5xl flex-col px-4 pt-4 pb-4 sm:px-6">
      <div className="mb-3 flex shrink-0 items-end justify-between gap-4 border-b border-rule pb-3">
        <div>
          <p className="label-mono mb-1 text-hivis">DESK · WEB CHAT · TH</p>
          <h1 className="font-display text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold text-ink">
            แชทเว็บ{" "}
            <span className="font-medium text-graphite italic">ถามแค็ตตาล็อก</span>
            <span className="text-hivis">.</span>
          </h1>
        </div>
        <p className="label-mono hidden shrink-0 text-graphite sm:block">READ / WRITE · DEMO PAY ONLY</p>
      </div>

      {liveTurnsEnabled ? (
        <p className="label-mono mb-3 shrink-0 text-graphite">
          {anthropicDirectConfigured()
            ? "แชทนี้ใช้ Claude Sonnet 5.5 โดยตรง"
            : "Live turns use Vercel AI Gateway. Set ANTHROPIC_API_KEY to use direct Claude Sonnet 5.5."}
        </p>
      ) : (
        <div className="mb-3 shrink-0 border border-rule bg-chalk px-4 py-3">
          <p className="label-mono mb-1 text-hivis">MODEL NOT CONFIGURED</p>
          <p className="text-sm leading-relaxed text-ink">
            แชทเปลือกพร้อมแล้ว แต่ยังเริ่มบทสนทนาจริงไม่ได้ จนกว่าจะตั้ง
            ANTHROPIC_API_KEY สำหรับ Claude Sonnet 5.5 หรือ AI_GATEWAY_API_KEY / Vercel AI Gateway OIDC
          </p>
        </div>
      )}

      <WebChat className="min-h-0 flex-1" liveTurnsEnabled={liveTurnsEnabled} />
    </section>
  );
}
