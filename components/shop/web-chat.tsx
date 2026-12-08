"use client";

import { useEveAgent } from "eve/react";
import { calls } from "eve/events";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMarkdown } from "@/components/shop/chat-markdown";
import {
  ChatCartCard,
  ChatCartDock,
  ChatComparisonCard,
  ChatOrderCard,
  ChatProductCard,
  ChatShortlistCard,
} from "@/components/shop/chat-cards";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { readGuestCart } from "@/app/shop/actions";
import { cartUnitCount } from "@/lib/commerce/cart-count";
import { chatErrorCopy } from "@/lib/storefront/error-copy";
import { cn } from "@/lib/class-names";
import { shopperProductClientContext } from "@/lib/chat/product-context";
import { mergeClientContext } from "@/lib/chat/language-context";
import { tr, type Locale } from "@/lib/i18n/locale";
import {
  cartFromUnknown,
  cartsFromTools,
  isCartRefreshCall,
  ordersFromTools,
  productPresentationFromTools,
  uniqueToolCaptions,
  type ChatCartSummary,
  type ToolPartView,
} from "@/lib/chat/tool-cards";

const SUGGESTED_PROMPTS = [
  {
    th: "มีผ้าขนหนูในแคตตาล็อกไหม ราคาเท่าไหร่",
    en: "Do you have a bath towel, and what is the price?",
  },
  {
    th: "เทียบผ้าขนหนูกับผ้าปูที่นอนให้หน่อย",
    en: "Compare the bath towel and the bed sheet.",
  },
  {
    th: "ใส่ผ้าขนหนูอาบน้ำฝ้ายในตะกร้าหนึ่งผืน",
    en: "Add one cotton bath towel to my cart.",
  },
  {
    th: "สร้างออเดอร์ทดลอง ส่งที่ 123 ถนนสุขุมวิท กรุงเทพฯ 10110 แล้วขอลิงก์ชำระเงิน",
    en: "Place a demo order to 123 Sukhumvit Rd, Bangkok 10110 and send the payment link.",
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
  initialCart,
  liveTurnsEnabled,
  locale,
  modelLine,
  product,
}: {
  className?: string;
  initialCart?: ChatCartSummary;
  liveTurnsEnabled: boolean;
  locale: Locale;
  modelLine?: string;
  product?: { id: string; th: string; en: string };
}) {
  const productContextRef = useRef(product);
  const contextDismissedRef = useRef(false);
  const { error, messages, newSession, resume, send, status, view } = useEveAgent({
    prewarm: false,
    prepareSend: (input) => {
      const viewed = contextDismissedRef.current ? undefined : productContextRef.current;
      return {
        ...input,
        // The page language rides on every turn, so the reply language never depends on what was typed.
        clientContext: mergeClientContext(
          input.clientContext,
          locale,
          viewed ? shopperProductClientContext({ id: viewed.id, nameTh: viewed.th, nameEn: viewed.en }) : undefined,
        ),
      };
    },
  });
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [contextDismissed, setContextDismissed] = useState(false);
  const [failedSend, setFailedSend] = useState<{ text: string; error: unknown } | null>(null);
  const [cart, setCart] = useState<ChatCartSummary | undefined>(initialCart);
  const [cartRefreshFailed, setCartRefreshFailed] = useState(false);
  const cartSyncRef = useRef({ active: true, sequence: 0, seen: new Set<string>() });
  const lastAssistantRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = pending || status === "busy" || status === "resuming";

  const context = contextDismissed ? undefined : product;
  useEffect(() => {
    productContextRef.current = context;
    contextDismissedRef.current = contextDismissed;
  }, [context, contextDismissed]);
  const language = locale;
  const prompts: string[] = SUGGESTED_PROMPTS.map((prompt) => prompt[language]);
  if (context) {
    prompts[0] = language === "th"
      ? `ขอราคาและจำนวนคงเหลือของ${context.th}`
      : `What is the price and stock for ${context.en}?`;
    prompts[1] = language === "th"
      ? `เทียบ${context.th}กับสินค้าที่คล้ายกันให้หน่อย`
      : `Compare ${context.en} with a similar product.`;
  }
  const errorMessage = !liveTurnsEnabled
    ? chatErrorCopy("unconfigured", locale)
    : failedSend || error
      ? chatErrorCopy(failedSend ? failedSend.error : error, locale)
      : null;

  useEffect(() => {
    const sync = cartSyncRef.current;
    sync.active = true;
    return () => {
      sync.active = false;
      sync.sequence += 1;
      sync.seen.clear();
    };
  }, []);

  // Tool outputs and server-action results can each hold an older cart snapshot.
  const refreshCart = useCallback(async () => {
    const sync = cartSyncRef.current;
    if (!sync.active) return;
    const request = ++sync.sequence;
    setCartRefreshFailed(false);
    try {
      const nextCart = cartFromUnknown(await readGuestCart());
      if (request !== sync.sequence) return;
      if (!nextCart) {
        setCartRefreshFailed(true);
        return;
      }
      setCart(nextCart.items.length > 0 ? nextCart : undefined);
      window.dispatchEvent(new CustomEvent("eve-commerce:cart", {
        detail: { count: cartUnitCount(nextCart.items) },
      }));
    } catch {
      if (request === sync.sequence) setCartRefreshFailed(true);
    }
  }, []);

  useEffect(() => {
    const seen = cartSyncRef.current.seen;
    let needsRefresh = false;
    for (const call of calls(view, { kind: "tool" })) {
      if (seen.has(call.callId) || !isCartRefreshCall(call)) continue;
      seen.add(call.callId);
      needsRefresh = true;
    }
    if (needsRefresh) void refreshCart();
  }, [refreshCart, view]);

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
    setFailedSend(null);
    try {
      await send(text);
    } catch (error) {
      setFailedSend({ text, error });
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await sendText(draft.trim());
  }

  async function retryChat() {
    if (!liveTurnsEnabled) {
      window.location.reload();
    } else if (failedSend) {
      await sendText(failedSend.text);
    } else {
      setPending(true);
      try {
        await resume();
      } catch {
        // The session reports resume failures through its error state.
      } finally {
        setPending(false);
      }
    }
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
            {tr(locale, "แชทเว็บ", "Web chat")}
          </h1>
          <DemoStamp
            compact
            label={tr(locale, "ทดลองสั่งซื้อเท่านั้น", "Demo orders only")}
            shortLabel={tr(locale, "ทดลอง", "Demo")}
          />
          <span className="hidden truncate text-sm text-soot md:inline">
            {tr(locale, "ผู้ช่วยร้านค้า", "Shop assistant")}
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
            disabled={busy}
            onClick={() => {
              setFailedSend(null);
              cartSyncRef.current.seen.clear();
              newSession();
            }}
            size="none"
            type="button"
            variant="plain"
          >
            <RotateCcw aria-hidden className="size-4" />
            <span>{tr(locale, "เริ่มใหม่", "Start over")}</span>
          </Button>
        ) : null}
      </div>

      <div
        aria-label={tr(locale, "ประวัติการสนทนา", "Conversation history")}
        aria-relevant="additions text"
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4 sm:px-5"
        role="log"
      >
        {context ? (
          <div className="flex shrink-0 items-center justify-between gap-2 self-start border border-ink/30 bg-chalk pl-3 text-sm">
            <span className="font-semibold text-ink" lang={language}>{context[language]}</span>
            <Button
              aria-label={tr(locale, "เอาสินค้าออกจากคำถามแนะนำ", "Remove the product from suggested questions")}
              className="size-11 border-0"
              onClick={() => setContextDismissed(true)}
              size="none"
              type="button"
              variant="store-outline"
            >
              <X aria-hidden className="size-4" />
            </Button>
          </div>
        ) : null}
        {messages.length === 0 ? (
          <div className="sm:my-auto">
            <h2 className="font-display text-xl leading-snug font-bold text-ink sm:text-2xl">
              {tr(locale, "เริ่มจากคำถามสั้นๆ", "Start with a short question")}
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {prompts.map((prompt) => (
                <li className="flex" key={prompt}>
                  <Button
                    className="h-full w-full items-start justify-start"
                    disabled={!liveTurnsEnabled || busy}
                    lang={language}
                    onClick={() => void sendText(prompt)}
                    size="prompt"
                    type="button"
                    variant="store-prompt"
                  >
                    {prompt}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          messages.map((message, index) => {
            const text = messageText(message.parts);
            const tools = toolPartsOf(message.parts);
            const captions = uniqueToolCaptions(tools, locale);
            const previousUserMessage = [...messages.slice(0, index)].reverse().find((item) => item.role === "user");
            const userPrompt = previousUserMessage ? messageText(previousUserMessage.parts) : undefined;
            const presentation = productPresentationFromTools(tools, userPrompt);
            const carts = cartsFromTools(tools);
            const orders = ordersFromTools(tools);
            if (!text && captions.length === 0 && presentation.mode === "none" && carts.length === 0 && orders.length === 0) {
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
                  {isUser ? tr(locale, "คุณ", "You") : tr(locale, "ร้านค้า", "Store")}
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
                  {text ? <ChatMarkdown locale={locale} text={text} /> : null}
                </div>
                {presentation.mode === "compare" ? (
                  <div className="mr-8">
                    <ChatComparisonCard
                      cart={cart}
                      locale={locale}
                      onCartChange={refreshCart}
                      products={presentation.products}
                    />
                  </div>
                ) : presentation.mode === "shortlist" ? (
                  <div className="mr-8">
                    <ChatShortlistCard
                      cart={cart}
                      locale={locale}
                      onCartChange={refreshCart}
                      products={presentation.products}
                    />
                  </div>
                ) : presentation.mode === "single" && presentation.products[0] ? (
                  <div className="mr-8">
                    <ChatProductCard
                      cart={cart}
                      locale={locale}
                      onCartChange={refreshCart}
                      product={presentation.products[0]}
                    />
                  </div>
                ) : null}
                {carts.map((cartSummary, cartIndex) => (
                  <div className="mr-8" key={`cart-${message.id}-${cartIndex}`}>
                    <ChatCartCard cart={cartSummary} locale={locale} />
                  </div>
                ))}
                {orders.map((order) => (
                  <div className="mr-8" key={order.orderId}>
                    <ChatOrderCard locale={locale} order={order} />
                  </div>
                ))}
              </div>
            );
          })
        )}
        {busy ? (
          <div className="flex max-w-2xl flex-col gap-1.5" role="status">
            <p className="store-label text-graphite">{tr(locale, "ร้านค้า", "Store")}</p>
            <div className="mr-8 flex items-center gap-3 border border-ink/20 border-t-2 border-t-ink bg-paper px-4 py-3">
              <span aria-hidden className="flex items-center gap-1">
                <span className="chat-dot" />
                <span className="chat-dot" />
                <span className="chat-dot" />
              </span>
              <span className="text-sm font-medium text-soot">{tr(locale, "กำลังพิมพ์...", "Typing...")}</span>
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {errorMessage ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-destructive bg-destructive-subtle px-3 py-2 text-sm text-destructive">
          <p role="alert">{errorMessage}</p>
          <Button
            className="shrink-0 px-2"
            disabled={busy}
            onClick={() => void retryChat()}
            size="store"
            type="button"
            variant="store-outline"
          >
            {failedSend ? tr(locale, "ส่งอีกครั้ง", "Send again") : tr(locale, "เชื่อมต่ออีกครั้ง", "Reconnect")}
          </Button>
        </div>
      ) : null}

      {cartRefreshFailed ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-ink/20 bg-paper px-3 py-2">
          <p className="text-sm text-destructive" role="status">
            {tr(locale, "โหลดตะกร้าล่าสุดไม่สำเร็จ", "Could not refresh your cart.")}
          </p>
          <Button onClick={() => void refreshCart()} size="store" type="button" variant="store-outline">
            {tr(locale, "ลองอีกครั้ง", "Retry")}
          </Button>
        </div>
      ) : null}
      {cart ? <ChatCartDock cart={cart} locale={locale} /> : null}

      <form className="shrink-0 border-t-2 border-ink bg-paper px-3 py-2.5 sm:px-4 sm:py-3" onSubmit={onSubmit}>
        <div className="flex items-center gap-2">
          <Input
            // Recorder selector (PRODUCT.md): the label stays "Message" on Thai and English pages.
            aria-label="Message"
            className="h-11 min-h-11 flex-1 rounded-none border border-ink bg-chalk px-3 text-base text-ink shadow-none placeholder:text-graphite placeholder:opacity-100 focus-visible:border-blueprint focus-visible:ring-0 md:text-sm dark:bg-chalk dark:disabled:bg-paper"
            disabled={!liveTurnsEnabled}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={tr(locale, "พิมพ์ข้อความ", "Type a message")}
            readOnly={busy}
            value={draft}
          />
          <Button
            className="shrink-0 px-3 sm:px-5 disabled:border-dashed disabled:border-ink/45 disabled:bg-chalk disabled:text-graphite disabled:opacity-100"
            disabled={!liveTurnsEnabled || busy || draft.trim().length === 0}
            size="store"
            type="submit"
            variant="store"
          >
            {tr(locale, "ส่ง / Send", "Send")}
          </Button>
        </div>
      </form>
    </div>
  );
}
