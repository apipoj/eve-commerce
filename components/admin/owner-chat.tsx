"use client";
import { useEveAgent } from "eve/react";
import type { ClientSessionState } from "eve/client";
import { interactions } from "eve/events";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMarkdown } from "@/components/shop/chat-markdown";
import { OwnerApprovalCard } from "./approval-card";
import { OWNER_CHAT_STORAGE_PREFIX } from "./sign-out";
import { cn } from "@/lib/class-names";

const prompts = [
  { th: "สินค้าตัวไหนใกล้หมด", en: "Which products are low in stock?" },
  { th: "ยอดขายวันนี้เท่าไหร่", en: "What are today's sales?" },
  { th: "ลดราคาผ้าขนหนูอาบน้ำฝ้าย 10%", en: "Discount the cotton bath towel by 10%." },
  { th: "ออเดอร์ไหนยังไม่ชำระ", en: "Which orders are unpaid?" },
];
const savedSessionSchema = z.object({ sessionId: z.string().min(1), streamIndex: z.number().int().nonnegative(), inbox: z.string().optional() }).loose();
function readSaved(key: string): ClientSessionState | undefined {
  try {
    const raw = sessionStorage.getItem(key);
    const parsed = raw ? savedSessionSchema.safeParse(JSON.parse(raw)) : null;
    // Replay from the beginning because we store a cursor without the event prefix.
    return parsed?.success ? { ...parsed.data, streamIndex: 0 } : undefined;
  } catch { return undefined; }
}
export function OwnerChat({ userId, liveTurnsEnabled }: { userId: string; liveTurnsEnabled: boolean; }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <div className="space-y-4 border border-ink/25 bg-chalk p-4" role="status">
    <p className="text-sm">กำลังเปิดผู้ช่วยร้าน...</p>
    <Skeleton className="h-16 rounded-none" />
    <Skeleton className="h-32 rounded-none" />
  </div>;
  return <OwnerChatSession liveTurnsEnabled={liveTurnsEnabled} storageKey={`${OWNER_CHAT_STORAGE_PREFIX}${userId}`} />;
}
function OwnerChatSession({ storageKey, liveTurnsEnabled }: { storageKey: string; liveTurnsEnabled: boolean; }) {
  const router = useRouter();
  const [saved] = useState(() => readSaved(storageKey));
  const agent = useEveAgent({
    headers: { "x-eve-surface": "admin" }, prewarm: false,
    initialSession: saved, resume: Boolean(saved),
    onFinish: () => router.refresh(),
  });
  const [draft, setDraft] = useState("");
  const [language, setLanguage] = useState<"th" | "en">("th");
  const clientContext = language === "th"
    ? "ภาษาที่เลือก: ไทย กรุณาตอบเป็นภาษาไทย / Selected language: Thai. Reply in Thai."
    : "ภาษาที่เลือก: อังกฤษ กรุณาตอบเป็นภาษาอังกฤษ / Selected language: English. Reply in English.";
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = pending || agent.status === "busy" || agent.status === "resuming";
  const otherPrompts = interactions(agent.view).filter((i) => i.request.kind !== "approval" && i.status === "open");
  const approvals = interactions(agent.view).filter((i) => i.request.kind === "approval");
  useEffect(() => {
    try {
      if (agent.session) sessionStorage.setItem(storageKey, JSON.stringify(agent.session));
      else sessionStorage.removeItem(storageKey);
    } catch { /* Chat still works when browser storage is unavailable. */ }
  }, [agent.session, storageKey]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [agent.messages, approvals.length]);
  async function send(text: string) {
    if (!text.trim() || busy || !liveTurnsEnabled) return;
    setPending(true); setFailure(false);
    try { await agent.send(text, { clientContext }); setDraft(""); } catch { setFailure(true); }
    finally { setPending(false); }
  }
  async function respond(interactionId: string, optionId: string) {
    if (agent.status === "resuming" || pending) return;
    setPending(true); setFailure(false);
    try { await agent.respond([{ interactionId, optionId }], { clientContext }); } catch { setFailure(true); }
    finally { setPending(false); }
  }
  async function submit(event: FormEvent) { event.preventDefault(); await send(draft); }
  return <section aria-label="ผู้ช่วยร้าน" className="desk-grid flex h-[calc(100dvh-12rem)] min-h-96 flex-col border border-ink/25 bg-chalk lg:sticky lg:top-4 lg:h-[calc(100dvh-7rem)]">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/20 bg-paper p-3">
      <h2 className="font-display text-xl font-bold">ผู้ช่วยร้าน</h2>
      <div className="flex gap-1">{(["th", "en"] as const).map((lang) => <Button aria-pressed={language === lang} className="px-3" key={lang} onClick={() => setLanguage(lang)} size="store" type="button" variant={language === lang ? "store" : "store-outline"}>{lang.toUpperCase()}</Button>)}<Button className="px-3" disabled={busy} onClick={() => { agent.newSession(); setFailure(false); }} size="store" type="button" variant="store-outline">เริ่มใหม่</Button>
      </div>
    </header>
    <div aria-label="ประวัติผู้ช่วยร้าน" aria-relevant="additions text" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3" role="log">
      {!agent.messages.length ? <div>
        <p className="text-base text-soot">ถามเรื่องร้าน หรือขอแก้ข้อมูล ผู้ช่วยจะให้ตรวจและอนุมัติก่อนบันทึกทุกครั้ง</p>
        <ul className="mt-4 grid gap-2">{prompts.map((p) => <li key={p.en}>
          <Button className="w-full" disabled={busy || !liveTurnsEnabled} lang={language} onClick={() => void send(p[language])} size="prompt" type="button" variant="store-prompt">{p[language]}</Button>
        </li>)}</ul>
      </div> : null}
      {agent.messages.map((message) => {
        const text = message.parts.flatMap((p) => p.type === "text" ? [p.text] : []).join("\n").trim();
        if (!text) return null;
        return <div className={cn("min-w-0", message.role === "user" ? "ml-6 bg-blueprint p-3 text-paper" : "mr-4 border border-ink/20 border-t-2 border-t-ink bg-paper p-3")} key={message.id}>
          <p className="mb-1 text-sm font-semibold">{message.role === "user" ? "คุณ" : "ผู้ช่วยร้าน"}</p>
          <ChatMarkdown text={text} />
        </div>;
      })}
      {approvals.map((interaction) => <OwnerApprovalCard disabled={agent.status === "resuming" || pending || interaction.answer !== undefined} interaction={interaction} key={interaction.interactionId} onRespond={(optionId) => void respond(interaction.interactionId, optionId)} />)}
      {otherPrompts.map((item) => <section className="border border-blueprint/40 bg-chalk p-3" key={item.interactionId}>
        <p className="text-base">{item.request.prompt}</p>
        <div className="mt-3 flex flex-wrap gap-2">{item.request.options?.map((option) => <Button disabled={agent.status === "resuming" || pending || item.answer !== undefined} key={option.id} onClick={() => void respond(item.interactionId, option.id)} size="store" type="button" variant="store-outline">{option.label}</Button>)}</div>
      </section>)}
      {busy ? <div className="space-y-2" role="status">
        <p className="text-sm text-graphite">กำลังอ่านข้อมูลร้าน...</p>
        <Skeleton className="h-12 rounded-none" />
      </div> : null}
      <div ref={endRef} />
    </div>
    {!liveTurnsEnabled ? <p className="border-t border-ink/20 p-3 text-sm text-soot" role="status">ยังไม่ได้ตั้งค่าผู้ช่วยแชท / Live chat is not configured.</p> : null}
    {failure || agent.error ? <div className="border-t border-destructive p-3 text-sm text-destructive">
      <p role="alert">เชื่อมต่อผู้ช่วยไม่ได้ กรุณาลองอีกครั้ง / Chat connection failed.</p>
      <Button className="mt-2" disabled={busy} onClick={async () => { setFailure(false); try { await agent.resume(); } catch { setFailure(true); } }} size="store" type="button" variant="store-outline">เชื่อมต่ออีกครั้ง</Button>
    </div> : null}
    <form className="flex gap-2 border-t-2 border-ink bg-paper p-3" onSubmit={submit}>
      <Input aria-label="ข้อความถึงผู้ช่วยร้าน / Owner message" className="h-11 min-w-0 flex-1 rounded-none border-ink bg-chalk text-base" disabled={!liveTurnsEnabled} maxLength={4000} onChange={(e) => setDraft(e.target.value)} placeholder="ถามผู้ช่วยร้าน" readOnly={busy} value={draft} />
      <Button className="px-3" disabled={busy || !draft.trim() || !liveTurnsEnabled} size="store" type="submit" variant="store">ส่ง / Send</Button>
    </form>
  </section>;
}
