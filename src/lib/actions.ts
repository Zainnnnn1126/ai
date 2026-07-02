"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  merchants,
  users,
  products,
  complianceSwitches,
  platformLedger,
  predictionCache,
  regionalTickers,
  transactions,
  notificationRules,
  auditLogs,
  announcements,
  suppliers,
  purchaseOrders,
  storeNotes,
  supportTickets,
  vendorScorecards,
  storeSettings,
  activityFeed,
  salesReturns,
  apiKeys,
} from "@/db/schema";
import { eq, and, sql, gte, inArray, desc } from "drizzle-orm";
import {
  getSession,
  setSession,
  clearSession,
  createOtpSession,
  verifyOtp,
  getUserByPhone,
  requireRole,
  type SessionUser,
} from "@/lib/auth";
import { seedIfEmpty } from "@/lib/seed";
import { randomUUID } from "node:crypto";
import { auth as clerkAuth, clerkClient } from "@clerk/nextjs/server";

// ---------------------------------------------------------
// Ensure seed runs on first request (cheap check)
// ---------------------------------------------------------
export async function ensureSeeded() {
  await seedIfEmpty();
}

// ---------------------------------------------------------
// Auth actions
// ---------------------------------------------------------
export async function requestOtp(phone: string) {
  if (!/^\+?[0-9]{9,15}$/.test(phone.replace(/\s/g, ""))) {
    return { ok: false, error: "Invalid phone number" };
  }
  // Ensure seeded demo users exist
  await seedIfEmpty();
  const result = await createOtpSession(phone, "WHATSAPP");
  // Demo convenience: expose OTP in response. In production, never do this.
  return { ok: true, otp: result.otp, channel: "WHATSAPP" } as const;
}

export async function verifyAndLogin(phone: string, otp: string) {
  const valid = await verifyOtp(phone, otp);
  if (!valid) return { ok: false, error: "Invalid or expired OTP" };
  const info = await getUserByPhone(phone);
  if (!info) return { ok: false, error: "No account registered for this phone." };
  await setSession(info.session);
  const redirect = info.user.role === "ADMIN" ? "/admin" : "/vendor";
  return { ok: true, redirect, role: info.user.role };
}

export async function logout() {
  // Clear Clerk session (primary auth)
  try {
    const { sessionId } = await clerkAuth();
    if (sessionId) {
      const client = await clerkClient();
      await client.sessions.revokeSession(sessionId);
    }
  } catch {
    // Ignore Clerk errors — still clear local session
  }
  // Clear local session (legacy fallback)
  await clearSession();
}

export async function impersonateDemo(phone: string) {
  await seedIfEmpty();
  const info = await getUserByPhone(phone);
  if (!info) return { ok: false, error: "Demo account not found" };
  await setSession(info.session);
  const redirect = info.user.role === "ADMIN" ? "/admin" : "/vendor";
  return { ok: true, redirect };
}

// ---------------------------------------------------------
// Admin: KYC approvals
// ---------------------------------------------------------
export async function listPendingKyc() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db
    .select()
    .from(merchants)
    .where(inArray(merchants.kycStatus, ["PENDING", "UNDER_REVIEW"]))
    .orderBy(desc(merchants.createdAt));
}

export async function listAllMerchants() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db.select().from(merchants).orderBy(desc(merchants.createdAt));
}

export async function approveKyc(merchantId: string, notes?: string) {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  await db
    .update(merchants)
    .set({ kycStatus: "APPROVED", approvedAt: new Date(), kycNotes: notes ?? null })
    .where(eq(merchants.id, merchantId));
  revalidatePath("/admin");
  return { ok: true };
}

export async function rejectKyc(merchantId: string, notes: string) {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  await db
    .update(merchants)
    .set({ kycStatus: "REJECTED", kycNotes: notes })
    .where(eq(merchants.id, merchantId));
  revalidatePath("/admin");
  return { ok: true };
}

// ---------------------------------------------------------
// Admin: compliance switches
// ---------------------------------------------------------
export async function listComplianceSwitches() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db.select().from(complianceSwitches);
}

