import { Sidebar } from "@/components/Sidebar";
import { PageHeader } from "@/components/PageHeader";
import { useProducts } from "@/hooks/use-wms";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Package, Plus, Search } from "lucide-react";

export default function Products() {
  const { data: products } = useProducts();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <PageHeader title="Product Catalog" description="Master list of all SKU items." >
          <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Add Product
          </Button>
        </PageHeader>

        <Card className="shadow-lg border-none">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white rounded-t-lg">
            <div className="relative w-72">
               <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
               <Input placeholder="Search SKU or name..." className="pl-9 bg-slate-50" />
            </div>
          </div>
          <CardContent className="p-0">
             <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="w-[100px]">ID</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products?.map((product) => (
                    <TableRow key={product.id} className="hover:bg-slate-50 transition-colors">
                      <TableCell className="font-mono text-xs text-slate-500">#{product.id}</TableCell>
                      <TableCell className="font-mono font-medium">{product.sku}</TableCell>
                      <TableCell className="font-medium text-slate-900 flex items-center gap-2">
                        <Package className="w-4 h-4 text-slate-400" />
                        {product.name}
                      </TableCell>
                      <TableCell className="text-slate-500 truncate max-w-xs">
                        {product.description || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                         <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                           Edit
                         </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
             </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
