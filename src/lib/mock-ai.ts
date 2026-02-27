// AI Shipping Assistant - Mock AI engine for courier recommendations,
// delivery predictions, route optimization, and fraud detection

export interface ShipmentInfo {
  weightKg: number;
  destination: string;
  destPincode: string;
  originPincode?: string;
  codAmount: number;
  orderValue: number;
  speed?: "standard" | "express" | "economy";
}

export interface CourierRecommendation {
  courier: string;
  courierName: string;
  score: number;
  rate: number;
  estimatedDays: number;
  successRate: number;
  reasons: string[];
  confidence: number;
}

export interface DeliveryPrediction {
  estimatedDays: number;
  estimatedDate: string;
  confidence: number;
  factors: string[];
  range: { min: number; max: number };
}

export interface RouteStop {
  id: string;
  address: string;
  city: string;
  pincode: string;
  lat?: number;
  lng?: number;
}

export interface OptimizedRoute {
  stops: RouteStop[];
  totalDistance: number;
  totalTime: number;
  savings: { distanceSaved: number; timeSaved: number };
}

export interface FraudRiskResult {
  score: number;
  level: "low" | "medium" | "high" | "critical";
  flags: string[];
  recommendation: string;
}

// Courier profiles for AI scoring
const courierCapabilities: Record<string, {
  name: string;
  baseRate: number;
  perKg: number;
  minDays: number;
  maxDays: number;
  successRate: number;
  codCharge: number;
  strengths: string[];
  weakZones: string[];
  expressAvailable: boolean;
  maxWeight: number;
}> = {
  delhivery: {
    name: "Delhivery",
    baseRate: 35,
    perKg: 15,
    minDays: 4,
    maxDays: 6,
    successRate: 92,
    codCharge: 25,
    strengths: ["tier2_cities", "bulk_volume", "economy"],
    weakZones: ["northeast", "jk"],
    expressAvailable: true,
    maxWeight: 30,
  },
  bluedart: {
    name: "BlueDart",
    baseRate: 65,
    perKg: 28,
    minDays: 2,
    maxDays: 3,
    successRate: 97,
    codCharge: 35,
    strengths: ["express", "metro", "high_value", "reliability"],
    weakZones: [],
    expressAvailable: true,
    maxWeight: 50,
  },
  dtdc: {
    name: "DTDC",
    baseRate: 42,
    perKg: 18,
    minDays: 3,
    maxDays: 5,
    successRate: 89,
    codCharge: 30,
    strengths: ["south_india", "medium_weight", "balanced"],
    weakZones: ["northeast"],
    expressAvailable: true,
    maxWeight: 35,
  },
  ecom_express: {
    name: "Ecom Express",
    baseRate: 28,
    perKg: 12,
    minDays: 5,
    maxDays: 7,
    successRate: 85,
    codCharge: 20,
    strengths: ["economy", "cod_specialist", "rural"],
    weakZones: ["metro_express"],
    expressAvailable: false,
    maxWeight: 25,
  },
};

// Zone detection helpers
const metroZones = ["11", "40", "56", "60", "50", "41"];
const southZones = ["56", "60", "50", "67", "68", "69"];
const northeastZones = ["78", "79", "80", "81", "82", "83"];
const jkZones = ["18", "19"];

function getZone(pincode: string): string {
  const prefix = pincode.substring(0, 2);
  if (metroZones.includes(prefix)) return "metro";
  if (southZones.includes(prefix)) return "south";
  if (northeastZones.includes(prefix)) return "northeast";
  if (jkZones.includes(prefix)) return "jk";
  if (parseInt(prefix) >= 20 && parseInt(prefix) <= 40) return "west";
  if (parseInt(prefix) >= 40 && parseInt(prefix) <= 55) return "central";
  return "north";
}

function getZoneDistance(origin: string, dest: string): number {
  const originPrefix = parseInt(origin.substring(0, 2));
  const destPrefix = parseInt(dest.substring(0, 2));
  return Math.abs(originPrefix - destPrefix);
}