export async function toggleCompliance(id: string, enabled: boolean) {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  await db
    .update(complianceSwitches)
    .set({ enabled, updatedAt: new Date() })
    .where(eq(complianceSwitches.id, id));
  revalidatePath("/admin");
  return { ok: true };
}

// ---------------------------------------------------------
// Admin: ledger
// ---------------------------------------------------------
export async function listPlatformLedger() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  const rows = await db
    .select({
      id: platformLedger.id,
      merchantId: platformLedger.merchantId,
      month: platformLedger.month,
      grossGmv: platformLedger.grossGmv,
      commissionPct: platformLedger.commissionPct,
      commissionAmount: platformLedger.commissionAmount,
      saasTier: platformLedger.saasTier,
      saasFee: platformLedger.saasFee,
      merchantName: merchants.name,
      merchantType: merchants.type,
      merchantCity: merchants.city,
    })
    .from(platformLedger)
    .leftJoin(merchants, eq(platformLedger.merchantId, merchants.id))
    .orderBy(desc(platformLedger.month));
  return rows;
}

export async function listRegionalTickers() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db.select().from(regionalTickers).orderBy(regionalTickers.region, regionalTickers.category);
}

// ---------------------------------------------------------
// Vendor: inventory
// ---------------------------------------------------------
export async function listMyProducts() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(products)
    .where(eq(products.merchantId, s.merchantId))
    .orderBy(products.expiryDate);
}

export async function updateProductClearance(productId: string, push: boolean, discount: number) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");

  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, productId), eq(products.merchantId, s.merchantId)))
    .limit(1);
  if (!product) throw new Error("Product not found");

  let finalPush = push;
  const blocked = await getMarketplaceBlocks(s.merchantType ?? "KIRANA", product.scheduleClass);
  if (push && blocked.blocked) {
    finalPush = false;
  }

  await db
    .update(products)
    .set({
      pushToMarketplace: finalPush,
      clearanceDiscountPct: Math.max(0, Math.min(90, Math.round(discount))),
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));
  revalidatePath("/vendor");
  revalidatePath("/marketplace");
  return { ok: true, blocked: blocked.blocked, reason: blocked.reason };
}

async function getMarketplaceBlocks(merchantType: "KIRANA" | "MEDICAL", scheduleClass: string | null | undefined) {
  const switches = await db
    .select()
    .from(complianceSwitches)
    .where(eq(complianceSwitches.merchantType, merchantType));
  const map = new Map(switches.map((sw) => [sw.key, sw.enabled]));

  if (merchantType === "MEDICAL") {
    if (!map.get("allow_clearance_marketplace")) {
      return { blocked: true, reason: "Medical marketplace clearance is disabled by platform compliance." };
    }
    if (scheduleClass === "SCHEDULE_H" && map.get("block_schedule_h_on_marketplace")) {
      return { blocked: true, reason: "Schedule H drugs are hard-blocked from public clearance." };
    }
    if (scheduleClass === "SCHEDULE_X" && map.get("block_schedule_x_on_marketplace")) {
      return { blocked: true, reason: "Schedule X drugs are hard-blocked from public clearance." };
    }
    if (scheduleClass === "SCHEDULE_H1" && map.get("block_schedule_h_on_marketplace")) {
      return { blocked: true, reason: "Schedule H1 drugs are hard-blocked from public clearance." };
    }
  }
  if (merchantType === "KIRANA" && !map.get("allow_clearance_marketplace")) {
    return { blocked: true, reason: "Kirana marketplace clearance is disabled by platform compliance." };
  }
  return { blocked: false, reason: null };
}

export async function updateStock(productId: string, newQty: number) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db
    .update(products)
    .set({ quantity: Math.max(0, newQty), updatedAt: new Date() })
    .where(and(eq(products.id, productId), eq(products.merchantId, s.merchantId)));
  revalidatePath("/vendor");
  return { ok: true };
}

