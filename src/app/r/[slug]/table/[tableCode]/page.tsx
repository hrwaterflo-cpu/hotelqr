import { CustomerTableClient } from "@/components/CustomerTableClient";

export const dynamic = "force-dynamic";

export default async function CustomerTablePage({
  params,
}: {
  params: Promise<{ slug: string; tableCode: string }>;
}) {
  const { slug, tableCode } = await params;
  return <CustomerTableClient slug={slug} tableCode={tableCode} />;
}