/**
 * recommendCourier - AI-powered courier recommendation
 * Analyzes shipment attributes to score and rank couriers
 */
export function recommendCourier(shipment: ShipmentInfo): CourierRecommendation[] {
  const originPincode = shipment.originPincode || "400001";
  const destZone = getZone(shipment.destPincode);
  const zoneDistance = getZoneDistance(originPincode, shipment.destPincode);
  const isCOD = shipment.codAmount > 0;
  const isHighValue = shipment.orderValue > 3000;
  const isHeavy = shipment.weightKg > 5;
  const speed = shipment.speed || "standard";

  const recommendations: CourierRecommendation[] = Object.entries(courierCapabilities).map(
    ([key, courier]) => {
      let score = 50; // base score
      const reasons: string[] = [];

      // Weight capability check
      if (shipment.weightKg > courier.maxWeight) {
        score -= 30;
        reasons.push(`Exceeds weight limit of ${courier.maxWeight}kg`);
      } else if (shipment.weightKg < courier.maxWeight * 0.3) {
        score += 5;
        reasons.push("Well within weight capacity");
      }

      // Speed matching
      if (speed === "express") {
        if (courier.expressAvailable && courier.minDays <= 3) {
          score += 20;
          reasons.push("Express delivery available");
        } else {
          score -= 15;
          reasons.push("Limited express capability");
        }
      } else if (speed === "economy") {
        if (courier.strengths.includes("economy")) {
          score += 15;
          reasons.push("Optimized for economy shipping");
        }
      }

      // Cost efficiency
      const estimatedRate =
        courier.baseRate +
        shipment.weightKg * courier.perKg +
        (isCOD ? courier.codCharge : 0);
      const zoneMultiplier = 1 + zoneDistance * 0.01;
      const finalRate = Math.round(estimatedRate * zoneMultiplier);

      // Lower rate gets higher score
      const rateScore = Math.max(0, 30 - (finalRate / 10));
      score += rateScore;

      // Zone strength matching
      if (destZone === "south" && courier.strengths.includes("south_india")) {
        score += 10;
        reasons.push("Strong network in South India");
      }
      if (destZone === "metro" && courier.strengths.includes("metro")) {
        score += 10;
        reasons.push("Excellent metro delivery network");
      }
      if ((destZone === "northeast" && courier.weakZones.includes("northeast")) ||
          (destZone === "jk" && courier.weakZones.includes("jk"))) {
        score -= 15;
        reasons.push(`Limited coverage in ${destZone.toUpperCase()} region`);
      }

      // COD handling
      if (isCOD) {
        if (courier.strengths.includes("cod_specialist")) {
          score += 12;
          reasons.push("COD delivery specialist with high collection rate");
        }
        // Prefer higher success rate for COD
        score += (courier.successRate - 85) * 0.5;
      }

      // High value items need reliable couriers
      if (isHighValue) {
        if (courier.strengths.includes("high_value") || courier.strengths.includes("reliability")) {
          score += 10;
          reasons.push("Trusted for high-value shipments");
        }
        score += (courier.successRate - 90) * 1.5;
      }

      // Reliability bonus
      score += (courier.successRate - 85) * 0.8;
      if (courier.successRate >= 95) {
        reasons.push(`Industry-leading ${courier.successRate}% success rate`);
      } else if (courier.successRate >= 90) {
        reasons.push(`Reliable ${courier.successRate}% success rate`);
      }

      // Heavy shipment handling
      if (isHeavy && courier.strengths.includes("medium_weight")) {
        score += 5;
        reasons.push("Good heavy shipment handling");
      }

      // Estimate delivery days with slight randomization
      const dayRange = courier.maxDays - courier.minDays;
      const zoneFactor = Math.min(2, Math.floor(zoneDistance / 15));
      const estimatedDays = courier.minDays + Math.floor(dayRange * 0.5) + zoneFactor;

      // Normalize score to 0-100
      const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

      // Confidence based on data quality
      const confidence = Math.min(95, 70 + normalizedScore * 0.25);

      return {
        courier: key,
        courierName: courier.name,
        score: normalizedScore,
        rate: finalRate,
        estimatedDays: Math.max(courier.minDays, Math.min(courier.maxDays + 2, estimatedDays)),
        successRate: courier.successRate + (Math.random() * 2 - 1),
        reasons: reasons.slice(0, 3),
        confidence: parseFloat(confidence.toFixed(1)),
      };
    }
  );

  // Sort by score descending
  recommendations.sort((a, b) => b.score - a.score);

  return recommendations;
}