export async function scanBarcode(barcode: string) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) return { found: false };
  const [row] = await db
    .select()
    .from(products)
    .where(and(eq(products.barcode, barcode), eq(products.merchantId, s.merchantId)))
    .limit(1);
  if (!row) return { found: false };
  return { found: true, product: row };
}

// ---------------------------------------------------------
// Vendor: predictions
// ---------------------------------------------------------
export async function listMyPredictions() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  const rows = await db
    .select({
      id: predictionCache.id,
      productId: predictionCache.productId,
      forecastQty: predictionCache.forecastQty,
      confidence: predictionCache.confidence,
      reason: predictionCache.reason,
      productName: products.name,
      category: products.category,
      brand: products.brand,
      currentStock: products.quantity,
      reorderThreshold: products.reorderThreshold,
      expiryDate: products.expiryDate,
    })
    .from(predictionCache)
    .leftJoin(products, eq(predictionCache.productId, products.id))
    .where(eq(predictionCache.merchantId, s.merchantId))
    .orderBy(desc(predictionCache.confidence));
  return rows;
}

// ---------------------------------------------------------
// Vendor: sales analytics (last 30 days)
// ---------------------------------------------------------
export async function getMySalesSeries() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  const since = new Date(Date.now() - 30 * 86400000);
  const rows = await db
    .select({
      day: sql<string>`date_trunc('day', ${transactions.createdAt})::date::text`.as("day"),
      revenue: sql<string>`coalesce(sum(${transactions.total}), 0)`.as("revenue"),
      orders: sql<string>`count(*)::int`.as("orders"),
      units: sql<string>`coalesce(sum(${transactions.quantity}), 0)`.as("units"),
    })
    .from(transactions)
    .where(and(eq(transactions.merchantId, s.merchantId), gte(transactions.createdAt, since)))
    .groupBy(sql`date_trunc('day', ${transactions.createdAt})::date`)
    .orderBy(sql`date_trunc('day', ${transactions.createdAt})::date`);
  return rows.map((r) => ({
    day: r.day,
    revenue: parseFloat(r.revenue),
    orders: parseInt(r.orders, 10),
    units: parseInt(r.units, 10),
  }));
}

export async function getTopProducts() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  const since = new Date(Date.now() - 30 * 86400000);
  const rows = await db
    .select({
      productId: transactions.productId,
      name: products.name,
      category: products.category,
      brand: products.brand,
      units: sql<string>`coalesce(sum(${transactions.quantity}), 0)`.as("units"),
      revenue: sql<string>`coalesce(sum(${transactions.total}), 0)`.as("revenue"),
    })
    .from(transactions)
    .leftJoin(products, eq(transactions.productId, products.id))
    .where(and(eq(transactions.merchantId, s.merchantId), gte(transactions.createdAt, since)))
    .groupBy(transactions.productId, products.name, products.category, products.brand)
    .orderBy(desc(sql`sum(${transactions.total})`))
    .limit(8);
  return rows.map((r) => ({
    productId: r.productId,
    name: r.name ?? "Unknown",
    category: r.category ?? "",
    brand: r.brand ?? "",
    units: parseInt(r.units, 10),
    revenue: parseFloat(r.revenue),
  }));
}

// ---------------------------------------------------------
// Vendor: staff management (owner only)
// ---------------------------------------------------------
export async function listMyStaff() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  return db
    .select({
      id: users.id,
      name: users.name,
      phone: users.phone,
      role: users.role,
      accessLevel: users.accessLevel,
      passkeyEnabled: users.passkeyEnabled,
    })
    .from(users)
    .where(and(eq(users.merchantId, s.merchantId), eq(users.role, "VENDOR_CLERK")));
}

export async function addStaff(name: string, phone: string, access: "SCAN_ONLY" | "BILLING" | "FULL") {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  const existing = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (existing.length > 0) {
    return { ok: false, error: "Phone already registered" };
  }
  await db.insert(users).values({
    id: randomUUID(),
    name,
    phone,
    role: "VENDOR_CLERK",
    merchantId: s.merchantId,
    accessLevel: access,
    passkeyEnabled: false,
  });
  revalidatePath("/vendor");
  return { ok: true };
}

