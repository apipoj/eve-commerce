"use client";
import type { CallState, Interaction } from "eve/events";
import { Button } from "@/components/ui/button";
import { approvalDiffDetails, ownerApprovalPrompt, ownerToolLabel, ownerToolLabels } from "@/lib/admin/approval-copy";
import type { OperationName } from "@/lib/admin/store-input";

type ApprovalPhase = "pending" | "applying" | "accepted" | "approved" | "declined" | "failed" | "cancelled" | "ended";

function resolveApprovalPhase({
  interaction,
  callState,
  callOutput,
  callError,
  submitting,
}: {
  interaction: Interaction;
  callState?: CallState;
  callOutput?: unknown;
  callError?: unknown;
  submitting?: boolean;
}): ApprovalPhase {
  const outcome = interaction.outcome;
  const settled = interaction.status === "settled";
  const output = callState === "completed" && callOutput && typeof callOutput === "object"
    ? callOutput as Record<string, unknown>
    : undefined;
  if (
    callState === "failed" || callError != null ||
    output?.applied === false || output?.ok === false || output?.error != null ||
    outcome === "failed" || outcome === "invalid" || outcome === "expired"
  ) {
    return "failed";
  }
  if (outcome === "declined" || callState === "rejected") {
    return "declined";
  }
  if (outcome === "withdrawn" || outcome === "interrupted" || outcome === "abandoned" || callState === "cancelled") {
    return "cancelled";
  }
  if (settled && outcome === "accepted") {
    if (callState === "completed" && output?.applied === true) return "approved";
    return !callState || callState === "completed" ? "accepted" : "applying";
  }
  if (settled) {
    return "ended";
  }
  if (submitting || interaction.answer !== undefined || callState === "running") {
    return "applying";
  }
  return "pending";
}

function errorMessageFromCall(callError: unknown): string | null {
  if (!callError || typeof callError !== "object") return null;
  if ("message" in callError && typeof callError.message === "string" && callError.message.trim()) {
    return callError.message.trim();
  }
  return null;
}

