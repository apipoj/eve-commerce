import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import { formatThb } from "@/lib/catalog/money";
import { getProductById } from "@/lib/catalog/store";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) return { title: "Product" };
  return { title: `${product.nameTh} / ${product.nameEn}` };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();

  return (
    <article className="flex max-w-2xl flex-col gap-4">
      <p className="type-caption text-muted-foreground">
        {product.category} · {product.sku}
      </p>
      <h1 className="type-page-title">{product.nameTh}</h1>
      <p className="type-section-title text-muted-foreground">{product.nameEn}</p>
      <p className="type-product-title">{formatThb(product.priceThbSatang)}</p>
      <p className="type-body">{product.descriptionTh}</p>
      <p className="type-body text-muted-foreground">{product.descriptionEn}</p>
      <p className="type-caption">คงเหลือ / Stock: {product.stock}</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled type="button">
          ใส่ตะกร้า / Add to cart (coming 27-30 Nov)
        </Button>
        <Link className={cn(buttonVariants({ variant: "outline" }))} href="/shop">
          กลับไปหน้าร้าน / Back to shop
        </Link>
      </div>
    </article>
  );
}