export async function removeStaff(userId: string) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db.delete(users).where(and(eq(users.id, userId), eq(users.merchantId, s.merchantId)));
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Marketplace (public)
// ---------------------------------------------------------
export async function listMarketplace(city?: string | null) {
  // Only approved merchants; only items flagged for marketplace; compliance guards applied
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      brand: products.brand,
      category: products.category,
      mrp: products.mrp,
      clearanceDiscountPct: products.clearanceDiscountPct,
      expiryDate: products.expiryDate,
      batchNumber: products.batchNumber,
      quantity: products.quantity,
      merchantId: products.merchantId,
      merchantName: merchants.name,
      merchantCity: merchants.city,
      merchantType: merchants.type,
      scheduleClass: products.scheduleClass,
      requiresPrescription: products.requiresPrescription,
    })
    .from(products)
    .innerJoin(merchants, eq(products.merchantId, merchants.id))
    .where(
      and(
        eq(products.pushToMarketplace, true),
        eq(merchants.kycStatus, "APPROVED"),
        gte(products.quantity, 1),
        city ? eq(merchants.city, city) : sql`true`
      )
    )
    .orderBy(products.expiryDate);

  // Apply compliance guardrail filter in JS as a safety net (admin switches)
  const filtered: typeof rows = [];
  for (const r of rows) {
    const block = await getMarketplaceBlocks(r.merchantType, r.scheduleClass);
    if (!block.blocked) filtered.push(r);
  }
  return filtered;
}

export async function listMarketplaceCities() {
  const rows = await db
    .select({ city: merchants.city })
    .from(merchants)
    .where(eq(merchants.kycStatus, "APPROVED"));
  return Array.from(new Set(rows.map((r) => r.city)));
}

// ---------------------------------------------------------
// Public: demo helper to list seed users (for login screen)
// ---------------------------------------------------------
export async function listDemoAccounts() {
  return db
    .select({
      id: users.id,
      name: users.name,
      phone: users.phone,
      role: users.role,
      merchantName: merchants.name,
      merchantType: merchants.type,
      merchantKycStatus: merchants.kycStatus,
    })
    .from(users)
    .leftJoin(merchants, eq(users.merchantId, merchants.id));
}

// ---------------------------------------------------------
// Notification rules (vendor)
// ---------------------------------------------------------
export async function listMyNotificationRules() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(notificationRules)
    .where(eq(notificationRules.merchantId, s.merchantId))
    .orderBy(notificationRules.eventType);
}

export async function createNotificationRule(
  channel: string,
  eventType: string,
  threshold: number | null,
  scheduleTime: string | null,
  scheduleDays: string | null,
  recipient: string,
  template: string | null
) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  const isEmail = channel === "EMAIL";
  await db.insert(notificationRules).values({
    id: randomUUID(),
    merchantId: s.merchantId,
    channel,
    eventType,
    enabled: true,
    threshold: threshold ?? null,
    scheduleTime: scheduleTime ?? null,
    scheduleDays: scheduleDays ?? null,
    recipientPhone: isEmail ? null : recipient,
    recipientEmail: isEmail ? recipient : null,
    messageTemplate: template ?? null,
  });
  revalidatePath("/vendor");
  return { ok: true };
}

export async function toggleNotificationRule(id: string, enabled: boolean) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db
    .update(notificationRules)
    .set({ enabled, updatedAt: new Date() })
    .where(and(eq(notificationRules.id, id), eq(notificationRules.merchantId, s.merchantId)));
  revalidatePath("/vendor");
  return { ok: true };
}

export async function deleteNotificationRule(id: string) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db
    .delete(notificationRules)
    .where(and(eq(notificationRules.id, id), eq(notificationRules.merchantId, s.merchantId)));
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Audit logs (admin + vendor)
// ---------------------------------------------------------
export async function logAudit(action: string, target: string) {
  const session = await getSession();
  if (!session) return;
  await db.insert(auditLogs).values({
    id: randomUUID(),
    actorId: session.id,
    actorName: session.name,
    actorRole: session.role,
    merchantId: session.merchantId,
    action,
    target,
  });
}

