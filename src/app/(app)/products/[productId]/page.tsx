import { ProductDetailPage } from "@/features/products/product-detail";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  return <ProductDetailPage productId={productId} />;
}
