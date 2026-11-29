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
    <section className="mx-auto flex h-[calc(100dvh-var(--shop-chrome-height))] min-h-0 w-full max-w-5xl flex-col px-3 pt-2 pb-2.5 sm:px-6 sm:pt-3 sm:pb-3">
      <WebChat
        className="min-h-0 flex-1"
        liveTurnsEnabled={liveTurnsEnabled}
        modelLine={
          liveTurnsEnabled && anthropicDirectConfigured()
            ? "Claude Sonnet 5.5"
            : liveTurnsEnabled
              ? "AI Gateway"
              : undefined
        }
        setupNote={
          liveTurnsEnabled ? null : (
            <div className="shrink-0 border-b border-ink/20 bg-paper px-4 py-3 text-sm text-ink">
              <p className="font-semibold text-hivis-ink">ยังไม่ได้ตั้งค่าโมเดลสำหรับแชท</p>
              <p className="mt-0.5 leading-relaxed text-soot">
                หน้าแชทพร้อมใช้งานแล้ว แต่ยังเริ่มบทสนทนาจริงไม่ได้จนกว่าจะตั้งค่าโมเดลให้เรียบร้อย
              </p>
            </div>
          )
        }
      />
    </section>
  );
}
