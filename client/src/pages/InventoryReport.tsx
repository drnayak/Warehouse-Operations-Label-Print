import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { PageHeader } from "@/components/PageHeader";
import { useInventory, useMarkPrinted, useLocations, useProducts } from "@/hooks/use-wms";
import { LabelPrintView } from "@/components/LabelPrintView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Printer, Filter, Download, Loader2, Search } from "lucide-react";
import { useReactToPrint } from "react-to-print";
import { motion, AnimatePresence } from "framer-motion";
import { useRef } from "react";

export default function InventoryReport() {
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [filters, setFilters] = useState({ block: "all", productId: "all", search: "" });

  const { data: inventory, isLoading } = useInventory(
    filters.block !== "all" || filters.productId !== "all" 
    ? { 
        block: filters.block === "all" ? undefined : filters.block,
        productId: filters.productId === "all" ? undefined : filters.productId
      } 
    : undefined
  );
  
  const { data: locations } = useLocations();
  const { data: products } = useProducts();
  const { mutate: markPrinted } = useMarkPrinted();

  const printRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    onAfterPrint: () => {
      if (selectedItems.length > 0) {
        markPrinted(selectedItems);
        setSelectedItems([]);
      }
    }
  });

  const filteredInventory = inventory?.filter(item => {
    const searchLower = filters.search.toLowerCase();
    const matchesSearch = !filters.search || (
      item.lotNumber.toLowerCase().includes(searchLower) ||
      item.palletId.toLowerCase().includes(searchLower) ||
      item.product.name.toLowerCase().includes(searchLower) ||
      item.product.sku.toLowerCase().includes(searchLower)
    );

    const matchesBlock = filters.block === "all" || item.location.block === filters.block;
    const matchesProduct = filters.productId === "all" || String(item.productId) === filters.productId;

    return matchesSearch && matchesBlock && matchesProduct;
  });

  const toggleSelect = (id: number) => {
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (filteredInventory && selectedItems.length === filteredInventory.length) {
      setSelectedItems([]);
    } else if (filteredInventory) {
      setSelectedItems(filteredInventory.map(i => i.id));
    }
  };

  const itemsToPrint = filteredInventory?.filter(i => selectedItems.includes(i.id)) || [];
  const blocks = Array.from(new Set(locations?.map(l => l.block) || [])).sort();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <PageHeader 
          title="Inventory Report" 
          description="Manage stock, track locations, and print pallet labels."
        >
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" /> Export CSV
            </Button>
            <Button 
              onClick={() => handlePrint()} 
              disabled={selectedItems.length === 0}
              className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Printer className="w-4 h-4" /> 
              Print Labels ({selectedItems.length})
            </Button>
          </div>
        </PageHeader>

        <Card className="mb-6 shadow-sm border-slate-200">
          <div className="p-4 flex flex-col md:flex-row gap-4 items-end md:items-center">
            <div className="flex items-center gap-2 text-slate-500 mr-2">
              <Filter className="w-4 h-4" />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
              <Select 
                value={filters.block} 
                onValueChange={(v) => setFilters(prev => ({ ...prev, block: v }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Block" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Blocks</SelectItem>
                  {blocks.map(block => (
                    <SelectItem key={block} value={block}>Block {block}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select 
                value={filters.productId} 
                onValueChange={(v) => setFilters(prev => ({ ...prev, productId: v }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  {products?.map(prod => (
                    <SelectItem key={prod.id} value={String(prod.id)}>{prod.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                <Input 
                  placeholder="Search Lot, Pallet, or Product..." 
                  className="pl-9" 
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-lg border-none overflow-hidden">
          {isLoading ? (
            <div className="h-64 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox 
                        checked={filteredInventory && filteredInventory.length > 0 && selectedItems.length === filteredInventory.length}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Pallet ID</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Lot Number</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {filteredInventory?.map((item) => (
                      <motion.tr 
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`group transition-colors hover:bg-slate-50 ${selectedItems.includes(item.id) ? "bg-blue-50/50" : ""}`}
                      >
                        <TableCell>
                          <Checkbox 
                            checked={selectedItems.includes(item.id)}
                            onCheckedChange={() => toggleSelect(item.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono bg-slate-100">
                              {item.location.block}
                            </Badge>
                            <span className="font-mono font-bold text-slate-700">{item.location.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{item.palletId}</TableCell>
                        <TableCell className="font-medium text-slate-900">{item.product.name}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-500">{item.product.sku}</TableCell>
                        <TableCell className="font-mono text-sm">{item.lotNumber}</TableCell>
                        <TableCell className="text-right font-bold text-slate-700">{item.quantity}</TableCell>
                        <TableCell className="text-center">
                          {item.labelPrinted ? (
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-none">Printed</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-slate-500">Pending</Badge>
                          )}
                        </TableCell>
                      </motion.tr>
                    ))}
                    {filteredInventory?.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center text-slate-500">
                          No inventory items found matching filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>
          )}
        </Card>

        <div className="hidden">
          <LabelPrintView ref={printRef} items={itemsToPrint} mode="inventory" />
        </div>
      </main>
    </div>
  );
}
