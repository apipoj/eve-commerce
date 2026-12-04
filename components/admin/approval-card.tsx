"use client";
import type { Interaction } from "eve/events";
import { Button } from "@/components/ui/button";
import { approvalChanges, ownerApprovalPrompt } from "@/lib/admin/approval-copy";
export function OwnerApprovalCard({ interaction, disabled, onRespond, locale = "th" }: { interaction: Interaction; disabled: boolean; onRespond: (optionId: string) => void; locale?: "th" | "en"; }) {
  const en = locale === "en";
  const name = interaction.call?.name ?? "";
  const changes = approvalChanges(name, interaction.call?.input, locale);
  // The server prompt is Thai; English builds the same sentence from the tool input.
  const prompt = en && changes.length ? ownerApprovalPrompt(name as never, interaction.call?.input as never, locale) : interaction.request.prompt;
  const outcome = interaction.outcome;
  const ended = interaction.status === "settled";
  const label = outcome === "accepted" ? (en ? "Approved" : "อนุมัติแล้ว") : outcome === "declined" ? (en ? "Not approved" : "ไม่อนุมัติ") : outcome === "withdrawn" || outcome === "interrupted" || outcome === "abandoned" ? (en ? "Cancelled" : "ยกเลิกแล้ว") : (en ? "This request has ended" : "คำขอนี้จบแล้ว");
  return <section aria-label={en ? "Approval request" : "คำขออนุมัติ"} className="min-w-0 border border-blueprint/50 border-t-2 border-t-blueprint bg-chalk p-4">
    <h3 className="font-display text-lg font-bold">{ended ? (en ? "Approval result" : "ผลการอนุมัติ") : (en ? "Review before approving" : "ตรวจข้อมูลก่อนอนุมัติ")}</h3>
    <p className="mt-2 break-words text-sm leading-relaxed">{prompt}</p>
    {changes.length ? <div className="mt-3 space-y-3">{changes.map((change, i) => <dl className="border-t border-dashed border-ink/20 pt-2 text-sm" key={i}>
      <dt className="font-semibold">{change.label}</dt>
      <dd className="mt-1 grid grid-cols-[3rem_1fr] gap-2">
        <span className="text-graphite">{en ? "Before" : "ก่อน"}</span>
        <span className="min-w-0 break-words">{change.before}</span>
      </dd>
      <dd className="mt-1 grid grid-cols-[3rem_1fr] gap-2">
        <span className="text-graphite">{en ? "After" : "หลัง"}</span>
        <span className="min-w-0 break-words font-medium">{change.after}</span>
      </dd>
    </dl>)}</div> : null}
    {!ended ? <div className="mt-4 flex flex-wrap gap-2">{interaction.request.options?.map((option) => {
      const approve = option.id === "approve";
      return <Button disabled={disabled} key={option.id} onClick={() => onRespond(option.id)} size="store" type="button" variant={approve ? "store" : "quiet"} className={approve ? "" : "rounded-none text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blueprint"}>{approve ? (en ? "Approve" : "อนุมัติ") : (en ? "Do not approve" : "ไม่อนุมัติ")}</Button>;
    })}</div> : null}
    {ended ? <p className="mt-3 text-sm font-medium text-blueprint" role="status">{label}</p> : null}
  </section>;
}
