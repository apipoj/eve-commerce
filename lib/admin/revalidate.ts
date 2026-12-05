export async function revalidateStore(productIds: readonly string[]) {
  try {
    const { revalidatePath } = await import("next/cache");
    // /api/catalog and /llms.txt also send Cache-Control: no-store, so agents
    // do not keep a stale price even if this path is a no-op.
    revalidatePath("/shop");
    revalidatePath("/en/shop");
    for (const id of new Set(productIds)) {
      revalidatePath(`/shop/${id}`);
      revalidatePath(`/en/shop/${id}`);
    }
    revalidatePath("/admin");
    revalidatePath("/api/catalog");
    revalidatePath("/llms.txt");
  } catch {
    // Outside a Next request, such as unit tests, skip.
  }
}
