# Nexus WMS (Warehouse Management System)

## Overview

Nexus WMS is a full-stack warehouse management system for tracking inventory, managing inbound purchase orders, printing pallet barcode labels, and viewing product catalogs. The application features a dashboard with warehouse capacity charts, an inventory report with filtering/printing, an inbound receiving workflow for purchase orders, and a product catalog.

The stack is a monorepo with a React frontend (Vite), an Express backend, PostgreSQL database with Drizzle ORM, and shadcn/ui components styled with Tailwind CSS.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Directory Structure
- `client/` — React SPA frontend (Vite)
  - `client/src/pages/` — Page components (Dashboard, InventoryReport, InboundReceiving, Products)
  - `client/src/components/` — Reusable components (Sidebar, PageHeader, LabelPrintView)
  - `client/src/components/ui/` — shadcn/ui component library
  - `client/src/hooks/` — Custom hooks (`use-wms.ts` for data fetching, `use-toast.ts`, `use-mobile.tsx`)
  - `client/src/lib/` — Utilities (queryClient, cn helper)
- `server/` — Express backend
  - `server/index.ts` — App entry point, HTTP server setup
  - `server/routes.ts` — API route registration
  - `server/storage.ts` — Database access layer (IStorage interface + DatabaseStorage implementation)
  - `server/db.ts` — PostgreSQL connection pool with Drizzle
  - `server/vite.ts` — Vite dev middleware integration
  - `server/static.ts` — Production static file serving
- `shared/` — Code shared between client and server
  - `shared/schema.ts` — Drizzle ORM table definitions and Zod insert schemas
  - `shared/routes.ts` — API route contract definitions (paths, methods, schemas)
- `migrations/` — Drizzle migration output directory

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Bundler**: Vite with HMR in development, static build for production
- **Routing**: Wouter (lightweight client-side router)
- **State/Data Fetching**: TanStack React Query for server state management
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming, custom color palette (deep blues & crisp whites)
- **Animations**: Framer Motion for page transitions and interactions
- **Charts**: Recharts for dashboard visualizations
- **Barcode Generation**: react-barcode for pallet label SVG barcodes
- **Print**: react-to-print for label printing with CSS `@media print` styles
- **Fonts**: Inter for UI, JetBrains Mono for data/codes

### Backend Architecture
- **Framework**: Express 5 on Node.js
- **Language**: TypeScript, executed via tsx
- **API Pattern**: RESTful JSON API under `/api/` prefix
- **Route Contract**: Shared route definitions in `shared/routes.ts` provide a typed contract between client and server, including Zod schemas for validation
- **Storage Layer**: `IStorage` interface in `server/storage.ts` with `DatabaseStorage` implementation — abstracts all database operations behind a clean interface
- **Dev/Prod Split**: In development, Vite middleware serves the frontend with HMR. In production, pre-built static files are served from `dist/public`

### Database
- **Database**: PostgreSQL (required, connection via `DATABASE_URL` environment variable)
- **ORM**: Drizzle ORM with `drizzle-zod` for automatic Zod schema generation from table definitions
- **Schema Push**: `npm run db:push` uses drizzle-kit to push schema changes directly to the database
- **Session Store**: connect-pg-simple available for session persistence (in dependencies)

### Core Data Model (shared/schema.ts)
- **products** — SKU catalog (id, sku, name, description)
- **locations** — Warehouse bin locations (id, block, name, type)
- **purchaseOrders** — Inbound purchase orders (id, supplier, orderDate, status)
- **purchaseOrderItems** — Line items on POs (id, purchaseOrderId, productId, expectedQuantity, lotNumber, receivedQuantity)
- **inventory** — Pallet-level stock records (id, locationId, productId, quantity, lotNumber, palletId, labelPrinted, updatedAt)

Relations link inventory to products and locations, PO items to POs and products.

### API Endpoints
All defined in `shared/routes.ts` and registered in `server/routes.ts`:
- `GET /api/products` — List all products
- `POST /api/products` — Create a product
- `GET /api/locations` — List all locations
- `POST /api/locations` — Create a location
- `GET /api/inventory` — List inventory (filterable by block, locationId, productId)
- `POST /api/inventory` — Create inventory item
- `PATCH /api/inventory/mark-printed` — Mark inventory labels as printed
- `GET /api/purchase-orders` — List purchase orders
- `GET /api/purchase-orders/:id/items` — Get items for a specific PO

### Build System
- **Development**: `npm run dev` runs tsx to start the server with Vite middleware for HMR
- **Production Build**: `npm run build` runs a custom `script/build.ts` that:
  1. Builds the client with Vite (output to `dist/public`)
  2. Bundles the server with esbuild (output to `dist/index.cjs`), externalizing most deps but bundling an allowlist for faster cold starts
- **Production Start**: `npm start` runs `node dist/index.cjs`

### Key Design Decisions
1. **Shared route contracts** — Route paths and Zod schemas are defined once in `shared/routes.ts` and used by both client hooks and server route handlers, ensuring type safety across the stack.
2. **Storage interface pattern** — The `IStorage` interface decouples business logic from the database implementation, making it possible to swap storage backends.
3. **Component-driven UI** — Full shadcn/ui component library is installed and configured, providing a consistent, accessible component set.
4. **Print-first label design** — The `LabelPrintView` component uses CSS `@media print` to render barcode labels optimized for physical printing.

## External Dependencies

### Required Services
- **PostgreSQL Database** — Required. Connection string must be provided via `DATABASE_URL` environment variable. Used for all application data storage.

### Key NPM Packages
- **drizzle-orm / drizzle-kit** — ORM and migration tooling for PostgreSQL
- **express** — HTTP server framework
- **@tanstack/react-query** — Server state management
- **react-barcode** — SVG barcode generation for pallet labels
- **react-to-print** — Browser print dialog integration
- **recharts** — Dashboard charts
- **framer-motion** — Animations
- **wouter** — Client-side routing
- **zod / drizzle-zod** — Schema validation
- **date-fns** — Date formatting

### Replit-Specific
- `@replit/vite-plugin-runtime-error-modal` — Runtime error overlay in development
- `@replit/vite-plugin-cartographer` — Dev tooling (conditional, dev only)
- `@replit/vite-plugin-dev-banner` — Dev banner (conditional, dev only)