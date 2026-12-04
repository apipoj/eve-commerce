export async function revalidateStore(productIds: readonly string[]) {
  try {
    const { headers } = await import("next/headers");
    await headers();
  } catch { return; }
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/shop");
  for (const id of new Set(productIds)) revalidatePath(`/shop/${id}`);
  revalidatePath("/admin");
}