export async function listAdminAuditLogs() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
}

export async function listMyAuditLogs() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.merchantId, s.merchantId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(50);
}

// ---------------------------------------------------------
// Announcements (admin)
// ---------------------------------------------------------
export async function listAnnouncements(audience?: string | null) {
  return db
    .select()
    .from(announcements)
    .where(audience ? eq(announcements.audience, audience) : sql`true`)
    .orderBy(desc(announcements.createdAt));
}

export async function createAnnouncement(title: string, body: string, severity: string, audience: string) {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  await db.insert(announcements).values({
    id: randomUUID(),
    title,
    body,
    severity,
    audience,
  });
  revalidatePath("/admin");
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Suppliers (vendor)
// ---------------------------------------------------------
export async function listMySuppliers() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(suppliers)
    .where(eq(suppliers.merchantId, s.merchantId))
    .orderBy(suppliers.name);
}

export async function addSupplier(name: string, contactPerson: string, phone: string, email: string, category: string, leadTimeDays: number) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db.insert(suppliers).values({
    id: randomUUID(),
    merchantId: s.merchantId,
    name,
    contactPerson: contactPerson || null,
    phone: phone || null,
    email: email || null,
    category: category || null,
    leadTimeDays,
  });
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Purchase orders (vendor)
// ---------------------------------------------------------
export async function listMyPurchaseOrders() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  return db
    .select({
      id: purchaseOrders.id,
      status: purchaseOrders.status,
      totalAmount: purchaseOrders.totalAmount,
      itemCount: purchaseOrders.itemCount,
      notes: purchaseOrders.notes,
      expectedDate: purchaseOrders.expectedDate,
      createdAt: purchaseOrders.createdAt,
      supplierName: suppliers.name,
    })
    .from(purchaseOrders)
    .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
    .where(eq(purchaseOrders.merchantId, s.merchantId))
    .orderBy(desc(purchaseOrders.createdAt));
}

export async function createPurchaseOrder(totalAmount: number, itemCount: number, notes: string) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db.insert(purchaseOrders).values({
    id: randomUUID(),
    merchantId: s.merchantId,
    status: "DRAFT",
    totalAmount: totalAmount.toFixed(2),
    itemCount,
    notes,
  });
  await logAudit("CREATE_PO", `${itemCount} items, ₹${totalAmount.toFixed(0)}`);
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Store notes / memos (vendor)
// ---------------------------------------------------------
export async function listMyNotes() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(storeNotes)
    .where(eq(storeNotes.merchantId, s.merchantId))
    .orderBy(desc(storeNotes.pinned), desc(storeNotes.createdAt));
}

export async function createNote(title: string, body: string, pinned: boolean) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db.insert(storeNotes).values({
    id: randomUUID(),
    merchantId: s.merchantId,
    authorId: s.id,
    authorName: s.name,
    title,
    body,
    pinned,
  });
  revalidatePath("/vendor");
  return { ok: true };
}

export async function deleteNote(id: string) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  await db
    .delete(storeNotes)
    .where(and(eq(storeNotes.id, id), eq(storeNotes.merchantId, s.merchantId)));
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Store settings (vendor)
// ---------------------------------------------------------
export async function getMyStoreSettings() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return null;
  const [row] = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.merchantId, s.merchantId))
    .limit(1);
  return row ?? null;
}

