"use client";

import { useEveAgent } from "eve/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMarkdown } from "@/components/shop/chat-markdown";
import { ChatCartCard, ChatOrderCard, ChatProductCard } from "@/components/shop/chat-cards";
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
    th: "สร้างออเดอร์ทดลอง แล้วขอลิงก์ชำระเงิน",
    en: "Place a demo order and send the pay link.",
    send: "สร้างออเดอร์ทดลอง ส่งที่ 123 Sukhumvit Road, Khlong Toei, Bangkok 10110 แล้วขอลิงก์ชำระเงิน",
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
  const endRef = useRef<HTMLDivElement>(null);
  const busy = pending || status === "busy" || status === "resuming";

  useEffect(() => {
    if (messages.length === 0 && !busy) return;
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
        "desk-grid relative flex min-h-0 flex-1 flex-col overflow-hidden border border-rule",
        className,
      )}
    >
      <span aria-hidden className="desk-crop-mark desk-crop-tl" />
      <span aria-hidden className="desk-crop-mark desk-crop-tr" />
      <span aria-hidden className="desk-crop-mark desk-crop-bl" />
      <span aria-hidden className="desk-crop-mark desk-crop-br" />

      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-rule bg-paper px-3 py-2.5 sm:px-4">
        <p className="label-mono flex items-center gap-2 text-graphite">
          <span className="inline-block size-1.5 bg-hivis" />
          <span>THREAD · LIVE</span>
          {modelLine ? <span className="hidden text-graphite md:inline">· {modelLine}</span> : null}
        </p>
        {messages.length > 0 ? (
          <Button
            onClick={() => newSession()}
            size="none"
            type="button"
            variant="plain"
            className="label-mono h-11 px-2 text-graphite hover:text-hivis"
          >
            เริ่มใหม่
          </Button>
        ) : null}
      </div>

      {setupNote}

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div>
            <p className="label-mono mb-2 text-hivis">EMPTY SHEET</p>
            <h2 className="font-display text-2xl leading-tight font-bold text-ink">เริ่มจากคำถามสั้นๆ</h2>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-graphite">
              พิมพ์ภาษาไทยหรืออังกฤษได้ ถามสินค้า ใส่ตะกร้า หรือสร้างออเดอร์ทดลองได้จากแชทนี้
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <li key={prompt.th}>
                  <Button
                    className="w-full"
                    disabled={!liveTurnsEnabled || busy}
                    onClick={() => void sendText(prompt.send)}
                    size="prompt"
                    type="button"
                    variant="store-prompt"
                  >
                    <span className="block text-ink">{prompt.th}</span>
                    <span className="block text-sm text-graphite">{prompt.en}</span>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          messages.map((message) => {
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
            return (
              <div className={cn("flex max-w-2xl flex-col gap-1.5", isUser && "ml-auto w-full")} key={message.id}>
                <p className={cn("label-mono text-graphite", isUser && "text-right")}>{isUser ? "YOU" : "SHOP"}</p>
                <div
                  className={cn(
                    isUser
                      ? "ml-8 bg-ink px-4 py-3 text-paper"
                      : "mr-8 border border-rule border-l-4 border-l-hivis bg-paper px-4 py-3 text-ink",
                  )}
                >
                  {captions.length > 0 ? (
                    <p className="label-mono mb-2 text-graphite">{captions.join(" · ")}</p>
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
                {carts.map((cart, index) => (
                  <div className="mr-8" key={`cart-${message.id}-${index}`}>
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
          <div className="flex max-w-2xl flex-col gap-1.5" aria-live="polite">
            <p className="label-mono text-graphite">SHOP</p>
            <div className="mr-8 flex items-center gap-3 border border-rule border-l-4 border-l-hivis bg-paper px-4 py-3">
              <span className="flex items-center gap-1">
                <span className="chat-dot" />
                <span className="chat-dot" />
                <span className="chat-dot" />
              </span>
              <span className="label-mono text-graphite">กำลังพิมพ์</span>
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {error ? (
        <p className="border-t border-rule bg-paper px-4 py-3 text-sm text-hivis" role="alert">
          {error.message}
        </p>
      ) : null}

      <form className="shrink-0 border-t-2 border-ink bg-paper px-3 py-3 sm:px-4" onSubmit={onSubmit}>
        <div className="mb-1 flex items-baseline justify-between gap-3">
          <p className="label-mono text-graphite">MESSAGE</p>
          <p className="label-mono hidden text-graphite sm:block">TH / EN</p>
        </div>
        <div className="flex items-end gap-2">
          <Input
            aria-label="Message"
            className="h-12 min-h-11 flex-1 rounded-none border-0 border-b-2 border-ink bg-transparent px-1 shadow-none focus-visible:border-hivis focus-visible:ring-0"
            disabled={!liveTurnsEnabled || busy}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={
              liveTurnsEnabled
                ? "พิมพ์ภาษาไทยหรืออังกฤษ / Type in Thai or English"
                : "ยังตั้งค่าโมเดลไม่ครบ จึงส่งข้อความไม่ได้"
            }
            value={draft}
          />
          <Button disabled={!liveTurnsEnabled || busy || draft.trim().length === 0} size="store" type="submit" variant="store">
            ส่ง / Send
          </Button>
        </div>
      </form>
    </div>
  );
}
