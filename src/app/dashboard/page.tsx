import { redirect } from "next/navigation";
import { requireRestaurantSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/DashboardShell";
import { LiveOrdersBoard } from "@/components/LiveOrdersBoard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    redirect("/login");
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.restaurantId },
    select: {
      name: true,
      slug: true,
      accentColor: true,
      logoDataUrl: true,
    },
  });

  if (!restaurant) {
    redirect("/login");
  }

  return (
    <DashboardShell
      restaurantName={restaurant.name}
      restaurantSlug={restaurant.slug}
      accentColor={restaurant.accentColor}
      logoDataUrl={restaurant.logoDataUrl}
      username={auth.session.username}
    >
      <LiveOrdersBoard />
    </DashboardShell>
  );
}