/**
 * predictDeliveryTime - ETA prediction based on route analysis
 */
export function predictDeliveryTime(
  origin: string,
  destination: string,
  courier: string
): DeliveryPrediction {
  const profile = courierCapabilities[courier];
  if (!profile) {
    return {
      estimatedDays: 5,
      estimatedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      confidence: 50,
      factors: ["Unknown courier - using default estimate"],
      range: { min: 3, max: 7 },
    };
  }

  const factors: string[] = [];
  const zoneDistance = getZoneDistance(origin, destination);
  const originZone = getZone(origin);
  const destZone = getZone(destination);

  // Base estimation
  let baseDays = profile.minDays + Math.floor((profile.maxDays - profile.minDays) * 0.5);
  let confidence = 85;

  // Distance factor
  if (zoneDistance <= 5) {
    factors.push("Same zone delivery - faster transit");
    baseDays = Math.max(profile.minDays, baseDays - 1);
    confidence += 5;
  } else if (zoneDistance <= 15) {
    factors.push("Adjacent zone - standard transit time");
  } else {
    factors.push("Cross-country route - extended transit");
    baseDays += 1;
    confidence -= 5;
  }

  // Metro to metro is faster
  if (originZone === "metro" && destZone === "metro") {
    factors.push("Metro-to-metro: well-connected route");
    baseDays = Math.max(profile.minDays, baseDays - 1);
    confidence += 3;
  }

  // Remote areas are slower
  if (destZone === "northeast" || destZone === "jk") {
    factors.push("Remote destination: limited connectivity");
    baseDays += 2;
    confidence -= 10;
  }

  // Weekend/holiday factor (simplified)
  const today = new Date();
  const dayOfWeek = today.getDay();
  if (dayOfWeek === 5 || dayOfWeek === 6) {
    factors.push("Weekend booking: may start processing Monday");
    baseDays += 1;
  }

  // Seasonal factor
  const month = today.getMonth();
  if (month === 10 || month === 11) {
    factors.push("Peak festive season: possible delays");
    baseDays += 1;
    confidence -= 5;
  }

  const estimatedDate = new Date(Date.now() + baseDays * 24 * 60 * 60 * 1000);

  return {
    estimatedDays: baseDays,
    estimatedDate: estimatedDate.toISOString(),
    confidence: Math.max(50, Math.min(95, confidence)),
    factors,
    range: {
      min: Math.max(1, baseDays - 1),
      max: baseDays + 2,
    },
  };
}

/**
 * optimizeRoute - Suggests optimal delivery route order using
 * a nearest-neighbor heuristic on pin code distances
 */
