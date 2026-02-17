import { pgTable, text, serial, integer, boolean, timestamp, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === PRODUCTS ===
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
});

// === LOCATIONS (Bins) ===
export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  block: text("block").notNull(), // e.g., "A", "B"
  name: text("name").notNull().unique(), // e.g., "A-01-01"
  type: text("type").default("storage"), // storage, receiving
});

// === PURCHASE ORDERS (Inbound) ===
export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  supplier: text("supplier").notNull(),
  orderDate: date("order_date").defaultNow(),
  status: text("status").default("pending"), // pending, received, completed
});

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: serial("id").primaryKey(),
  purchaseOrderId: integer("purchase_order_id").references(() => purchaseOrders.id),
  productId: integer("product_id").references(() => products.id),
  expectedQuantity: integer("expected_quantity").notNull(),
  lotNumber: text("lot_number"), // Expected lot number if known
  receivedQuantity: integer("received_quantity").default(0),
});

// === INVENTORY (Pallets/Stock) ===
export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").references(() => locations.id),
  productId: integer("product_id").references(() => products.id),
  quantity: integer("quantity").notNull(),
  lotNumber: text("lot_number").notNull(),
  palletId: text("pallet_id").notNull().unique(), // Unique barcode for the pallet
  labelPrinted: boolean("label_printed").default(false),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === RELATIONS ===
export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  order: one(purchaseOrders, {
    fields: [purchaseOrderItems.purchaseOrderId],
    references: [purchaseOrders.id],
  }),
  product: one(products, {
    fields: [purchaseOrderItems.productId],
    references: [products.id],
  }),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  location: one(locations, {
    fields: [inventory.locationId],
    references: [locations.id],
  }),
  product: one(products, {
    fields: [inventory.productId],
    references: [products.id],
  }),
}));

// === ZOD SCHEMAS ===
export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export const insertLocationSchema = createInsertSchema(locations).omit({ id: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, orderDate: true });
export const insertPurchaseOrderItemSchema = createInsertSchema(purchaseOrderItems).omit({ id: true });
export const insertInventorySchema = createInsertSchema(inventory).omit({ id: true, updatedAt: true });

// === EXPLICIT API CONTRACT TYPES ===
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type InsertInventory = z.infer<typeof insertInventorySchema>;
export type CreateInventoryRequest = InsertInventory;
export type UpdateInventoryRequest = Partial<InsertInventory>;

// === TYPES ===
export type Product = typeof products.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InventoryItem = typeof inventory.$inferSelect;

export type InventoryWithDetails = InventoryItem & {
  product: Product;
  location: Location;
};

export type POItemWithDetails = PurchaseOrderItem & {
  product: Product;
};
