import { useState, useRef } from "react";
import { Sidebar } from "@/components/Sidebar";
import { PageHeader } from "@/components/PageHeader";
import { usePurchaseOrders, usePurchaseOrderItems, useCreateInventory, useLocations } from "@/hooks/use-wms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Truck, Box, MapPin, Printer, CheckCircle, Loader2 } from "lucide-react";
import { LabelPrintView } from "@/components/LabelPrintView";
import { useReactToPrint } from "react-to-print";
import { format } from "date-fns";
import type { PurchaseOrder, POItemWithDetails } from "@shared/schema";

export default function InboundReceiving() {
  const [selectedPO, setSelectedPO] = useState<string | null>(null);
  const [receivingItem, setReceivingItem] = useState<POItemWithDetails | null>(null);
  
  const { data: purchaseOrders } = usePurchaseOrders();
  const { data: poItems, isLoading: itemsLoading } = usePurchaseOrderItems(selectedPO ? Number(selectedPO) : null);
  const { data: locations } = useLocations();
  const { mutate: createInventory, isPending: isReceiving } = useCreateInventory();

  // Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [receiveForm, setReceiveForm] = useState({
    quantity: 0,
    locationId: "",
    lotNumber: "",
    palletId: ""
  });

  // Print Logic
  const printRef = useRef<HTMLDivElement>(null);
  const [printData, setPrintData] = useState<any[]>([]);
  
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    onAfterPrint: () => setPrintData([]) // clear after print
  });

  const handleOpenReceive = (item: POItemWithDetails) => {
    setReceivingItem(item);
    setReceiveForm({
      quantity: item.expectedQuantity - (item.receivedQuantity || 0),
      locationId: "",
      lotNumber: item.lotNumber || "",
      palletId: `PLT-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    });
    setIsDialogOpen(true);
  };

  const handleConfirmReceive = () => {
    if (!receivingItem || !receiveForm.locationId) return;

    // 1. Setup print preview
    const location = locations?.find(l => l.id === Number(receiveForm.locationId));
    
    // Prepare data for printing immediately
    const printItem = {
      ...receivingItem,
      quantity: receiveForm.quantity,
      lotNumber: receiveForm.lotNumber,
      palletId: receiveForm.palletId,
      locationName: location?.name || "Unknown",
    };
    
    setPrintData([printItem]);

    // 2. Submit to backend
    createInventory({
      locationId: Number(receiveForm.locationId),
      productId: receivingItem.productId,
      quantity: Number(receiveForm.quantity),
      lotNumber: receiveForm.lotNumber,
      palletId: receiveForm.palletId,
      labelPrinted: true // We will assume they print immediately
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        // Trigger print after state update
        setTimeout(() => handlePrint(), 100);
      }
    });
  };

  const availableLocations = locations?.filter(l => l.type === "storage") || [];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <PageHeader 
          title="Inbound Receiving" 
          description="Receive items from Purchase Orders, print labels, and assign storage."
        />

        {/* PO Selector */}
        <div className="max-w-md mb-8">
          <label className="text-sm font-medium text-slate-700 mb-2 block">Select Purchase Order</label>
          <Select value={selectedPO || ""} onValueChange={setSelectedPO}>
            <SelectTrigger className="h-12 text-lg bg-white shadow-sm border-slate-300">
              <SelectValue placeholder="Select PO to receive..." />
            </SelectTrigger>
            <SelectContent>
              {purchaseOrders && purchaseOrders.length > 0 ? (
                purchaseOrders.map((po) => (
                  <SelectItem key={po.id} value={String(po.id)}>
                    <div className="flex items-center gap-3">
                      <Truck className="w-4 h-4 text-slate-400" />
                      <span className="font-semibold">{po.supplier}</span>
                      <span className="ml-auto bg-slate-100 text-slate-500 text-[10px] px-1.5 py-0.5 rounded font-mono">
                        PO-{String(po.id).padStart(5, '0')}
                      </span>
                    </div>
                  </SelectItem>
                ))
              ) : (
                <div className="p-2 text-center text-sm text-slate-500">No Purchase Orders available</div>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Items List */}
        {selectedPO && (
          <div className="grid grid-cols-1 gap-6">
            {itemsLoading ? (
               <div className="p-12 flex justify-center"><Loader2 className="animate-spin w-8 h-8 text-blue-500"/></div>
            ) : poItems?.map((item) => {
              const remaining = item.expectedQuantity - (item.receivedQuantity || 0);
              const isComplete = remaining <= 0;

              return (
                <Card key={item.id} className={`shadow-sm transition-shadow hover:shadow-md border-l-4 ${isComplete ? "border-l-green-500 bg-green-50/50" : "border-l-blue-500"}`}>
                  <div className="p-6 flex flex-col md:flex-row items-center gap-6">
                    <div className="h-16 w-16 bg-slate-100 rounded-lg flex items-center justify-center">
                      <Box className="w-8 h-8 text-slate-500" />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-bold text-slate-900">{item.product.name}</h3>
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-mono font-bold">
                          {item.product.sku}
                        </span>
                      </div>
                      <div className="flex gap-6 text-sm text-slate-500">
                        <span>Expected Lot: <span className="font-mono font-medium text-slate-900">{item.lotNumber || "N/A"}</span></span>
                        <span>Ordered: <span className="font-medium text-slate-900">{item.expectedQuantity}</span></span>
                        <span>Received: <span className="font-medium text-slate-900">{item.receivedQuantity}</span></span>
                      </div>
                    </div>

                    <div className="text-right min-w-[150px]">
                      {isComplete ? (
                        <div className="flex flex-col items-center text-green-600">
                          <CheckCircle className="w-8 h-8 mb-1" />
                          <span className="font-bold text-sm">COMPLETED</span>
                        </div>
                      ) : (
                        <Button 
                          size="lg" 
                          onClick={() => handleOpenReceive(item)}
                          className="w-full bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"
                        >
                          <Printer className="w-5 h-5 mr-2" />
                          Receive & Print
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Receive Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Receive Item: {receivingItem?.product.name}</DialogTitle>
            </DialogHeader>

            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quantity to Receive</Label>
                  <Input 
                    type="number" 
                    value={receiveForm.quantity} 
                    onChange={e => setReceiveForm({...receiveForm, quantity: Number(e.target.value)})}
                    className="h-12 text-lg font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Lot Number</Label>
                  <Input 
                    value={receiveForm.lotNumber} 
                    onChange={e => setReceiveForm({...receiveForm, lotNumber: e.target.value})}
                    className="h-12 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Assign Bin Location</Label>
                <Select 
                  value={receiveForm.locationId} 
                  onValueChange={v => setReceiveForm({...receiveForm, locationId: v})}
                >
                  <SelectTrigger className="h-12 text-lg">
                    <SelectValue placeholder="Select Location" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {availableLocations.map(loc => (
                      <SelectItem key={loc.id} value={String(loc.id)}>
                        {loc.name} (Block {loc.block})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                <Label className="text-xs text-slate-500 uppercase">Auto-Generated Pallet ID</Label>
                <div className="font-mono text-xl font-bold tracking-wider text-slate-800 mt-1">
                  {receiveForm.palletId}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button 
                onClick={handleConfirmReceive} 
                disabled={!receiveForm.locationId || receiveForm.quantity <= 0 || isReceiving}
                className="bg-indigo-600 hover:bg-indigo-700 w-full md:w-auto"
              >
                {isReceiving ? <Loader2 className="w-4 h-4 animate-spin mr-2"/> : <Printer className="w-4 h-4 mr-2" />}
                Confirm & Print Label
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Hidden Print Container */}
        <div className="hidden">
           <LabelPrintView ref={printRef} items={printData} mode="inbound" />
        </div>

      </main>
    </div>
  );
}
