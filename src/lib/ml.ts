import { db } from "@/db";
import { transactions } from "@/db/schema";
import { eq, gte, sql, and } from "drizzle-orm";

interface DemandPrediction {
  quantity: number;
  confidence: number;
  reason: string;
}

/**
 * Predicts product demand for a given merchant.
 * Tries to call an external ML service if ML_SERVICE_URL is set.
 * Falls back to a simple 30-day sales average.
 */
export async function predictProductDemand(
  merchantId: string,
  productId: string,
  days?: number
): Promise<DemandPrediction> {
  const lookbackDays = days ?? 30;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - lookbackDays);

  const mlServiceUrl = process.env.ML_SERVICE_URL;

  // Attempt external ML service
  if (mlServiceUrl) {
    try {
      const response = await fetch(
        `${mlServiceUrl}/predict-demand`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ merchantId, productId, days: lookbackDays }),
          signal: AbortSignal.timeout(5_000),
        }
      );

      if (response.ok) {
        const data = await response.json();
        return {
          quantity: data.quantity ?? 0,
          confidence: data.confidence ?? 0,
          reason: data.reason ?? "ML model prediction",
        };
      }
    } catch {
      // Fall through to JS fallback
    }
  }

  // JS fallback: average daily sales from last N days
  try {
    const result = await db
      .select({
        totalQty: sql<number>`COALESCE(SUM(${transactions.quantity}), 0)`,
        dayCount: sql<number>`COUNT(DISTINCT DATE(${transactions.createdAt}))`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.merchantId, merchantId),
          eq(transactions.productId, productId),
          gte(transactions.createdAt, cutoff)
        )
      )
      .then((rows) => rows[0]);

    const activeDays = Math.max(result?.dayCount ?? 1, 1);
    const totalQty = result?.totalQty ?? 0;
    const avgDaily = totalQty / activeDays;

    return {
      quantity: Math.round(avgDaily * lookbackDays),
      confidence: 0.5, // moderate confidence for simple average
      reason: `Simple average of ${avgDaily.toFixed(1)} units/day over last ${activeDays} active days`,
    };
  } catch (err) {
    console.error("[ml] Failed to calculate demand:", err);
    return {
      quantity: 0,
      confidence: 0,
      reason: "Failed to compute prediction",
    };
  }
}