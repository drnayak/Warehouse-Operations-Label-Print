import { Switch, Route } from "wouter";
import { useState } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Components
import { Sidebar } from "@/components/Sidebar";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Pages
import Dashboard from "@/pages/Dashboard";
import InventoryReport from "@/pages/InventoryReport";
import InboundReceiving from "@/pages/InboundReceiving";
import Products from "@/pages/Products";

// Settings page
const Settings = () => {
  const [config, setConfig] = useState({
    warehouseName: "Main Distribution Center",
    defaultLabelFormat: "Industry Standard (GS1-128)",
    autoPrint: true,
  });

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 ml-64 p-8">
        <PageHeader 
          title="Settings" 
          description="Warehouse configuration and system preferences."
        />
        <div className="mt-8 space-y-6">
          <Card className="p-6 bg-white rounded-lg border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold mb-4">Warehouse Configuration</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Warehouse Name</label>
                <Input value={config.warehouseName} onChange={e => setConfig({...config, warehouseName: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Label Printing Format</label>
                <Select value={config.defaultLabelFormat} onValueChange={v => setConfig({...config, defaultLabelFormat: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Industry Standard (GS1-128)">Industry Standard (GS1-128)</SelectItem>
                    <SelectItem value="Zebra ZPL II">Zebra ZPL II</SelectItem>
                    <SelectItem value="Standard PDF">Standard PDF</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/inventory" component={InventoryReport} />
      <Route path="/inbound" component={InboundReceiving} />
      <Route path="/products" component={Products} />
      <Route path="/settings" component={Settings} />
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
