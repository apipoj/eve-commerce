import { Banknote, Package, AlertTriangle, ClipboardList } from "lucide-react";
import { AdminWorkspace } from "@/components/admin/admin-workspace";
import { createDashboard } from "@/lib/admin/dashboard";
import { requirePageOwner } from "@/lib/admin/authz";
import { db } from "@/lib/db";
import { formatThb } from "@/lib/catalog/money";
import { formatShopDateTimeFor } from "@/lib/commerce/shop-time";
import { tr } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
import { liveGatewayConfigured } from "@/lib/environment/gateway";
import { ownerToolLabel, ownerToolLabels } from "@/lib/admin/approval-copy";
import type { OperationName } from "@/lib/admin/store-input";
import { auditChangeSummary, auditTargetLabel } from "@/lib/admin/audit-copy";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const owner = await requirePageOwner();
  const locale = await getLocale();
  const data = await createDashboard(db).overview();
  const stats = [
    { label: tr(locale, "ยอดขายวันนี้", "Sales today"), value: formatThb(Math.round(data.sales.revenueThb * 100)), note: tr(locale, "รับชำระแบบทดลองแล้ว", "Demo payments received"), icon: Banknote },
    { label: tr(locale, "ออเดอร์ชำระแล้ววันนี้", "Paid orders today"), value: String(data.sales.paidCount), note: tr(locale, "รวมรายการที่จัดส่งแล้ว", "Including fulfilled orders"), icon: Package },
    { label: tr(locale, "ยอดเฉลี่ยต่อออเดอร์", "Average order value"), value: formatThb(Math.round(data.sales.averageOrderThb * 100)), note: tr(locale, "เฉพาะออเดอร์ชำระแล้ว", "Paid orders only"), icon: ClipboardList },
    { label: tr(locale, "สินค้าใกล้หมด", "Low stock"), value: String(data.lowStock.length), note: tr(locale, "คงเหลือไม่เกิน 5 ชิ้น", "5 units or fewer left"), icon: AlertTriangle },
  ];
  return <AdminWorkspace liveTurnsEnabled={liveGatewayConfigured()} locale={locale} userId={owner.userId}>
    <h1 className="font-display text-2xl font-bold sm:text-3xl">{tr(locale, "ภาพรวมร้าน", "Store overview")}</h1>
    <p className="mt-2 text-sm text-graphite">{tr(locale, "วันนี้ตามเวลากรุงเทพฯ / Asia/Bangkok", "Today in Bangkok time (Asia/Bangkok)")}</p>
    <div className="mt-5 grid grid-cols-2 gap-3">{stats.map(({ label, value, note, icon: Icon }) => <article className="min-w-0 border border-ink/20 bg-chalk p-3 sm:p-4" key={label}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-medium">{label}</h2>
        <Icon aria-hidden className="size-5 shrink-0 text-blueprint" />
      </div>
      <p className="mt-3 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      <p className="mt-1 text-sm text-graphite">{note}</p>
    </article>)}</div>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">{tr(locale, "ออเดอร์ที่สร้างวันนี้", "Orders created today")}</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3">{([{ key: "new", label: tr(locale, "รอชำระ", "Awaiting payment") }, { key: "paid", label: tr(locale, "ชำระแล้ว", "Paid") }, { key: "fulfilled", label: tr(locale, "จัดส่งแล้ว (ทดลอง)", "Fulfilled (demo)") }, { key: "cancelled", label: tr(locale, "ยกเลิกแล้ว", "Cancelled") }] as const).map((s) => <div className="border-t border-dashed border-ink/20 pt-2" key={s.key}>
        <dt className="text-sm text-soot">{s.label}</dt>
        <dd className="mt-1 font-mono text-xl font-semibold">{data.sales.ordersByStatus[s.key]}</dd>
      </div>)}</dl>
    </section>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">{tr(locale, "สินค้าใกล้หมด", "Low stock")}</h2>{data.lowStock.length ? <ul className="mt-3 divide-y divide-dashed divide-ink/20">{data.lowStock.map((p) => <li className="flex items-start justify-between gap-3 py-3 text-sm" key={p.id}>
        <span>{tr(locale, p.nameTh, p.nameEn)}<span className="mt-1 block font-mono text-xs text-graphite">{p.sku}</span>
        </span>
        <span className="shrink-0 font-medium text-destructive">{tr(locale, `เหลือ ${p.stock} ชิ้น`, `${p.stock} left`)}</span>
      </li>)}</ul> : <p className="mt-3 text-sm text-soot">{tr(locale, "สินค้ามีเพียงพอ ยังไม่มีรายการใกล้หมด", "Stock is healthy. Nothing is running low.")}</p>}</section>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">{tr(locale, "สินค้าขายดีใน 30 วัน", "Best sellers in 30 days")}</h2>
      <p className="mt-1 text-sm text-graphite">{tr(locale, "เรียงตามจำนวนจากออเดอร์ชำระแล้ว", "Ranked by units from paid orders")}</p>{data.topProducts.length ? <ol className="mt-3 divide-y divide-dashed divide-ink/20">{data.topProducts.map((p) => <li className="flex justify-between gap-3 py-3 text-sm" key={`${p.productId}-${p.nameTh}`}>
        <span>{tr(locale, p.nameTh, p.nameEn ?? p.nameTh)}</span>
        <span className="shrink-0">{tr(locale, `${p.quantity} ชิ้น`, `${p.quantity} units`)}</span>
      </li>)}</ol> : <p className="mt-3 text-sm text-soot">{tr(locale, "ยังไม่มียอดขายทดลองในช่วงนี้", "No demo sales in this period yet.")}</p>}</section>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">{tr(locale, "การแก้ไขล่าสุด", "Recent changes")}</h2>{data.recentActions.length ? <ul className="mt-3 divide-y divide-dashed divide-ink/20">{data.recentActions.map((a) => <li className="py-3 text-sm" key={a.id}>
        <p>{ownerToolLabels[a.tool as OperationName] ? ownerToolLabel(a.tool as OperationName, locale) : tr(locale, "แก้ข้อมูลร้าน", "Store change")}<span className={a.status === "applied" ? "ml-2 font-medium text-success" : "ml-2 font-medium text-graphite"}>{a.status === "applied" ? tr(locale, "บันทึกแล้ว", "Saved") : tr(locale, "ไม่ได้บันทึก", "Not saved")}</span>
        </p>
        <p className="mt-1 break-words">{auditTargetLabel(a, locale)}</p>
        {auditChangeSummary(a, locale) ? <p className="mt-1 break-words">{auditChangeSummary(a, locale)}</p> : null}
        <p className="mt-1 text-graphite">{formatShopDateTimeFor(locale, a.createdAt)}</p>
      </li>)}</ul> : <p className="mt-3 text-sm text-soot">{tr(locale, "ยังไม่มีการแก้ไข ลองถามผู้ช่วยเรื่องสต็อกหรือราคา", "No changes yet. Ask the assistant about stock or prices.")}</p>}</section>
  </AdminWorkspace>;
}
