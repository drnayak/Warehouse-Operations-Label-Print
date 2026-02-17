import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// ============================================
// PRODUCTS
// ============================================

export function useProducts() {
  return useQuery({
    queryKey: [api.products.list.path],
    queryFn: async () => {
      const res = await fetch(api.products.list.path);
      if (!res.ok) throw new Error("Failed to fetch products");
      return api.products.list.responses[200].parse(await res.json());
    },
  });
}

// ============================================
// LOCATIONS
// ============================================

export function useLocations() {
  return useQuery({
    queryKey: [api.locations.list.path],
    queryFn: async () => {
      const res = await fetch(api.locations.list.path);
      if (!res.ok) throw new Error("Failed to fetch locations");
      return api.locations.list.responses[200].parse(await res.json());
    },
  });
}

// ============================================
// INVENTORY
// ============================================

interface InventoryFilters {
  block?: string;
  locationId?: string;
  productId?: string;
}

export function useInventory(filters?: InventoryFilters) {
  return useQuery({
    queryKey: [api.inventory.list.path, filters],
    queryFn: async () => {
      const url = buildUrl(api.inventory.list.path);
      // Construct query string manually since buildUrl only handles path params
      const queryParams = new URLSearchParams();
      if (filters?.block) queryParams.append("block", filters.block);
      if (filters?.locationId) queryParams.append("locationId", filters.locationId);
      if (filters?.productId) queryParams.append("productId", filters.productId);
      
      const fullUrl = `${url}?${queryParams.toString()}`;
      
      const res = await fetch(fullUrl);
      if (!res.ok) throw new Error("Failed to fetch inventory");
      return api.inventory.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateInventory() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(api.inventory.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create inventory item");
      return api.inventory.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.inventory.list.path] });
      toast({ title: "Success", description: "Item received and inventory updated." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

export function useMarkPrinted() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (ids: number[]) => {
      const res = await fetch(api.inventory.markPrinted.path, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Failed to mark items as printed");
      return api.inventory.markPrinted.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.inventory.list.path] });
      toast({ title: "Labels Printed", description: "Items marked as printed in system." });
    },
  });
}

// ============================================
// PURCHASE ORDERS
// ============================================

export function usePurchaseOrders() {
  return useQuery({
    queryKey: [api.purchaseOrders.list.path],
    queryFn: async () => {
      const res = await fetch(api.purchaseOrders.list.path);
      if (!res.ok) throw new Error("Failed to fetch purchase orders");
      return api.purchaseOrders.list.responses[200].parse(await res.json());
    },
  });
}

export function usePurchaseOrderItems(id: number | null) {
  return useQuery({
    queryKey: [api.purchaseOrders.getItems.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return [];
      const url = buildUrl(api.purchaseOrders.getItems.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch PO items");
      return api.purchaseOrders.getItems.responses[200].parse(await res.json());
    },
  });
}