export function optimizeRoute(stops: RouteStop[]): OptimizedRoute {
  if (stops.length <= 1) {
    return {
      stops,
      totalDistance: 0,
      totalTime: 0,
      savings: { distanceSaved: 0, timeSaved: 0 },
    };
  }

  // Calculate pseudo-distance between two stops based on pincode
  function distance(a: RouteStop, b: RouteStop): number {
    const pA = parseInt(a.pincode.substring(0, 3));
    const pB = parseInt(b.pincode.substring(0, 3));
    return Math.abs(pA - pB) * 10 + Math.abs(a.pincode.charCodeAt(3) - b.pincode.charCodeAt(3)) * 2;
  }

  // Calculate original route distance
  let originalDistance = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    originalDistance += distance(stops[i], stops[i + 1]);
  }

  // Nearest-neighbor heuristic
  const optimized: RouteStop[] = [];
  const remaining = [...stops];

  // Start from the first stop
  let current = remaining.shift()!;
  optimized.push(current);

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const d = distance(current, remaining[i]);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    current = remaining.splice(nearestIdx, 1)[0];
    optimized.push(current);
  }

  // Calculate optimized route distance
  let optimizedDistance = 0;
  for (let i = 0; i < optimized.length - 1; i++) {
    optimizedDistance += distance(optimized[i], optimized[i + 1]);
  }

  // Estimate time: ~30 min per stop + travel time
  const originalTime = stops.length * 30 + originalDistance * 0.5;
  const optimizedTime = optimized.length * 30 + optimizedDistance * 0.5;

  return {
    stops: optimized,
    totalDistance: optimizedDistance,
    totalTime: Math.round(optimizedTime),
    savings: {
      distanceSaved: Math.max(0, originalDistance - optimizedDistance),
      timeSaved: Math.max(0, Math.round(originalTime - optimizedTime)),
    },
  };
}

/**
 * detectFraudRisk - Fraud scoring for COD orders
 * Returns risk score 0-100 and flags
 */
export function detectFraudRisk(order: {
  codAmount: number;
  orderValue: number;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress: string;
  customerName: string;
}): FraudRiskResult {
  let score = 0;
  const flags: string[] = [];

  // COD amount checks
  if (order.codAmount <= 0) {
    return {
      score: 0,
      level: "low",
      flags: ["Prepaid order - no COD fraud risk"],
      recommendation: "No action needed. Prepaid orders carry minimal fraud risk.",
    };
  }

  // High COD amount
  if (order.codAmount > 5000) {
    score += 15;
    flags.push("High COD amount (above 5000 INR)");
  }
  if (order.codAmount > 10000) {
    score += 20;
    flags.push("Very high COD amount (above 10000 INR)");
  }

  // COD amount vs order value mismatch
  if (order.codAmount > order.orderValue * 1.1) {
    score += 25;
    flags.push("COD amount exceeds order value");
  }

  // Phone number validation
  if (!order.customerPhone || order.customerPhone.length < 10) {
    score += 15;
    flags.push("Missing or invalid phone number");
  }

  // Email validation
  if (!order.customerEmail || !order.customerEmail.includes("@")) {
    score += 10;
    flags.push("Missing or invalid email address");
  }

  // Address analysis
  let address: any = {};
  try {
    address = typeof order.shippingAddress === "string"
      ? JSON.parse(order.shippingAddress)
      : order.shippingAddress;
  } catch {
    score += 10;
    flags.push("Unable to parse shipping address");
  }

  // Remote area + high COD = higher risk
  if (address.pincode) {
    const zone = getZone(address.pincode);
    if ((zone === "northeast" || zone === "jk") && order.codAmount > 2000) {
      score += 15;
      flags.push("High COD to remote/restricted area");
    }
  }

  // Short/generic customer name
  if (order.customerName.length < 4) {
    score += 10;
    flags.push("Very short customer name");
  }

  // Common test/fraud name patterns
  const suspiciousNames = ["test", "asdf", "xyz", "abc", "demo", "fake"];
  if (suspiciousNames.some(n => order.customerName.toLowerCase().includes(n))) {
    score += 30;
    flags.push("Suspicious customer name pattern detected");
  }

  // Normalize score
  score = Math.min(100, score);

  // Determine risk level
  let level: FraudRiskResult["level"];
  let recommendation: string;

  if (score <= 20) {
    level = "low";
    recommendation = "Order appears legitimate. Proceed with normal processing.";
  } else if (score <= 45) {
    level = "medium";
    recommendation = "Some risk indicators detected. Consider verifying customer phone before shipping.";
  } else if (score <= 70) {
    level = "high";
    recommendation = "Multiple risk factors. Strongly recommend phone verification and consider converting to prepaid.";
  } else {
    level = "critical";
    recommendation = "Critical fraud risk. Do not ship without thorough verification. Consider rejecting COD for this order.";
  }

  return { score, level, flags, recommendation };
}
