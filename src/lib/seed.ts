import { prisma } from "./prisma";
import { hashPassword } from "./auth";

let seedPromise: Promise<void> | null = null;

async function runSeed() {
  if (process.env.NODE_ENV === "production") {
    return;
  }

  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) return;

  const adminPassHash = await hashPassword("admin123");
  const ownerPassHash = await hashPassword("hotel123");

  await prisma.user.create({
    data: {
      username: "superadmin",
      passwordHash: adminPassHash,
      role: "SUPER_ADMIN",
    },
  });

  // Demo Restaurant 1: Spice Garden Bistro
  const spiceGarden = await prisma.restaurant.create({
    data: {
      name: "Spice Garden Bistro",
      slug: "spice-garden",
      tagline: "Royal North Indian, Tandoor & Heritage Curries",
      address: "CG Road, Navrangpura, Ahmedabad",
      phone: "+91 98765 43210",
      ownerName: "Rajesh Patel",
      accentColor: "#065f46",
      gstPercent: 5,
      upiId: "spicegarden@okaxis",
      upiPayeeName: "Spice Garden Bistro",
      paymentMode: "BOTH",
      cashEnabled: true,
      isAcceptingOrders: true,
      flashDealActive: true,
      flashDealText: "Royal Offer: Free Masala Chaas on orders above ₹499!",
      googleReviewUrl: "https://g.page/r/example-review",
      planName: "PRO",
      isActive: true,
      subscription: {
        create: {
          planName: "PRO",
          status: "ACTIVE",
          maxTables: 100,
          maxMenuItems: 1000,
          maxStaff: 20,
        },
      },
      users: {
        create: {
          username: "spicegarden",
          passwordHash: ownerPassHash,
          role: "RESTAURANT_OWNER",
        },
      },
    },
  });

  const starters = await prisma.category.create({
    data: { restaurantId: spiceGarden.id, name: "Starters & Tandoor", sortOrder: 1 },
  });
  const mains = await prisma.category.create({
    data: { restaurantId: spiceGarden.id, name: "Royal Main Course", sortOrder: 2 },
  });
  const breads = await prisma.category.create({
    data: { restaurantId: spiceGarden.id, name: "Breads & Rice", sortOrder: 3 },
  });
  const drinks = await prisma.category.create({
    data: { restaurantId: spiceGarden.id, name: "Beverages & Lassi", sortOrder: 4 },
  });

  const items = await Promise.all([
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: starters.id,
        name: "Paneer Tikka Angara",
        description: "Char-grilled cottage cheese marinated in spiced yogurt & herbs",
        price: 260,
        dietType: "VEG",
        imageDataUrl: "/menu/paneer-tikka.jpg",
        spiceLevel: "MEDIUM",
        prepMinutes: 15,
        isBestseller: true,
        sortOrder: 1,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: starters.id,
        name: "Crispy Veg Manchurian",
        description: "Indo-Chinese crispy vegetable balls tossed in garlic soy glaze",
        price: 210,
        dietType: "VEG",
        imageDataUrl: "/menu/veg-manchurian.jpg",
        spiceLevel: "MEDIUM",
        prepMinutes: 12,
        sortOrder: 2,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: starters.id,
        name: "Tandoori Chicken Half",
        description: "Classic smoky clay-oven roasted chicken with mint chutney",
        price: 340,
        dietType: "NON_VEG",
        imageDataUrl: "/menu/tandoori-chicken.jpg",
        spiceLevel: "SPICY",
        prepMinutes: 20,
        isBestseller: true,
        sortOrder: 3,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: mains.id,
        name: "Paneer Butter Masala",
        description: "Rich velvety tomato-cashew gravy with soft paneer cubes",
        price: 290,
        dietType: "VEG",
        imageDataUrl: "/menu/paneer-butter-masala.jpg",
        spiceLevel: "MILD",
        prepMinutes: 15,
        isBestseller: true,
        sortOrder: 1,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: mains.id,
        name: "Dal Makhani & Tadka",
        description: "Slow-simmered lentils finished with white butter & desi ghee",
        price: 220,
        dietType: "VEG",
        imageDataUrl: "/menu/dal-tadka.jpg",
        spiceLevel: "MILD",
        prepMinutes: 12,
        sortOrder: 2,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: breads.id,
        name: "Butter Garlic Naan",
        description: "Soft tandoori flatbread brushed with roasted garlic butter",
        price: 75,
        dietType: "VEG",
        imageDataUrl: "/menu/garlic-naan.jpg",
        spiceLevel: "NONE",
        prepMinutes: 8,
        isBestseller: true,
        sortOrder: 1,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: breads.id,
        name: "Jeera Basmati Rice",
        description: "Fragrant long-grain basmati rice tempered with cumin",
        price: 160,
        dietType: "VEG",
        imageDataUrl: "/menu/jeera-rice.jpg",
        spiceLevel: "NONE",
        prepMinutes: 10,
        sortOrder: 2,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: drinks.id,
        name: "Fresh Mango Lassi",
        description: "Chilled thick yogurt smoothie blended with Alphonso mango",
        price: 120,
        dietType: "VEG",
        imageDataUrl: "/menu/mango-lassi.jpg",
        spiceLevel: "NONE",
        prepMinutes: 5,
        isBestseller: true,
        sortOrder: 1,
      },
    }),
    prisma.menuItem.create({
      data: {
        restaurantId: spiceGarden.id,
        categoryId: drinks.id,
        name: "Masala Chaas",
        description: "Refreshing spiced buttermilk with roasted jeera & mint",
        price: 60,
        dietType: "VEG",
        imageDataUrl: "/menu/masala-chaas.jpg",
        spiceLevel: "NONE",
        prepMinutes: 3,
        sortOrder: 2,
      },
    }),
  ]);

  const tables = await Promise.all(
    [1, 2, 3, 4, 5, 6].map((n) =>
      prisma.restaurantTable.create({
        data: {
          restaurantId: spiceGarden.id,
          name: `Table ${n}`,
          code: `T${n}`,
          seats: n <= 4 ? 4 : 6,
        },
      })
    )
  );

  const sampleSubtotal = items[0].price + items[3].price + items[5].price * 2;
  const sampleGst = Math.round(sampleSubtotal * 0.05 * 100) / 100;
  const sampleTotal = Math.round((sampleSubtotal + sampleGst) * 100) / 100;

  await prisma.order.create({
    data: {
      restaurantId: spiceGarden.id,
      tableId: tables[1].id,
      orderNumber: "ORD-1024",
      customerName: "Aarav",
      notes: "Medium spicy please",
      status: "PREPARING",
      paymentMethod: "NONE",
      paymentStatus: "UNPAID",
      subtotal: sampleSubtotal,
      gstAmount: sampleGst,
      totalAmount: sampleTotal,
      items: {
        create: [
          {
            menuItemId: items[0].id,
            name: items[0].name,
            price: items[0].price,
            quantity: 1,
            dietType: items[0].dietType,
          },
          {
            menuItemId: items[3].id,
            name: items[3].name,
            price: items[3].price,
            quantity: 1,
            dietType: items[3].dietType,
          },
          {
            menuItemId: items[5].id,
            name: items[5].name,
            price: items[5].price,
            quantity: 2,
            dietType: items[5].dietType,
          },
        ],
      },
    },
  });

  // Demo Restaurant 2: Royal Tadka House
  const royalTadka = await prisma.restaurant.create({
    data: {
      name: "Royal Tadka House",
      slug: "royal-tadka",
      tagline: "Signature South Indian & Heritage Dining",
      address: "Sindhu Bhavan Road, Ahmedabad",
      phone: "+91 98220 11223",
      ownerName: "Vikram Shah",
      accentColor: "#047857",
      gstPercent: 5,
      upiId: "royaltadka@ybl",
      upiPayeeName: "Royal Tadka House",
      paymentMode: "BOTH",
      cashEnabled: true,
      isAcceptingOrders: true,
      planName: "STARTER",
      isActive: true,
      subscription: {
        create: {
          planName: "STARTER",
          status: "ACTIVE",
          maxTables: 5,
          maxMenuItems: 50,
          maxStaff: 2,
        },
      },
      users: {
        create: {
          username: "royaltadka",
          passwordHash: ownerPassHash,
          role: "RESTAURANT_OWNER",
        },
      },
    },
  });

  const rtCat = await prisma.category.create({
    data: { restaurantId: royalTadka.id, name: "South Indian & Combos", sortOrder: 1 },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        restaurantId: royalTadka.id,
        categoryId: rtCat.id,
        name: "Ghee Roast Masala Dosa",
        description: "Crispy golden dosa with spiced potato filling & 3 chutneys",
        price: 160,
        dietType: "VEG",
        imageDataUrl: "/menu/masala-dosa.jpg",
        spiceLevel: "MEDIUM",
        prepMinutes: 12,
        isBestseller: true,
      },
      {
        restaurantId: royalTadka.id,
        categoryId: rtCat.id,
        name: "Filter Kaapi",
        description: "Traditional frothy South Indian filter coffee",
        price: 70,
        dietType: "VEG",
        imageDataUrl: "/menu/filter-coffee.jpg",
        spiceLevel: "NONE",
        prepMinutes: 5,
      },
    ],
  });

  await prisma.restaurantTable.createMany({
    data: [
      { restaurantId: royalTadka.id, name: "Table 1", code: "T1", seats: 4 },
      { restaurantId: royalTadka.id, name: "Table 2", code: "T2", seats: 4 },
    ],
  });
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}
