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
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="mb-10 flex flex-col gap-8 border-b border-rule pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="label-mono mb-4 text-hivis">DESK · WEB CHAT · TH</p>
          <h1 className="font-display text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.92] font-bold text-ink">
            แชทเว็บ
            <span className="mt-1 block font-medium text-graphite italic">
              ถามแค็ตตาล็อก<span className="text-hivis not-italic">.</span>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-graphite">
            ช่องทางหลักของร้าน ใช้บัญชีผู้เยี่ยมชมร่วมกับตะกร้าและออเดอร์บนหน้าร้าน
            พิมพ์ภาษาไทยหรืออังกฤษได้
          </p>
        </div>
        <p className="label-mono text-graphite">READ / WRITE · DEMO PAY ONLY</p>
      </div>

      {liveTurnsEnabled ? (
        <p className="label-mono mb-6 border-b border-rule pb-3 text-graphite">
          {anthropicDirectConfigured()
            ? "แชทนี้ใช้ Claude Sonnet 5.5 โดยตรง"
            : "Live turns use Vercel AI Gateway. Set ANTHROPIC_API_KEY to use direct Claude Sonnet 5.5."}
        </p>
      ) : (
        <div className="mb-6 border border-rule bg-chalk px-5 py-4">
          <p className="label-mono mb-2 text-hivis">MODEL NOT CONFIGURED</p>
          <p className="text-sm leading-relaxed text-ink">
            แชทเปลือกพร้อมแล้ว แต่ยังเริ่มบทสนทนาจริงไม่ได้ จนกว่าจะตั้ง
            ANTHROPIC_API_KEY สำหรับ Claude Sonnet 5.5 หรือ AI_GATEWAY_API_KEY / Vercel AI Gateway OIDC
          </p>
        </div>
      )}

      <WebChat liveTurnsEnabled={liveTurnsEnabled} />
    </section>
  );
}
