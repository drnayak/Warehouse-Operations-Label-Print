import { db } from "./db";
import {
  products,
  locations,
  inventory,
  purchaseOrders,
  purchaseOrderItems,
  type Product,
  type Location,
  type InventoryItem,
  type PurchaseOrder,
  type PurchaseOrderItem,
  type InsertProduct,
  type InsertLocation,
  type InsertInventory,
  type InventoryWithDetails,
  type POItemWithDetails
} from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";

export interface IStorage {
  // Products
  getProducts(): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  
  // Locations
  getLocations(): Promise<Location[]>;
  createLocation(location: InsertLocation): Promise<Location>;
  
  // Inventory
  getInventory(filters?: { block?: string; locationId?: number; productId?: number }): Promise<InventoryWithDetails[]>;
  createInventory(item: InsertInventory): Promise<InventoryItem>;
  markInventoryPrinted(ids: number[]): Promise<void>;
  
  // Purchase Orders
  getPurchaseOrders(): Promise<PurchaseOrder[]>;
  getPurchaseOrderItems(poId: number): Promise<POItemWithDetails[]>;
}

export class DatabaseStorage implements IStorage {
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations);
  }

  async createLocation(location: InsertLocation): Promise<Location> {
    const [newLocation] = await db.insert(locations).values(location).returning();
    return newLocation;
  }

  async getInventory(filters?: { block?: string; locationId?: number; productId?: number }): Promise<InventoryWithDetails[]> {
    let query = db.query.inventory.findMany({
      with: {
        product: true,
        location: true,
      },
    });
    
    // Note: Drizzle's query builder is cleaner, but for dynamic filters on joined tables (like location.block),
    // we might need to filter in memory or use the query builder differently. 
    // For simplicity with the 'query' API, we'll fetch and filter if complex, or use standard select for better perf.
    
    // Let's use the standard select with joins for better filtering
    let qb = db.select().from(inventory)
      .leftJoin(products, eq(inventory.productId, products.id))
      .leftJoin(locations, eq(inventory.locationId, locations.id));

    const conditions = [];
    if (filters?.locationId) conditions.push(eq(inventory.locationId, filters.locationId));
    if (filters?.productId) conditions.push(eq(inventory.productId, filters.productId));
    if (filters?.block) conditions.push(eq(locations.block, filters.block));
    
    if (conditions.length > 0) {
      qb.where(and(...conditions));
    }
    
    const rows = await qb;
    
    return rows.map(row => ({
      ...row.inventory,
      product: row.products!,
      location: row.locations!,
    }));
  }

  async createInventory(item: InsertInventory): Promise<InventoryItem> {
    const [newItem] = await db.insert(inventory).values(item).returning();
    return newItem;
  }

  async markInventoryPrinted(ids: number[]): Promise<void> {
    if (ids.length === 0) return;
    await db.update(inventory)
      .set({ labelPrinted: true })
      .where(inArray(inventory.id, ids));
  }

  async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    return await db.select().from(purchaseOrders);
  }

  async getPurchaseOrderItems(poId: number): Promise<POItemWithDetails[]> {
    const rows = await db.select().from(purchaseOrderItems)
      .leftJoin(products, eq(purchaseOrderItems.productId, products.id))
      .where(eq(purchaseOrderItems.purchaseOrderId, poId));
      
    return rows.map(row => ({
      ...row.purchase_order_items,
      product: row.products!,
    }));
  }
}

export const storage = new DatabaseStorage();
