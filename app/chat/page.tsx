import { getProductById } from "@/lib/catalog/store";
import { WebChat } from "@/components/shop/web-chat";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { formatThb } from "@/lib/catalog/money";
import type { ChatCartSummary } from "@/lib/chat/tool-cards";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { anthropicDirectConfigured, liveGatewayConfigured } from "@/lib/environment/gateway";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata() {
  return {
    title: "Chat",
    description: "Thai and English Web Chat for the first-party catalog shopping agent.",
  };
}

async function initialCartForGuest(): Promise<ChatCartSummary | undefined> {
  try {
    const shopperId = await getOrSetGuestId();
    const cart = await appCheckout().getCart(shopperId);
    if (cart.items.length === 0) return undefined;
    return {
      items: cart.items.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        nameTh: item.nameTh,
        nameEn: item.nameEn,
        quantity: item.quantity,
        unitPriceThb: formatThb(item.priceThbSatang),
        lineTotalThb: formatThb(item.priceThbSatang * item.quantity),
        stock: item.stock,
      })),
      subtotalThb: formatThb(cart.subtotalThbSatang),
      subtotalThbSatang: cart.subtotalThbSatang,
    };
  } catch {
    return undefined;
  }
}

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>;
}) {
  const { product: productId } = await searchParams;
  const locale = await getLocale();
  const product = typeof productId === "string" ? await getProductById(productId) : undefined;
  await getOrSetGuestId();
  const initialCart = await initialCartForGuest();
  const liveTurnsEnabled = liveGatewayConfigured();

  return (
    <section className="mx-auto flex h-[calc(100dvh-var(--shop-chrome-height))] min-h-0 w-full max-w-5xl flex-col px-3 pt-2 pb-2.5 sm:px-6 sm:pt-3 sm:pb-3">
      <WebChat
        className="min-h-0 flex-1"
        initialCart={initialCart}
        key={product?.id}
        liveTurnsEnabled={liveTurnsEnabled}
        locale={locale}
        product={product ? { id: product.id, th: product.nameTh, en: product.nameEn } : undefined}
        modelLine={
          liveTurnsEnabled && anthropicDirectConfigured()
            ? "Claude Sonnet 5.5"
            : liveTurnsEnabled
              ? "AI Gateway"
              : undefined
        }
      />
    </section>
  );
}
