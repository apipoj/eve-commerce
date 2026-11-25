"use client";

import { useEveAgent } from "eve/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMarkdown } from "@/components/shop/chat-markdown";

function messageText(parts: readonly { type: string; text?: string }[]) {
  return parts
    .flatMap((part) => (part.type === "text" && part.text ? [part.text] : []))
    .join("\n")
    .trim();
}

function uniqueToolLabels(tools: readonly { type: string; label?: string; name?: string }[]) {
  const labels: string[] = [];
  const seen = new Set<string>();
  for (const part of tools) {
    const label = part.type === "tool" ? part.label || part.name || "" : "";
    if (!label || seen.has(label)) continue;
    seen.add(label);
    labels.push(label);
  }
  return labels;
}

export function WebChat({ liveTurnsEnabled }: { liveTurnsEnabled: boolean }) {
  const { error, messages, send, status } = useEveAgent({ prewarm: false });
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const busy = pending || status === "busy" || status === "resuming";

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy || !liveTurnsEnabled) return;
    setDraft("");
    setPending(true);
    try {
      await send(text);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-[28rem] flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="type-body text-muted-foreground">
            ทักมาเป็นภาษาไทยหรืออังกฤษได้ / Say hello in Thai or English.
          </p>
        ) : (
          messages.map((message) => {
            const text = messageText(message.parts);
            const tools = message.parts.filter((part) => part.type === "tool");
            if (!text && tools.length === 0) return null;
            return (
              <div
                className={
                  message.role === "user"
                    ? "ml-8 rounded-lg bg-primary px-3 py-2 text-primary-foreground"
                    : "mr-8 rounded-lg bg-muted px-3 py-2"
                }
                key={message.id}
              >
                {tools.length > 0 ? (
                  <p className="type-caption text-muted-foreground">
                    {uniqueToolLabels(tools).join(" · ")}
                  </p>
                ) : null}
                {text ? <ChatMarkdown text={text} /> : null}
              </div>
            );
          })
        )}
      </div>
      {error ? (
        <p className="border-t border-border px-4 py-2 type-caption text-destructive" role="alert">
          {error.message}
        </p>
      ) : null}
      <form className="flex gap-2 border-t border-border p-3" onSubmit={onSubmit}>
        <Input
          aria-label="Message"
          disabled={!liveTurnsEnabled || busy}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            liveTurnsEnabled
              ? "พิมพ์ข้อความ / Type a message"
              : "Needs ANTHROPIC_API_KEY or AI_GATEWAY_API_KEY / Vercel OIDC"
          }
          value={draft}
        />
        <Button disabled={!liveTurnsEnabled || busy || draft.trim().length === 0} type="submit">
          ส่ง / Send
        </Button>
      </form>
    </div>
  );
}
