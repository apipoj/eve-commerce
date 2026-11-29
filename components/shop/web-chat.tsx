"use client";

import { useEveAgent } from "eve/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMarkdown } from "@/components/shop/chat-markdown";
import { ChatCartCard, ChatOrderCard, ChatProductCard } from "@/components/shop/chat-cards";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { cn } from "@/lib/class-names";
import {
  cartsFromTools,
  ordersFromTools,
  productsFromTools,
  uniqueToolCaptions,
  type ToolPartView,
} from "@/lib/chat/tool-cards";

const SUGGESTED_PROMPTS = [
  {
    th: "มีผ้าขนหนูในแค็ตตาล็อกไหม ราคาเท่าไหร่",
    en: "Do you have a bath towel, and what is the price?",
    send: "มีผ้าขนหนูในแค็ตตาล็อกไหม ราคาเท่าไหร่",
  },
  {
    th: "เทียบผ้าขนหนูกับผ้าปูที่นอนให้หน่อย",
    en: "Compare the bath towel and the bed sheet.",
    send: "เทียบผ้าขนหนูกับผ้าปูที่นอนให้หน่อย",
  },
  {
    th: "ใส่ผ้าขนหนูอาบน้ำฝ้ายในตะกร้าหนึ่งผืน",
    en: "Add one cotton bath towel to my cart.",
    send: "ใส่ผ้าขนหนูอาบน้ำฝ้ายในตะกร้าหนึ่งผืน",
  },
  {
    th: "สร้างออเดอร์ทดลอง ส่งที่ 123 ถนนสุขุมวิท แขวงคลองเตย กรุงเทพฯ 10110 แล้วขอลิงก์ชำระเงิน",
    en: "Place a demo order to 123 Sukhumvit Rd, Khlong Toei, Bangkok 10110 and send the pay link.",
    send: "สร้างออเดอร์ทดลอง ส่งที่ 123 ถนนสุขุมวิท แขวงคลองเตย กรุงเทพฯ 10110 แล้วขอลิงก์ชำระเงิน",
  },
] as const;

function messageText(parts: readonly { type: string; text?: string }[]) {
  return parts
    .flatMap((part) => (part.type === "text" && part.text ? [part.text] : []))
    .join("\n")
    .trim();
}

function toolPartsOf(parts: readonly { type: string }[]): ToolPartView[] {
  return parts.filter((part): part is ToolPartView => part.type === "tool");
}

