import React, { forwardRef } from 'react';
import Barcode from 'react-barcode';
import { format } from 'date-fns';
import type { InventoryWithDetails, POItemWithDetails } from '@shared/schema';

// This component is rendered hidden but used for printing via CSS @media print
interface LabelPrintViewProps {
  items: (InventoryWithDetails | (POItemWithDetails & { locationName?: string, palletId?: string }))[];
  mode: 'inventory' | 'inbound';
}

export const LabelPrintView = forwardRef<HTMLDivElement, LabelPrintViewProps>(({ items, mode }, ref) => {
  return (
    <div id="print-container" ref={ref} className="hidden print:block bg-white">
      <div className="print-grid p-4">
        {items.map((item, idx) => {
          // Normalize data between inventory items and PO items
          const productName = 'product' in item ? item.product.name : 'Unknown Product';
          const sku = 'product' in item ? item.product.sku : 'SKU-???';
          const lotNumber = 'lotNumber' in item ? item.lotNumber : 'N/A';
          // Use either existing palletId or generate a mock one for inbound preview if needed
          const palletId = 'palletId' in item ? item.palletId : `PLT-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
          const locationName = 'location' in item ? item.location.name : ('locationName' in item ? item.locationName : 'UNASSIGNED');
          const quantity = 'quantity' in item ? item.quantity : ('expectedQuantity' in item ? item.expectedQuantity : 0);

          return (
            <div key={idx} className="border-2 border-black p-6 rounded-lg flex flex-col gap-4 bg-white break-inside-avoid mb-4 page-break-avoid h-[400px]">
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-black pb-2">
                <div>
                  <h1 className="text-2xl font-bold uppercase">{productName}</h1>
                  <p className="text-lg font-mono">SKU: {sku}</p>
                </div>
                <div className="text-right">
                  <span className="block text-sm font-bold uppercase text-gray-600">Quantity</span>
                  <span className="text-4xl font-bold">{quantity}</span>
                </div>
              </div>

              {/* Middle Section: Lot & Location */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-100 p-2 rounded border border-gray-300">
                  <span className="block text-xs uppercase text-gray-500 font-bold">Lot Number</span>
                  <span className="text-xl font-mono font-bold">{lotNumber || "N/A"}</span>
                </div>
                <div className="bg-gray-100 p-2 rounded border border-gray-300">
                  <span className="block text-xs uppercase text-gray-500 font-bold">Location</span>
                  <span className="text-xl font-mono font-bold">{locationName}</span>
                </div>
              </div>

              {/* Barcode Section */}
              <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded p-2">
                <Barcode 
                  value={palletId || "N/A"} 
                  width={2}
                  height={80}
                  fontSize={16}
                />
                <p className="text-xs mt-1 text-gray-500">PALLET ID (SCAN FOR PICKING)</p>
              </div>

              {/* Footer */}
              <div className="text-xs flex justify-between text-gray-500 font-mono border-t border-gray-200 pt-2">
                <span>Printed: {format(new Date(), 'yyyy-MM-dd HH:mm')}</span>
                <span>NEXUS WMS</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

LabelPrintView.displayName = 'LabelPrintView';
