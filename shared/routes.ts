import { z } from 'zod';
import { 
  insertProductSchema, 
  insertLocationSchema, 
  insertInventorySchema,
  insertPurchaseOrderSchema,
  products,
  locations,
  inventory,
  purchaseOrders,
  purchaseOrderItems
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products' as const,
      responses: {
        200: z.array(z.custom<typeof products.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/products' as const,
      input: insertProductSchema,
      responses: {
        201: z.custom<typeof products.$inferSelect>(),
      },
    }
  },
  locations: {
    list: {
      method: 'GET' as const,
      path: '/api/locations' as const,
      responses: {
        200: z.array(z.custom<typeof locations.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/locations' as const,
      input: insertLocationSchema,
      responses: {
        201: z.custom<typeof locations.$inferSelect>(),
      },
    }
  },
  inventory: {
    list: {
      method: 'GET' as const,
      path: '/api/inventory' as const,
      input: z.object({
        block: z.string().optional(),
        locationId: z.string().optional(),
        productId: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof inventory.$inferSelect & { product: typeof products.$inferSelect, location: typeof locations.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/inventory' as const,
      input: insertInventorySchema,
      responses: {
        201: z.custom<typeof inventory.$inferSelect>(),
      },
    },
    markPrinted: {
      method: 'PATCH' as const,
      path: '/api/inventory/mark-printed' as const,
      input: z.object({
        ids: z.array(z.number())
      }),
      responses: {
        200: z.object({ success: z.boolean() }),
      }
    }
  },
  purchaseOrders: {
    list: {
      method: 'GET' as const,
      path: '/api/purchase-orders' as const,
      responses: {
        200: z.array(z.custom<typeof purchaseOrders.$inferSelect>()),
      },
    },
    getItems: {
      method: 'GET' as const,
      path: '/api/purchase-orders/:id/items' as const,
      responses: {
        200: z.array(z.custom<typeof purchaseOrderItems.$inferSelect & { product: typeof products.$inferSelect }>()),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