export function WebChat({
  className,
  liveTurnsEnabled,
  modelLine,
  setupNote,
}: {
  className?: string;
  liveTurnsEnabled: boolean;
  modelLine?: string;
  setupNote?: ReactNode;
}) {
  const { error, messages, newSession, send, status } = useEveAgent({ prewarm: false });
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const lastAssistantRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = pending || status === "busy" || status === "resuming";

  useEffect(() => {
    if (messages.length === 0 && !busy) return;
    const lastMessage = messages[messages.length - 1];
    if (!busy && lastMessage && lastMessage.role !== "user" && lastAssistantRef.current) {
      lastAssistantRef.current.scrollIntoView({ block: "start" });
      return;
    }
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  async function sendText(text: string) {
    if (!text || busy || !liveTurnsEnabled) return;
    setDraft("");
    setPending(true);
    try {
      await send(text);
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await sendText(draft.trim());
  }

  return (
    <div
      className={cn(
        "desk-grid relative flex min-h-0 flex-1 flex-col overflow-hidden border border-ink/25",
        className,
      )}
    >
      <span aria-hidden className="desk-crop-mark desk-crop-tl" />
      <span aria-hidden className="desk-crop-mark desk-crop-tr" />
      <span aria-hidden className="desk-crop-mark desk-crop-bl" />
      <span aria-hidden className="desk-crop-mark desk-crop-br" />

      <div className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-ink/20 bg-paper px-3 py-1.5 sm:px-4 sm:py-2">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="font-display truncate text-base leading-tight font-bold tracking-tight text-ink sm:text-xl">
            แชทเว็บ
          </h1>
          <DemoStamp compact label="ทดลองสั่งซื้อเท่านั้น" shortLabel="ทดลอง" />
          <span className="hidden truncate text-sm text-soot md:inline">
            ผู้ช่วยร้านค้า
          </span>
          {modelLine ? (
            <span className="hidden truncate font-mono text-xs text-graphite lg:inline">
              ({modelLine})
            </span>
          ) : null}
        </div>
        {messages.length > 0 ? (
          <Button
            className="h-11 min-h-11 shrink-0 gap-1.5 rounded-none px-2.5 font-sans text-sm font-medium text-soot hover:bg-chalk hover:text-ink"
            onClick={() => newSession()}
            size="none"
            type="button"
            variant="plain"
          >
            <RotateCcw aria-hidden className="size-4" />
            <span>เริ่มใหม่</span>
          </Button>
        ) : (
          <span className="shrink-0 font-mono text-xs font-medium text-graphite">TH / EN</span>
        )}
      </div>

      {setupNote}

      <div
        aria-label="ประวัติการสนทนา"
        aria-relevant="additions text"
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4 sm:px-5"
        role="log"
      >
        {messages.length === 0 ? (
          <div>
            <h2 className="font-display text-xl leading-snug font-bold text-ink sm:text-2xl">
              เริ่มจากคำถามสั้นๆ
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-pretty text-soot sm:text-base">
              พิมพ์ภาษาไทยหรืออังกฤษได้ ถามสินค้า เทียบราคา ใส่ตะกร้า หรือสร้างออเดอร์ทดลอง
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <li className="flex" key={prompt.th}>
                  <Button
                    className="h-full w-full items-start justify-start"
                    disabled={!liveTurnsEnabled || busy}
                    onClick={() => void sendText(prompt.send)}
                    size="prompt"
                    type="button"
                    variant="store-prompt"
                  >
                    <span className="block font-medium text-ink">{prompt.th}</span>
                    <span className="block text-sm text-graphite">{prompt.en}</span>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          messages.map((message, index) => {
            const text = messageText(message.parts);
            const tools = toolPartsOf(message.parts);
            const captions = uniqueToolCaptions(tools);
            const products = productsFromTools(tools);
            const carts = cartsFromTools(tools);
            const orders = ordersFromTools(tools);
            if (!text && captions.length === 0 && products.length === 0 && carts.length === 0 && orders.length === 0) {
              return null;
            }
            const isUser = message.role === "user";
            const isLatestAssistant = !isUser && index === messages.length - 1;

            return (
              <div
                className={cn("flex max-w-2xl flex-col gap-1.5", isUser && "ml-auto w-full")}
                key={message.id}
                ref={isLatestAssistant ? lastAssistantRef : undefined}
              >
                <p className={cn("store-label text-graphite", isUser && "text-right")}>
                  {isUser ? "คุณ" : "ร้านค้า"}
                </p>
                <div
                  className={cn(
                    isUser
                      ? "ml-8 bg-blueprint px-4 py-3 text-paper"
                      : "mr-8 border border-ink/20 border-t-2 border-t-ink bg-paper px-4 py-3 text-ink",
                  )}
                >
                  {captions.length > 0 ? (
                    <p className="mb-2 inline-block border border-ink/20 bg-chalk px-2 py-0.5 text-sm font-medium text-soot">
                      {captions.join(" · ")}
                    </p>
                  ) : null}
                  {text ? <ChatMarkdown text={text} /> : null}
                </div>
                {products.length > 0 ? (
                  <div className="mr-8 grid gap-2">
                    {products.map((product) => (
                      <ChatProductCard key={product.id} product={product} />
                    ))}
                  </div>
                ) : null}
                {carts.map((cart, cartIndex) => (
                  <div className="mr-8" key={`cart-${message.id}-${cartIndex}`}>
                    <ChatCartCard cart={cart} />
                  </div>
                ))}
                {orders.map((order) => (
                  <div className="mr-8" key={order.orderId}>
                    <ChatOrderCard order={order} />
                  </div>
                ))}
              </div>
            );
          })
        )}
        {busy ? (
          <div className="flex max-w-2xl flex-col gap-1.5" role="status">
            <p className="store-label text-graphite">ร้านค้า</p>
            <div className="mr-8 flex items-center gap-3 border border-ink/20 border-t-2 border-t-ink bg-paper px-4 py-3">
              <span aria-hidden className="flex items-center gap-1">
                <span className="chat-dot" />
                <span className="chat-dot" />
                <span className="chat-dot" />
              </span>
              <span className="text-sm font-medium text-soot">กำลังพิมพ์...</span>
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {error ? (
        <p
          className="shrink-0 border-t border-destructive bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
          role="alert"
        >
          {error.message}
        </p>
      ) : null}

      <form className="shrink-0 border-t-2 border-ink bg-paper px-3 py-2.5 sm:px-4 sm:py-3" onSubmit={onSubmit}>
        <div className="flex items-center gap-2">
          <Input
            aria-label="Message"
            className="h-11 min-h-11 flex-1 rounded-none border border-ink bg-chalk px-3 text-base text-ink shadow-none placeholder:text-graphite placeholder:opacity-100 focus-visible:border-blueprint focus-visible:ring-0 md:text-sm dark:bg-chalk dark:disabled:bg-paper"
            disabled={!liveTurnsEnabled || busy}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={
              liveTurnsEnabled
                ? "พิมพ์ข้อความ (ไทย หรือ English)"
                : "ยังตั้งค่าโมเดลไม่ครบ จึงส่งข้อความไม่ได้"
            }
            value={draft}
          />
          <Button
            className="shrink-0 px-3 sm:px-5"
            disabled={!liveTurnsEnabled || busy || draft.trim().length === 0}
            size="store"
            type="submit"
            variant="store"
          >
            ส่ง / Send
          </Button>
        </div>
      </form>
    </div>
  );
}
