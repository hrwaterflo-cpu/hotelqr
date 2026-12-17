import { KdsStaffClient } from "@/components/KdsStaffClient";

export const dynamic = "force-dynamic";

export default async function KdsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <KdsStaffClient slug={slug} />;
}
