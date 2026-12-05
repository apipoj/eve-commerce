import { Check } from "lucide-react";
import { tr, type Locale } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";

const steps = [
  { id: "cart", th: "ตะกร้า", en: "Cart" },
  { id: "pay", th: "ชำระเงินทดลอง", en: "Demo payment" },
  { id: "receipt", th: "ใบเสร็จ", en: "Receipt" },
] as const;

export type CheckoutStep = (typeof steps)[number]["id"];

/** Three-step header for cart, demo payment and receipt. The current step carries aria-current="step". */
export function CheckoutSteps({ current, locale }: { current: CheckoutStep; locale: Locale }) {
  const currentIndex = steps.findIndex((step) => step.id === current);
  return (
    <nav aria-label={tr(locale, "ขั้นตอนการสั่งซื้อทดลอง", "Demo checkout steps")} className="mb-5">
      <ol className="grid grid-cols-3 border border-ink/20 bg-chalk">
        {steps.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;
          return (
            <li
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-center gap-1.5 border-ink/20 px-2 py-2 text-center text-sm font-medium [&:not(:first-child)]:border-l",
                active && "bg-ink text-paper",
                done && "text-ink",
                !active && !done && "text-graphite",
              )}
              key={step.id}
            >
              {done ? <Check aria-hidden className="size-4 shrink-0 text-success" /> : null}
              <span>{tr(locale, step.th, step.en)}</span>
              {done ? <span className="sr-only">{tr(locale, "(เสร็จแล้ว)", "(done)")}</span> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
