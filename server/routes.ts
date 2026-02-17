import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { db } from "./db";
import { purchaseOrders, purchaseOrderItems } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Products
  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.post(api.products.create.path, async (req, res) => {
    const product = await storage.createProduct(req.body);
    res.status(201).json(product);
  });

  // Locations
  app.get(api.locations.list.path, async (req, res) => {
    const locations = await storage.getLocations();
    res.json(locations);
  });

  app.post(api.locations.create.path, async (req, res) => {
    const location = await storage.createLocation(req.body);
    res.status(201).json(location);
  });

  // Inventory
  app.get(api.inventory.list.path, async (req, res) => {
    const block = typeof req.query.block === 'string' ? req.query.block : undefined;
    const locationId = req.query.locationId ? Number(req.query.locationId) : undefined;
    const productId = req.query.productId ? Number(req.query.productId) : undefined;
    
    const items = await storage.getInventory({ block, locationId, productId });
    res.json(items);
  });

  app.post(api.inventory.create.path, async (req, res) => {
    const item = await storage.createInventory(req.body);
    res.status(201).json(item);
  });
  
  app.patch(api.inventory.markPrinted.path, async (req, res) => {
    await storage.markInventoryPrinted(req.body.ids);
    res.json({ success: true });
  });

  // Purchase Orders
  app.get(api.purchaseOrders.list.path, async (req, res) => {
    const orders = await storage.getPurchaseOrders();
    res.json(orders);
  });

  app.get(api.purchaseOrders.getItems.path, async (req, res) => {
    const items = await storage.getPurchaseOrderItems(Number(req.params.id));
    res.json(items);
  });
  
  // Seed data endpoint (optional, or call on startup)
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const products = await storage.getProducts();
  if (products.length === 0) {
    console.log("Seeding database...");
    
    // Create Products
    const p1 = await storage.createProduct({ sku: "PROD-001", name: "Wireless Widget", description: "High quality widget" });
    const p2 = await storage.createProduct({ sku: "PROD-002", name: "Super Gadget", description: "The best gadget" });
    const p3 = await storage.createProduct({ sku: "PROD-003", name: "Mega Component", description: "Industrial component" });
    
    // Create Locations
    const blocks = ["A", "B", "C"];
    for (const block of blocks) {
      for (let i = 1; i <= 5; i++) {
        await storage.createLocation({ 
          block, 
          name: `${block}-01-0${i}`,
          type: "storage"
        });
      }
    }
    const locs = await storage.getLocations();
    
    // Create Inventory
    await storage.createInventory({ 
      locationId: locs[0].id, 
      productId: p1.id, 
      quantity: 100, 
      lotNumber: "LOT-2023-001",
      palletId: "PAL-001"
    });
    
    await storage.createInventory({ 
      locationId: locs[1].id, 
      productId: p2.id, 
      quantity: 50, 
      lotNumber: "LOT-2023-002",
      palletId: "PAL-002"
    });

    await storage.createInventory({ 
      locationId: locs[2].id, 
      productId: p3.id, 
      quantity: 75, 
      lotNumber: "LOT-2023-003",
      palletId: "PAL-003"
    });

    await storage.createInventory({ 
      locationId: locs[3].id, 
      productId: p1.id, 
      quantity: 200, 
      lotNumber: "LOT-2023-004",
      palletId: "PAL-004"
    });

    await storage.createInventory({ 
      locationId: locs[4].id, 
      productId: p2.id, 
      quantity: 30, 
      lotNumber: "LOT-2023-005",
      palletId: "PAL-005"
    });

    // Create many more inventory items for testing
    const moreItems = [
      { locIdx: 5, pIdx: 1, qty: 120, lot: "LOT-2023-006", pal: "PAL-006" },
      { locIdx: 6, pIdx: 2, qty: 45, lot: "LOT-2023-007", pal: "PAL-007" },
      { locIdx: 7, pIdx: 3, qty: 80, lot: "LOT-2023-008", pal: "PAL-008" },
      { locIdx: 8, pIdx: 1, qty: 150, lot: "LOT-2023-009", pal: "PAL-009" },
      { locIdx: 9, pIdx: 2, qty: 60, lot: "LOT-2023-010", pal: "PAL-010" },
      { locIdx: 10, pIdx: 3, qty: 95, lot: "LOT-2023-011", pal: "PAL-011" },
      { locIdx: 11, pIdx: 1, qty: 110, lot: "LOT-2023-012", pal: "PAL-012" },
      { locIdx: 12, pIdx: 2, qty: 40, lot: "LOT-2023-013", pal: "PAL-013" },
    ];

    const productList = [p1, p2, p3];
    for (const item of moreItems) {
      await storage.createInventory({
        locationId: locs[item.locIdx].id,
        productId: productList[item.pIdx-1].id,
        quantity: item.qty,
        lotNumber: item.lot,
        palletId: item.pal
      });
    }

    // Additional inventory items for testing search/scrolling
    for (let i = 1; i <= 20; i++) {
      const pIdx = (i % 3);
      const locIdx = (i % 15);
      await storage.createInventory({
        locationId: locs[locIdx].id,
        productId: productList[pIdx].id,
        quantity: 50 + i,
        lotNumber: `LOT-TEST-${100 + i}`,
        palletId: `PLT-TEST-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
      });
    }

    // Seed Purchase Orders
    const po1 = await db.insert(purchaseOrders).values({
      supplier: "Global Electronics Ltd",
      status: "pending"
    }).returning();

    await db.insert(purchaseOrderItems).values([
      {
        purchaseOrderId: po1[0].id,
        productId: p1.id,
        expectedQuantity: 500,
        lotNumber: "LOT-IN-101",
        receivedQuantity: 0
      },
      {
        purchaseOrderId: po1[0].id,
        productId: p2.id,
        expectedQuantity: 200,
        lotNumber: "LOT-IN-102",
        receivedQuantity: 0
      }
    ]);

    const po2 = await db.insert(purchaseOrders).values({
      supplier: "Industrial Supplies Co",
      status: "pending"
    }).returning();

    await db.insert(purchaseOrderItems).values({
      purchaseOrderId: po2[0].id,
      productId: p3.id,
      expectedQuantity: 1000,
      lotNumber: "LOT-IN-201",
      receivedQuantity: 0
    });

    // Create Purchase Orders (Inbound simulation)
    // Note: We need to implement createPurchaseOrder in storage if we want to seed it fully,
    // but for now we'll just insert raw via DB or add methods if needed.
    // For this MVP, let's assume the user will just use the pre-seeded structure or we add methods.
    // (Adding methods to storage/routes for PO creation wasn't explicitly asked but helpful for demo)
    
    // We will rely on manually adding them via SQL or expanding storage later if needed.
    // Actually, let's just add a quick helper here to seed them properly since we don't have API for it.
    
    // Using internal storage logic (simulating)
    // We can't access db directly here easily without export, but we can assume empty is fine 
    // or add methods to IStorage.
    // Let's keep it simple for now.
  }
}