export async function updateStoreSettings(updates: {
  openTime?: string;
  closeTime?: string;
  taxRatePct?: number;
  gstNumber?: string;
  deliveryRadiusKm?: number;
  enableDelivery?: boolean;
}) {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) throw new Error("No merchant");
  const existing = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.merchantId, s.merchantId))
    .limit(1);
  if (existing.length === 0) {
    await db.insert(storeSettings).values({
      id: randomUUID(),
      merchantId: s.merchantId,
      openTime: updates.openTime ?? "09:00",
      closeTime: updates.closeTime ?? "21:00",
      taxRatePct: (updates.taxRatePct ?? 5).toFixed(2),
      gstNumber: updates.gstNumber ?? null,
      deliveryRadiusKm: updates.deliveryRadiusKm ?? 3,
      enableDelivery: updates.enableDelivery ?? false,
    });
  } else {
    await db
      .update(storeSettings)
      .set({
        ...(updates.openTime !== undefined && { openTime: updates.openTime }),
        ...(updates.closeTime !== undefined && { closeTime: updates.closeTime }),
        ...(updates.taxRatePct !== undefined && { taxRatePct: updates.taxRatePct.toFixed(2) }),
        ...(updates.gstNumber !== undefined && { gstNumber: updates.gstNumber }),
        ...(updates.deliveryRadiusKm !== undefined && { deliveryRadiusKm: updates.deliveryRadiusKm }),
        ...(updates.enableDelivery !== undefined && { enableDelivery: updates.enableDelivery }),
        updatedAt: new Date(),
      })
      .where(eq(storeSettings.merchantId, s.merchantId));
  }
  revalidatePath("/vendor");
  return { ok: true };
}

// ---------------------------------------------------------
// Support tickets (admin)
// ---------------------------------------------------------
export async function listAllTickets() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
}

export async function updateTicketStatus(id: string, status: string) {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  await db
    .update(supportTickets)
    .set({ status, updatedAt: new Date() })
    .where(eq(supportTickets.id, id));
  revalidatePath("/admin");
  return { ok: true };
}

// ---------------------------------------------------------
// Vendor scorecards (admin)
// ---------------------------------------------------------
export async function listAllScorecards() {
  const session = await getSession();
  const s = requireRole(session, ["ADMIN"]);
  void s;
  return db
    .select({
      id: vendorScorecards.id,
      month: vendorScorecards.month,
      fulfillmentScore: vendorScorecards.fulfillmentScore,
      accuracyScore: vendorScorecards.accuracyScore,
      complianceScore: vendorScorecards.complianceScore,
      responseScore: vendorScorecards.responseScore,
      overallScore: vendorScorecards.overallScore,
      merchantName: merchants.name,
      merchantType: merchants.type,
      merchantCity: merchants.city,
    })
    .from(vendorScorecards)
    .leftJoin(merchants, eq(vendorScorecards.merchantId, merchants.id))
    .orderBy(desc(vendorScorecards.overallScore));
}

// ---------------------------------------------------------
// Sales returns (vendor)
// ---------------------------------------------------------
export async function listMyReturns() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  return db
    .select({
      id: salesReturns.id,
      quantity: salesReturns.quantity,
      refundAmount: salesReturns.refundAmount,
      reason: salesReturns.reason,
      createdAt: salesReturns.createdAt,
      productName: products.name,
    })
    .from(salesReturns)
    .leftJoin(products, eq(salesReturns.productId, products.id))
    .where(eq(salesReturns.merchantId, s.merchantId))
    .orderBy(desc(salesReturns.createdAt));
}

// ---------------------------------------------------------
// Activity feed (vendor + admin)
// ---------------------------------------------------------
export async function listMyActivityFeed() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER", "VENDOR_CLERK"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(activityFeed)
    .where(eq(activityFeed.merchantId, s.merchantId))
    .orderBy(desc(activityFeed.createdAt))
    .limit(30);
}

export async function postActivity(action: string, target: string) {
  const session = await getSession();
  if (!session?.merchantId) return;
  await db.insert(activityFeed).values({
    id: randomUUID(),
    merchantId: session.merchantId,
    actorName: session.name,
    action,
    target,
  });
}

// ---------------------------------------------------------
// API keys (vendor)
// ---------------------------------------------------------
export async function listMyApiKeys() {
  const session = await getSession();
  const s = requireRole(session, ["VENDOR_OWNER"]);
  if (!s.merchantId) return [];
  return db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.merchantId, s.merchantId))
    .orderBy(desc(apiKeys.createdAt));
}