export function OwnerApprovalCard({
  interaction,
  disabled,
  onRespond,
  locale = "th",
  callState,
  callOutput,
  callError,
  submitting,
}: {
  interaction: Interaction;
  disabled: boolean;
  onRespond: (optionId: string) => void;
  locale?: "th" | "en";
  callState?: CallState;
  callOutput?: unknown;
  callError?: unknown;
  submitting?: boolean;
}) {
  const en = locale === "en";
  const name = interaction.call?.name ?? "";
  const phase = resolveApprovalPhase({ interaction, callState, callOutput, callError, submitting });
  const showProposal = phase === "pending" || phase === "applying";
  const diffs = phase === "approved"
    ? approvalDiffDetails(name, interaction.call?.input, locale, { output: callOutput })
    : showProposal ? approvalDiffDetails(name, interaction.call?.input, locale) : [];
  // The server prompt is Thai; English builds the same sentence from the tool input.
  const prompt = en && diffs.length
    ? ownerApprovalPrompt(name as never, interaction.call?.input as never, locale)
    : interaction.request.prompt;

  const operationLabel = name in ownerToolLabels
    ? ownerToolLabel(name as OperationName, locale)
    : en ? "Store change" : "แก้ข้อมูลร้าน";

  const statusBadge = {
    pending: {
      text: en ? "Pending approval" : "รออนุมัติ",
      classes: "border-ink bg-marker/30 text-ink",
    },
    applying: {
      text: en ? "Applying..." : "กำลังบันทึก...",
      classes: "border-blueprint bg-paper text-blueprint",
    },
    accepted: {
      text: en ? "Approved" : "อนุมัติแล้ว",
      classes: "border-blueprint bg-paper text-blueprint",
    },
    approved: {
      text: en ? "Approved" : "อนุมัติแล้ว",
      classes: "border-success bg-chalk text-success",
    },
    declined: {
      text: en ? "Not approved" : "ไม่อนุมัติ",
      classes: "border-ink/40 bg-paper text-soot",
    },
    failed: {
      text: interaction.outcome === "expired"
        ? (en ? "Expired" : "หมดเวลาอนุมัติ")
        : (en ? "Failed" : "บันทึกไม่สำเร็จ"),
      classes: "border-destructive bg-destructive-subtle text-destructive",
    },
    cancelled: {
      text: en ? "Cancelled" : "ยกเลิกแล้ว",
      classes: "border-ink/40 bg-paper text-soot",
    },
    ended: {
      text: en ? "This request has ended" : "คำขอนี้จบแล้ว",
      classes: "border-ink/40 bg-paper text-soot",
    },
  }[phase];

  const topRuleClass = phase === "approved"
    ? "border-success/60 border-t-success"
    : phase === "failed"
      ? "border-destructive/60 border-t-destructive"
      : phase === "declined" || phase === "cancelled" || phase === "ended"
        ? "border-ink/30 border-t-ink/50"
        : "border-blueprint/50 border-t-blueprint";

  const receiptNote = phase === "approved"
    ? diffs.length
      ? (en ? "Saved to store" : "บันทึกข้อมูลร้านแล้ว")
      : (en ? "Saved to store. Change details are unavailable." : "บันทึกข้อมูลร้านแล้ว แต่ไม่มีรายละเอียดการเปลี่ยนแปลง")
    : phase === "accepted"
      ? (en ? "Approval recorded. Store confirmation is unavailable." : "บันทึกการอนุมัติแล้ว ยังไม่ได้รับผลยืนยันจากร้าน")
      : phase === "declined"
        ? (en ? "No store changes saved" : "ไม่ได้แก้ไขข้อมูลร้าน")
        : phase === "failed"
          ? (errorMessageFromCall(callError) ?? (en ? "Could not confirm the store save. Re-read store data and try again." : "ยืนยันการบันทึกข้อมูลร้านไม่ได้ กรุณาอ่านข้อมูลร้านใหม่แล้วลองอีกครั้ง"))
          : phase === "cancelled"
            ? (en ? "Request was cancelled before saving" : "คำขอถูกยกเลิกก่อนบันทึก")
            : null;

  const isTerminal = !showProposal;
  const showActions = showProposal && interaction.status === "open";

  return (
    <section
      aria-label={en ? "Approval request" : "คำขออนุมัติ"}
      className={`chat-card-enter min-w-0 border border-t-2 bg-chalk transition-[border-color,background-color] duration-200 ${topRuleClass}`}
      data-approval-phase={phase}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/20 bg-paper px-4 py-2.5">
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold text-ink">
            {isTerminal
              ? (en ? "Approval receipt" : "ผลการอนุมัติ")
              : phase === "applying"
                ? (en ? "Applying change" : "กำลังบันทึกการแก้ไข")
                : (en ? "Review before approving" : "ตรวจข้อมูลก่อนอนุมัติ")}
          </h3>
          <p className="text-sm text-soot">{operationLabel}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 border px-2 py-0.5 text-sm font-semibold ${statusBadge.classes}`}
          role={isTerminal || phase === "applying" ? "status" : undefined}
        >
          {statusBadge.text}
        </span>
      </div>

      <div className="p-4">
        {showProposal ? <p className="break-words text-sm leading-relaxed text-soot">{prompt}</p> : null}

        {diffs.length ? (
          <div className="mt-3 space-y-2.5">
            {diffs.map((diff, i) => (
              <div className="border border-ink/20 bg-paper p-3" key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dashed border-ink/20 pb-2">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ink">{diff.target}</p>
                    <p className="text-sm font-medium text-graphite">{diff.field}</p>
                  </div>
                  {diff.delta ? (
                    <span className="shrink-0 border border-ink/25 bg-chalk px-2 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
                      {diff.delta}
                    </span>
                  ) : null}
                </div>

                <dl className="mt-2.5 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                  <div className="min-w-0 border border-ink/15 bg-chalk px-3 py-2">
                    <dt className="text-sm font-medium text-graphite">{en ? "Before" : "ก่อน"}</dt>
                    <dd className="mt-0.5 min-w-0 break-words font-mono text-base text-soot tabular-nums">
                      {diff.before}
                    </dd>
                  </div>
                  <div className="min-w-0 border border-ink/25 bg-chalk px-3 py-2">
                    <dt className="text-sm font-medium text-graphite">{en ? "After" : "หลัง"}</dt>
                    <dd className="mt-0.5 min-w-0 break-words font-mono text-base font-bold text-ink tabular-nums">
                      {diff.after}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        ) : null}

        {showActions ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {interaction.request.options?.map((option) => {
              const approve = option.id === "approve";
              return (
                <Button
                  className={approve ? "" : "rounded-none text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blueprint"}
                  disabled={disabled || phase === "applying"}
                  key={option.id}
                  onClick={() => onRespond(option.id)}
                  size="store"
                  type="button"
                  variant={approve ? "store" : "quiet"}
                >
                  {approve ? (en ? "Approve" : "อนุมัติ") : (en ? "Do not approve" : "ไม่อนุมัติ")}
                </Button>
              );
            })}
            {phase === "applying" ? (
              <span className="text-sm font-medium text-blueprint" role="status">
                {en ? "Waiting for store confirmation..." : "กำลังรอผลบันทึกจากร้าน..."}
              </span>
            ) : null}
          </div>
        ) : null}

        {isTerminal && receiptNote ? (
          <div
            className="approval-receipt-enter mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/20 pt-2.5 text-sm"
            role="status"
          >
            <p className={`font-medium ${phase === "approved" ? "text-success" : phase === "failed" ? "text-destructive" : "text-soot"}`}>
              {receiptNote}
            </p>
            <span className="font-mono text-xs text-graphite">
              {statusBadge.text}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
