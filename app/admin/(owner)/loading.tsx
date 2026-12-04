import { Skeleton } from "@/components/ui/skeleton";
import { tr } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
export default async function AdminLoading() {
  const locale = await getLocale();
  return <main aria-busy="true" className="mx-auto max-w-7xl space-y-4 p-6" id="admin-main">
    <p className="text-base" role="status">{tr(locale, "กำลังอ่านข้อมูลร้าน...", "Reading store data...")}</p>
    <Skeleton className="h-10 max-w-xs rounded-none" />
    <div className="grid grid-cols-2 gap-3">{[1, 2, 3, 4].map((n) => <Skeleton className="h-28 rounded-none" key={n} />)}</div>
    <Skeleton className="h-48 rounded-none" />
  </main>;
}
