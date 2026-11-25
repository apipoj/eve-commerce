"use client";

import { useEveAgent } from "eve/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMarkdown } from "@/components/shop/chat-markdown";
import { cn } from "@/lib/class-names";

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

export function WebChat({
  className,
  liveTurnsEnabled,
}: {
  className?: string;
  liveTurnsEnabled: boolean;
}) {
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
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden border border-rule bg-chalk",
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
        {messages.length === 0 ? (
          <p className="text-graphite">ทักมาเป็นภาษาไทยหรืออังกฤษได้ / Say hello in Thai or English.</p>
        ) : (
          messages.map((message) => {
            const text = messageText(message.parts);
            const tools = message.parts.filter((part) => part.type === "tool");
            if (!text && tools.length === 0) return null;
            const isUser = message.role === "user";
            return (
              <div
                className={cn(
                  isUser
                    ? "ml-8 bg-ink px-4 py-3 text-paper"
                    : "mr-8 border border-rule bg-paper px-4 py-3 text-ink",
                )}
                key={message.id}
              >
                {tools.length > 0 ? (
                  <p className="label-mono mb-2 text-graphite">{uniqueToolLabels(tools).join(" · ")}</p>
                ) : null}
                {text ? <ChatMarkdown text={text} /> : null}
              </div>
            );
          })
        )}
      </div>
      {error ? (
        <p className="border-t border-rule px-4 py-3 text-sm text-hivis" role="alert">
          {error.message}
        </p>
      ) : null}
      <form className="flex items-end gap-2 border-t border-rule bg-paper p-3 sm:p-4" onSubmit={onSubmit}>
        <Input
          aria-label="Message"
          className="h-12 rounded-none border-0 border-b-2 border-ink bg-transparent px-1 shadow-none focus-visible:border-hivis focus-visible:ring-0"
          disabled={!liveTurnsEnabled || busy}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            liveTurnsEnabled
              ? "พิมพ์ข้อความ / Type a message"
              : "Needs ANTHROPIC_API_KEY or AI_GATEWAY_API_KEY / Vercel OIDC"
          }
          value={draft}
        />
        <Button disabled={!liveTurnsEnabled || busy || draft.trim().length === 0} size="store" type="submit" variant="store">
          ส่ง / Send
        </Button>
      </form>
    </div>
  );
}
