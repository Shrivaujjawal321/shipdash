import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const indianNames = [
  "Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sneha Gupta", "Vikram Singh",
  "Anita Desai", "Suresh Reddy", "Meera Nair", "Arun Joshi", "Kavita Iyer",
  "Rahul Verma", "Pooja Mehta", "Sanjay Rao", "Deepa Krishnan", "Manoj Tiwari",
  "Swati Kulkarni", "Arjun Malhotra", "Nisha Banerjee", "Kiran Naik", "Rohit Choudhury",
  "Geeta Saxena", "Vivek Mishra", "Sunita Pandey", "Gaurav Kapoor", "Ritu Aggarwal",
  "Naveen Bhat", "Anjali Sinha", "Prakash Nayar", "Divya Menon", "Ashok Pillai"
];

const cities = [
  { city: "Mumbai", state: "Maharashtra", pincode: "400001" },
  { city: "Delhi", state: "Delhi", pincode: "110001" },
  { city: "Bangalore", state: "Karnataka", pincode: "560001" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
  { city: "Hyderabad", state: "Telangana", pincode: "500001" },
  { city: "Pune", state: "Maharashtra", pincode: "411001" },
  { city: "Jaipur", state: "Rajasthan", pincode: "302001" },
  { city: "Kolkata", state: "West Bengal", pincode: "700001" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380001" },
  { city: "Lucknow", state: "Uttar Pradesh", pincode: "226001" },
  { city: "Chandigarh", state: "Punjab", pincode: "160001" },
  { city: "Kochi", state: "Kerala", pincode: "682001" },
  { city: "Indore", state: "Madhya Pradesh", pincode: "452001" },
  { city: "Bhopal", state: "Madhya Pradesh", pincode: "462001" },
  { city: "Nagpur", state: "Maharashtra", pincode: "440001" }
];

const statuses = ["pending", "shipped", "in_transit", "out_for_delivery", "delivered", "returned", "cancelled"];
const shipmentStatuses = ["booked", "picked_up", "in_transit", "out_for_delivery", "delivered", "returned"];
const couriers = ["delhivery", "bluedart", "dtdc", "ecom_express"];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomFloat(min: number, max: number, decimals = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateAWB(courier: string): string {
  const prefixes: Record<string, string> = {
    delhivery: "DEL",
    bluedart: "BLU",
    dtdc: "DTC",
    ecom_express: "ECM",
  };
  const prefix = prefixes[courier] || "AWB";
  const digits = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join("");
  return prefix + digits;
}

function generateTrackingEvents(status: string, createdDate: Date): string {
  const events: Array<{ status: string; location: string; timestamp: string; description: string }> = [];
  const city = randomItem(cities);
  const destCity = randomItem(cities);

  const addHours = (date: Date, hours: number) => new Date(date.getTime() + hours * 60 * 60 * 1000);

  events.push({
    status: "booked",
    location: city.city,
    timestamp: createdDate.toISOString(),
    description: "Shipment booked and AWB generated"
  });

  if (["picked_up", "in_transit", "out_for_delivery", "delivered", "returned"].includes(status)) {
    events.push({
      status: "picked_up",
      location: city.city,
      timestamp: addHours(createdDate, randomInt(4, 12)).toISOString(),
      description: "Package picked up from seller"
    });
  }

  if (["in_transit", "out_for_delivery", "delivered", "returned"].includes(status)) {
    events.push({
      status: "in_transit",
      location: city.city + " Hub",
      timestamp: addHours(createdDate, randomInt(14, 24)).toISOString(),
      description: "Package arrived at origin hub"
    });
    events.push({
      status: "in_transit",
      location: "In Transit",
      timestamp: addHours(createdDate, randomInt(30, 48)).toISOString(),
      description: "Package in transit to destination city"
    });
    events.push({
      status: "in_transit",
      location: destCity.city + " Hub",
      timestamp: addHours(createdDate, randomInt(50, 72)).toISOString(),
      description: "Package arrived at destination hub"
    });
  }

  if (["out_for_delivery", "delivered", "returned"].includes(status)) {
    events.push({
      status: "out_for_delivery",
      location: destCity.city,
      timestamp: addHours(createdDate, randomInt(74, 84)).toISOString(),
      description: "Package out for delivery"
    });
  }

  if (status === "delivered") {
    events.push({
      status: "delivered",
      location: destCity.city,
      timestamp: addHours(createdDate, randomInt(80, 96)).toISOString(),
      description: "Package delivered successfully"
    });
  }

  if (status === "returned") {
    events.push({
      status: "returned",
      location: destCity.city,
      timestamp: addHours(createdDate, randomInt(80, 96)).toISOString(),
      description: "Delivery attempt failed - customer not available"
    });
    events.push({
      status: "returned",
      location: destCity.city,
      timestamp: addHours(createdDate, randomInt(100, 120)).toISOString(),
      description: "Package marked for return to origin"
    });
  }

  return JSON.stringify(events);
}

async function main() {
  console.log("Seeding ShipDash database...");

  // Clean existing data
  await prisma.shipment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.store.deleteMany();
  await prisma.courierRate.deleteMany();
  await prisma.user.deleteMany();

  // Create user
  const hashedPassword = await bcrypt.hash("password123", 10);
  const user = await prisma.user.create({
    data: {
      email: "demo@shipdash.com",
      password: hashedPassword,
      name: "Ujjwal Sharma",
      company: "ShipDash Demo Store",
      plan: "growth",
    },
  });
  console.log("Created user:", user.email);

  // Create stores
  const store1 = await prisma.store.create({
    data: {
      userId: user.id,
      platform: "shopify",
      storeUrl: "ujjwal-store.myshopify.com",
      apiKey: "shpat_mock_key_xxxxx",
      status: "connected",
    },
  });

  const store2 = await prisma.store.create({
    data: {
      userId: user.id,
      platform: "woocommerce",
      storeUrl: "www.ujjwalstore.com",
      apiKey: "ck_mock_key_yyyyy",
      status: "connected",
    },
  });
  console.log("Created 2 stores");

  // Create 30 orders
  const orders = [];
  for (let i = 0; i < 30; i++) {
    const city = randomItem(cities);
    const isCOD = Math.random() < 0.3;
    const orderValue = randomFloat(500, 5000, 0);
    const weight = randomFloat(0.5, 5, 1);
    const daysAgo = randomInt(0, 30);
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

    // Assign status based on age
    let status: string;
    if (daysAgo < 2) {
      status = "pending";
    } else if (daysAgo < 5) {
      status = randomItem(["pending", "shipped", "in_transit"]);
    } else if (daysAgo < 15) {
      status = randomItem(["in_transit", "out_for_delivery", "delivered"]);
    } else {
      status = randomItem(["delivered", "delivered", "delivered", "returned", "cancelled"]);
    }

    const customerName = randomItem(indianNames);
    const order = await prisma.order.create({
      data: {
        userId: user.id,
        storeId: Math.random() > 0.5 ? store1.id : store2.id,
        externalOrderId: `ORD-${1000 + i}`,
        customerName,
        customerPhone: `+91${randomInt(7000000000, 9999999999)}`,
        customerEmail: customerName.toLowerCase().replace(" ", ".") + "@email.com",
        shippingAddress: JSON.stringify({
          line1: `${randomInt(1, 500)}, ${randomItem(["MG Road", "Station Road", "Gandhi Nagar", "Nehru Street", "Park Avenue", "Ring Road", "Civil Lines", "Sector " + randomInt(1, 50)])}`,
          line2: randomItem(["Near Bus Stand", "Opp. City Mall", "Behind Railway Station", "Near Hospital", ""]),
          city: city.city,
          state: city.state,
          pincode: city.pincode,
          country: "India"
        }),
        weightKg: weight,
        dimensions: JSON.stringify({ length: randomInt(10, 50), width: randomInt(10, 40), height: randomInt(5, 30) }),
        codAmount: isCOD ? orderValue : 0,
        orderValue,
        status,
        createdAt,
      },
    });
    orders.push(order);
  }
  console.log("Created 30 orders");

  // Create shipments for non-pending, non-cancelled orders
  const shippedOrders = orders.filter(o => !["pending", "cancelled"].includes(o.status));
  let shipmentCount = 0;
  for (const order of shippedOrders) {
    const courier = randomItem(couriers);
    const shipmentStatusMap: Record<string, string> = {
      shipped: "picked_up",
      in_transit: "in_transit",
      out_for_delivery: "out_for_delivery",
      delivered: "delivered",
      returned: "returned",
    };
    const shipmentStatus = shipmentStatusMap[order.status] || "booked";
    const awb = generateAWB(courier);
    const rateMap: Record<string, number> = {
      delhivery: randomFloat(40, 80),
      bluedart: randomFloat(80, 150),
      dtdc: randomFloat(50, 100),
      ecom_express: randomFloat(35, 70),
    };

    const estDays = { delhivery: 5, bluedart: 3, dtdc: 4, ecom_express: 6 };
    const estimatedDelivery = new Date(order.createdAt.getTime() + (estDays[courier as keyof typeof estDays] || 5) * 24 * 60 * 60 * 1000);
    const deliveredAt = shipmentStatus === "delivered" ? new Date(order.createdAt.getTime() + randomInt(3, 7) * 24 * 60 * 60 * 1000) : null;

    await prisma.shipment.create({
      data: {
        orderId: order.id,
        courier,
        awbNumber: awb,
        rate: rateMap[courier],
        aiRecommended: Math.random() > 0.4,
        labelUrl: `/api/ship/${order.id}/label`,
        currentStatus: shipmentStatus,
        estimatedDelivery,
        deliveredAt,
        trackingEvents: generateTrackingEvents(shipmentStatus, order.createdAt),
        createdAt: order.createdAt,
      },
    });
    shipmentCount++;
  }
  console.log(`Created ${shipmentCount} shipments`);

  // Create courier rates cache
  const originPincodes = ["400001", "110001", "560001"];
  const destPincodes = ["600001", "500001", "302001", "700001", "380001", "226001"];
  const weightSlabs = ["0.5", "1.0", "2.0", "5.0"];

  for (const origin of originPincodes) {
    for (const dest of destPincodes) {
      for (const weight of weightSlabs) {
        const w = parseFloat(weight);
        for (const courier of couriers) {
          let baseRate: number;
          let estDays: number;
          let codChg: number;

          switch (courier) {
            case "delhivery":
              baseRate = 30 + w * 15;
              estDays = randomInt(4, 6);
              codChg = 25;
              break;
            case "bluedart":
              baseRate = 60 + w * 25;
              estDays = randomInt(2, 3);
              codChg = 35;
              break;
            case "dtdc":
              baseRate = 40 + w * 18;
              estDays = randomInt(3, 5);
              codChg = 30;
              break;
            case "ecom_express":
              baseRate = 25 + w * 12;
              estDays = randomInt(5, 7);
              codChg = 20;
              break;
            default:
              baseRate = 50;
              estDays = 5;
              codChg = 25;
          }

          // Zone surcharge
          if (origin.substring(0, 2) !== dest.substring(0, 2)) {
            baseRate *= 1.3;
          }

          await prisma.courierRate.create({
            data: {
              courier,
              originPincode: origin,
              destPincode: dest,
              weightSlab: weight,
              rate: parseFloat(baseRate.toFixed(2)),
              estimatedDays: estDays,
              codCharges: codChg,
            },
          });
        }
      }
    }
  }
  console.log("Created courier rates cache");

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
