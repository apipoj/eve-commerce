import { Skeleton } from "@/components/ui/skeleton";
export default function AdminLoading() {
  return <main aria-busy="true" className="mx-auto max-w-7xl space-y-4 p-6" id="admin-main">
    <p className="text-base" role="status">กำลังอ่านข้อมูลร้าน...</p>
    <Skeleton className="h-10 max-w-xs rounded-none" />
    <div className="grid grid-cols-2 gap-3">{[1, 2, 3, 4].map((n) => <Skeleton className="h-28 rounded-none" key={n} />)}</div>
    <Skeleton className="h-48 rounded-none" />
  </main>;
}
