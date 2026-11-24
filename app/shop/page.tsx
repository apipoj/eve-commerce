import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatThb } from "@/lib/catalog/money";
import { catalogCategories } from "@/lib/catalog/seed-data";
import { searchProducts } from "@/lib/catalog/store";

export const metadata = {
  title: "Shop",
  description: "Browse a demo catalog of general goods in Thai and English, priced in THB.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q ?? "";
  const category = params.category ?? "";
  const items = await searchProducts({
    category: category || undefined,
    query,
  });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="type-page-title">ร้านค้าของใช้ทั่วไป / General goods</h1>
        <p className="type-body mt-2 text-muted-foreground">
          สินค้าตัวอย่างทั้งหมดเป็นของปลอม ราคาเป็นบาท ไม่มีแบรนด์จริง และยังไม่รับชำระเงินจริง
        </p>
      </div>

      <form className="flex flex-col gap-3 md:flex-row" method="get">
        <Input
          aria-label="Search products"
          className="flex-1"
          defaultValue={query}
          name="q"
          placeholder="ค้นหา เช่น ผ้าขนหนู หรือ kettle"
        />
        {category ? <input name="category" type="hidden" value={category} /> : null}
        <Button type="submit">ค้นหา / Search</Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <CategoryLink active={!category} href={query ? `/shop?q=${encodeURIComponent(query)}` : "/shop"}>
          ทั้งหมด / All
        </CategoryLink>
        {catalogCategories.map((item) => (
          <CategoryLink
            active={category === item}
            href={`/shop?category=${item}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
            key={item}
          >
            {item}
          </CategoryLink>
        ))}
      </div>

      <p className="type-caption text-muted-foreground">{items.length} items</p>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((product) => (
          <li className="rounded-xl border border-border bg-card p-4" key={product.id}>
            <Link className="flex h-full flex-col gap-2" href={`/shop/${product.id}`}>
              <h2 className="type-card-title">{product.nameTh}</h2>
              <p className="type-supporting-body text-muted-foreground">{product.nameEn}</p>
              <p className="type-body mt-auto font-medium">{formatThb(product.priceThbSatang)}</p>
              <p className="type-caption text-muted-foreground">คงเหลือ / Stock: {product.stock}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryLink({
  active,
  href,
  children,
}: {
  active: boolean;
  href: string;
  children: string;
}) {
  return (
    <Link
      className={
        active
          ? "rounded-full border border-foreground bg-foreground px-3 py-1 type-caption text-background"
          : "rounded-full border border-border px-3 py-1 type-caption text-muted-foreground hover:text-foreground"
      }
      href={href}
    >
      {children}
    </Link>
  );
}
