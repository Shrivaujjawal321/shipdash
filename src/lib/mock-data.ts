// Mock courier rate engine and AI recommendation

export interface CourierRateResult {
  courier: string;
  courierName: string;
  rate: number;
  estimatedDays: number;
  successRate: number;
  codCharges: number;
  isAiRecommended: boolean;
  reason?: string;
}

const courierProfiles: Record<string, { name: string; baseRate: number; perKg: number; minDays: number; maxDays: number; successRate: number; codCharge: number }> = {
  delhivery: { name: "Delhivery", baseRate: 35, perKg: 15, minDays: 4, maxDays: 6, successRate: 92, codCharge: 25 },
  bluedart: { name: "BlueDart", baseRate: 65, perKg: 28, minDays: 2, maxDays: 3, successRate: 97, codCharge: 35 },
  dtdc: { name: "DTDC", baseRate: 42, perKg: 18, minDays: 3, maxDays: 5, successRate: 89, codCharge: 30 },
  ecom_express: { name: "Ecom Express", baseRate: 28, perKg: 12, minDays: 5, maxDays: 7, successRate: 85, codCharge: 20 },
};

function getZoneMultiplier(originPincode: string, destPincode: string): number {
  const originPrefix = originPincode.substring(0, 2);
  const destPrefix = destPincode.substring(0, 2);

  if (originPrefix === destPrefix) return 1.0; // same zone

  const metroZones = ["11", "40", "56", "60", "50"];
  const isOriginMetro = metroZones.includes(originPrefix);
  const isDestMetro = metroZones.includes(destPrefix);

  if (isOriginMetro && isDestMetro) return 1.2; // metro to metro
  if (Math.abs(parseInt(originPrefix) - parseInt(destPrefix)) <= 10) return 1.3; // nearby states
  return 1.5; // far states
}

export function calculateRates(
  weightKg: number,
  originPincode: string,
  destPincode: string,
  codAmount: number = 0
): CourierRateResult[] {
  const zoneMultiplier = getZoneMultiplier(originPincode, destPincode);
  const isCOD = codAmount > 0;

  const rates: CourierRateResult[] = Object.entries(courierProfiles).map(([key, profile]) => {
    const weightCharge = profile.baseRate + weightKg * profile.perKg;
    let rate = Math.round(weightCharge * zoneMultiplier);
    const codCharges = isCOD ? profile.codCharge : 0;
    rate += codCharges;

    // slight randomization for realism
    rate += Math.floor(Math.random() * 10) - 5;
    if (rate < 20) rate = 20;

    const estDays = Math.floor(Math.random() * (profile.maxDays - profile.minDays + 1)) + profile.minDays;
    const successRate = profile.successRate + (Math.random() * 4 - 2);

    return {
      courier: key,
      courierName: profile.name,
      rate,
      estimatedDays: estDays,
      successRate: parseFloat(successRate.toFixed(1)),
      codCharges,
      isAiRecommended: false,
    };
  });

  return rates;
}

export function getAiRecommendation(rates: CourierRateResult[], isCOD: boolean): CourierRateResult[] {
  // Filter couriers with success rate > 88%
  const eligible = rates.filter(r => r.successRate > 88);

  if (eligible.length === 0) {
    // fallback to all
    const cheapest = rates.reduce((a, b) => a.rate < b.rate ? a : b);
    cheapest.isAiRecommended = true;
    cheapest.reason = "Cheapest available option";
    return rates;
  }

  // Among eligible, pick cheapest
  let recommended = eligible.reduce((a, b) => a.rate < b.rate ? a : b);

  // If COD, prefer higher success rate among top 2 cheapest
  if (isCOD) {
    const sorted = [...eligible].sort((a, b) => a.rate - b.rate);
    const top2 = sorted.slice(0, 2);
    recommended = top2.reduce((a, b) => a.successRate > b.successRate ? a : b);
    recommended.reason = `Best for COD: ${recommended.successRate}% success rate with competitive pricing at ${recommended.rate} INR`;
  } else {
    recommended.reason = `Cheapest with ${recommended.successRate}% success rate - saves money without compromising delivery`;
  }

  // Mark in the rates array
  const result = rates.map(r => ({
    ...r,
    isAiRecommended: r.courier === recommended.courier,
    reason: r.courier === recommended.courier ? recommended.reason : undefined,
  }));

  return result;
}

export function generateAWB(courier: string): string {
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

// Indian mock data generators
const indianNames = [
  "Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sneha Gupta", "Vikram Singh",
  "Anita Desai", "Suresh Reddy", "Meera Nair", "Arun Joshi", "Kavita Iyer",
  "Rahul Verma", "Pooja Mehta", "Sanjay Rao", "Deepa Krishnan", "Manoj Tiwari",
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
];

const streets = ["MG Road", "Station Road", "Gandhi Nagar", "Nehru Street", "Park Avenue", "Ring Road", "Civil Lines"];

export function generateMockOrders(count: number): any[] {
  const orders = [];
  for (let i = 0; i < count; i++) {
    const city = cities[Math.floor(Math.random() * cities.length)];
    const name = indianNames[Math.floor(Math.random() * indianNames.length)];
    const isCOD = Math.random() < 0.3;
    const orderValue = Math.floor(Math.random() * 4500) + 500;
    const weight = parseFloat((Math.random() * 4.5 + 0.5).toFixed(1));

    orders.push({
      externalOrderId: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      customerName: name,
      customerPhone: `+91${7000000000 + Math.floor(Math.random() * 3000000000)}`,
      customerEmail: name.toLowerCase().replace(" ", ".") + "@email.com",
      shippingAddress: JSON.stringify({
        line1: `${Math.floor(Math.random() * 500) + 1}, ${streets[Math.floor(Math.random() * streets.length)]}`,
        line2: "",
        city: city.city,
        state: city.state,
        pincode: city.pincode,
        country: "India",
      }),
      weightKg: weight,
      dimensions: JSON.stringify({
        length: Math.floor(Math.random() * 40) + 10,
        width: Math.floor(Math.random() * 30) + 10,
        height: Math.floor(Math.random() * 25) + 5,
      }),
      codAmount: isCOD ? orderValue : 0,
      orderValue,
      status: "pending",
    });
  }
  return orders;
}
