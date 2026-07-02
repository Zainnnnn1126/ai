import { pgTable, text, timestamp, integer, boolean, numeric, index } from "drizzle-orm/pg-core";
import { merchants, products, users } from "./schema";

// ---------- Consumer orders ----------
export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    consumerId: text("consumer_id").notNull(),
    merchantId: text("merchant_id")
      .notNull()
      .references(() => merchants.id),
    status: text("status").notNull().default("pending"), // pending | confirmed | packed | out_for_delivery | delivered | cancelled
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
    deliveryAddress: text("delivery_address").notNull(),
    deliveryLat: text("delivery_lat"),
    deliveryLng: text("delivery_lng"),
    consumerPhone: text("consumer_phone"),
    consumerName: text("consumer_name"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("orders_merchant_idx").on(t.merchantId), index("orders_consumer_idx").on(t.consumerId), index("orders_status_idx").on(t.status)]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    productName: text("product_name").notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)]
);

// ---------- Consumer reviews ----------
export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    consumerId: text("consumer_id").notNull(),
    merchantId: text("merchant_id")
      .notNull()
      .references(() => merchants.id),
    rating: integer("rating").notNull(), // 1-5
    comment: text("comment"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("reviews_merchant_idx").on(t.merchantId)]
);

// ---------- Schedule H drug logs (compliance) ----------
export const scheduleHLogs = pgTable(
  "schedule_h_logs",
  {
    id: text("id").primaryKey(),
    merchantId: text("merchant_id")
      .notNull()
      .references(() => merchants.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    productName: text("product_name").notNull(),
    patientName: text("patient_name").notNull(),
    doctorName: text("doctor_name").notNull(),
    prescriptionUrl: text("prescription_url"),
    quantity: integer("quantity").notNull(),
    soldBy: text("sold_by").references(() => users.id),
    soldAt: timestamp("sold_at").notNull().defaultNow(),
  },
  (t) => [index("schedule_h_merchant_idx").on(t.merchantId), index("schedule_h_sold_idx").on(t.soldAt)]
);
