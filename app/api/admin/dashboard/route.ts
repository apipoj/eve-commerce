import { getOwnerAccess, ownerAccessResponse } from "@/lib/admin/authz";
import { createDashboard } from "@/lib/admin/dashboard";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const response = ownerAccessResponse(await getOwnerAccess(request.headers));
  if (response) return response;
  try { return Response.json(await createDashboard(db).overview(), { headers: { "Cache-Control": "no-store" } }); }
  catch { return Response.json({ error: "อ่านข้อมูลร้านไม่ได้ / Store data unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
