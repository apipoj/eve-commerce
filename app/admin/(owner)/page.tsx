import { Banknote, Package, AlertTriangle, ClipboardList } from "lucide-react";
import { AdminWorkspace } from "@/components/admin/admin-workspace";
import { createDashboard } from "@/lib/admin/dashboard";
import { requirePageOwner } from "@/lib/admin/authz";
import { db } from "@/lib/db";
import { formatThb } from "@/lib/catalog/money";
import { formatShopDateTimeTh } from "@/lib/commerce/shop-time";
import { liveGatewayConfigured } from "@/lib/environment/gateway";
import { ownerToolLabels } from "@/lib/admin/approval-copy";
import type { OperationName } from "@/lib/admin/store-input";
import { auditChangeSummary, auditTargetLabel } from "@/lib/admin/audit-copy";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const owner = await requirePageOwner();
  const data = await createDashboard(db).overview();
  const stats = [
    { label: "ยอดขายวันนี้", value: formatThb(Math.round(data.sales.revenueThb * 100)), note: "รับชำระแบบทดลองแล้ว", icon: Banknote },
    { label: "ออเดอร์ชำระแล้ววันนี้", value: String(data.sales.paidCount), note: "รวมรายการที่จัดส่งแล้ว", icon: Package },
    { label: "ยอดเฉลี่ยต่อออเดอร์", value: formatThb(Math.round(data.sales.averageOrderThb * 100)), note: "เฉพาะออเดอร์ชำระแล้ว", icon: ClipboardList },
    { label: "สินค้าใกล้หมด", value: String(data.lowStock.length), note: "คงเหลือไม่เกิน 5 ชิ้น", icon: AlertTriangle },
  ];
  return <AdminWorkspace liveTurnsEnabled={liveGatewayConfigured()} userId={owner.userId}>
    <h1 className="font-display text-2xl font-bold sm:text-3xl">ภาพรวมร้าน</h1>
    <p className="mt-2 text-sm text-graphite">วันนี้ตามเวลากรุงเทพฯ / Asia/Bangkok</p>
    <div className="mt-5 grid grid-cols-2 gap-3">{stats.map(({ label, value, note, icon: Icon }) => <article className="min-w-0 border border-ink/20 bg-chalk p-3 sm:p-4" key={label}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-medium">{label}</h2>
        <Icon aria-hidden className="size-5 shrink-0 text-blueprint" />
      </div>
      <p className="mt-3 break-words font-mono text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      <p className="mt-1 text-sm text-graphite">{note}</p>
    </article>)}</div>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">ออเดอร์ที่สร้างวันนี้</h2>
      <dl className="mt-3 grid grid-cols-2 gap-3">{([{ key: "new", label: "รอชำระ" }, { key: "paid", label: "ชำระแล้ว" }, { key: "fulfilled", label: "จัดส่งแล้ว (ทดลอง)" }, { key: "cancelled", label: "ยกเลิกแล้ว" }] as const).map((s) => <div className="border-t border-dashed border-ink/20 pt-2" key={s.key}>
        <dt className="text-sm text-soot">{s.label}</dt>
        <dd className="mt-1 font-mono text-xl font-semibold">{data.sales.ordersByStatus[s.key]}</dd>
      </div>)}</dl>
    </section>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">สินค้าใกล้หมด</h2>{data.lowStock.length ? <ul className="mt-3 divide-y divide-dashed divide-ink/20">{data.lowStock.map((p) => <li className="flex items-start justify-between gap-3 py-3 text-sm" key={p.id}>
        <span>{p.nameTh}<span className="mt-1 block font-mono text-xs text-graphite">{p.sku}</span>
        </span>
        <span className="shrink-0 font-medium text-destructive">เหลือ {p.stock} ชิ้น</span>
      </li>)}</ul> : <p className="mt-3 text-sm text-soot">สินค้ามีเพียงพอ ยังไม่มีรายการใกล้หมด</p>}</section>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">สินค้าขายดีใน 30 วัน</h2>
      <p className="mt-1 text-sm text-graphite">เรียงตามจำนวนจากออเดอร์ชำระแล้ว</p>{data.topProducts.length ? <ol className="mt-3 divide-y divide-dashed divide-ink/20">{data.topProducts.map((p) => <li className="flex justify-between gap-3 py-3 text-sm" key={`${p.productId}-${p.nameTh}`}>
        <span>{p.nameTh}</span>
        <span className="shrink-0">{p.quantity} ชิ้น</span>
      </li>)}</ol> : <p className="mt-3 text-sm text-soot">ยังไม่มียอดขายทดลองในช่วงนี้</p>}</section>
    <section className="mt-5 border border-ink/20 bg-chalk p-4">
      <h2 className="font-display text-lg font-bold">การแก้ไขล่าสุด</h2>{data.recentActions.length ? <ul className="mt-3 divide-y divide-dashed divide-ink/20">{data.recentActions.map((a) => <li className="py-3 text-sm" key={a.id}>
        <p>{ownerToolLabels[a.tool as OperationName]?.split(" / ")[0] ?? "แก้ข้อมูลร้าน"}<span className={a.status === "applied" ? "ml-2 font-medium text-success" : "ml-2 font-medium text-graphite"}>{a.status === "applied" ? "บันทึกแล้ว" : "ไม่ได้บันทึก"}</span>
        </p>
        <p className="mt-1 break-words">{auditTargetLabel(a)}</p>
        {auditChangeSummary(a) ? <p className="mt-1 break-words">{auditChangeSummary(a)}</p> : null}
        <p className="mt-1 text-graphite">{formatShopDateTimeTh(a.createdAt)}</p>
      </li>)}</ul> : <p className="mt-3 text-sm text-soot">ยังไม่มีการแก้ไข ลองถามผู้ช่วยเรื่องสต็อกหรือราคา</p>}</section>
  </AdminWorkspace>;
}
