# AURA LUXE — Enterprise eCommerce Platform & Storefront Customizer

A complete, production-ready eCommerce and store management system built with **Next.js 14 App Router, React 18, TypeScript, Prisma ORM, and TailwindCSS**. 

Inspired by Shopify's administrative experience and architecture, **everything displayed on the customer-facing storefront is managed through a visual admin dashboard and schema-driven customizer without requiring source code modifications.**

---

## 🌟 Key Architectural Pillars

### 1. Visual Storefront Customizer (Shopify-style Theme Editor)
Located at `/admin/online-store/customize`:
- **Schema-Driven Section System**: Sections are not hardcoded; their schemas and settings fields are dynamically defined in `services/themeRegistry.ts` and stored as structured JSON records in PostgreSQL / SQLite.
- **Dynamic Section Registry**:
  - `Hero Slider`: Multi-slide imagery, customizable height, autoplay, alignment, call-to-actions, overlay opacity, arrows/dots.
  - `Featured Collection`: Connects to any collection in the database, controls product count and column layout.
  - `Image With Text`: Storytelling editorial block with configurable image alignment (left/right) and buttons.
  - `Product Grid`: Full studio catalog showcase with quick add to bag.
  - `Testimonials`: Customer reviews, press quotes, and star ratings.
  - `Newsletter`: Email capture connected to the database newsletter subscriber system.
  - `Promotional Banner`: Flash sale callouts with custom backgrounds and badges.
  - `Rich Text`: Editorial brand manifestos.
- **Live Storefront Preview**: Real-time live iframe showing storefront changes with desktop and simulated mobile phone viewport (375px).
- **Section Controls**: Reorder sections (Move Up / Down), Toggle Visibility (Hide/Show), Duplicate, and Delete.
- **Global Theme Styles**: Real-time management of brand colors (primary, accent, background), announcement bar visibility, message, colors, and header sticky behavior.

### 2. Customer-Facing Storefront
- **Dynamic Homepage (`/`)**: Completely assembled from database `ThemeSection` records.
- **Product Detail (`/products/[handle]`)**: Multi-variant selector (Color, Size, Finish), image gallery, real-time inventory tracking, quantity controls, sale badges, and related recommendations.
- **Collection Showcase (`/collections/[handle]`)**: Automatic and manual collections (Bestsellers, New Arrivals, All Objects).
- **Search Portal (`/search`)**: Predictive search across product names, tags, materials, and vendors.
- **Slide-out Cart Drawer & Full Cart Page (`/cart`)**: Server-validated line totals, free shipping progress bar, promo code engine.
- **Multi-step Checkout (`/checkout`)**: Guest and registered customer checkout, address book, delivery options, discount deduction, and payment gateway simulation (Credit Card, PayPal, Cash on Delivery).
- **Celebratory Confirmation (`/order-confirmation/[orderNumber]`)**: Particle confetti animation, tracking summary, and transactional record.
- **Customer Account Portal (`/account`)**: Order history, order financial and fulfillment status tracking, and address management.

### 3. Store Administration Dashboard (`/admin`)
- **Dashboard Overview (`/admin`)**: Real-time metrics (Total Sales, Total Orders, Average Order Value, Total Customers), revenue chart, low-stock warnings, recent order feed, and best-selling objects.
- **Order Management (`/admin/orders`)**: Status transitions (`PENDING`, `CONFIRMED`, `PROCESSING`, `COMPLETED`, `CANCELLED`), fulfillment dispatch with carrier and tracking numbers (`USPS`, `UPS`, `FedEx`), and refunds.
- **Product Management (`/admin/products`)**: Create and update products, multiple variants, image URLs, vendor tags, compare-at pricing, and stock tracking.
- **Collection Management (`/admin/collections`)**: Organize products into curated themes with product selectors.
- **Inventory Control (`/admin/inventory`)**: Quick adjustment (+ / -) of stock quantities with automated `InventoryMovement` audit logging.
- **Customer CRM (`/admin/customers`)**: Lifetime value, order frequency, VIP tags, customer notes, and shipping destinations.
- **Promotions & Discounts (`/admin/discounts`)**: Percentage discounts, fixed amount off, free shipping codes, minimum purchase requirements, and usage limits.
- **Content CMS (`/admin/content`)**: Publish custom pages (About Us, Contact Concierge with interactive inquiry form, Shipping Policies, Terms).
- **Navigation Menu Editor (`/admin/menus`)**: Edit Main Header and Footer menus, add links to collections, pages, or external URLs.
- **Files & Media Library (`/admin/media`)**: Store, organize, preview, and copy URLs of image assets.
- **Staff & RBAC Permissions (`/admin/users`)**: Role-based access control (Owner, Administrator, Store Manager, Order Manager, Product Manager).
- **General Store Settings (`/admin/settings`)**: Currency, sales tax rates, free shipping threshold, contact details, and location.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, TailwindCSS |
| **Backend** | Next.js Route Handlers, Server Actions, Service Layer |
| **Database** | PostgreSQL (Neon Serverless Pooler with SSL & Channel Binding) via Prisma ORM |
| **Authentication** | Jose (JWT), HTTP-only Secure Cookies, Bcryptjs password hashing, RBAC |
| **Validation** | Zod, Server-side inventory, price & discount verification |
| **Visuals & UI** | Lucide React, Recharts (Area charts), Canvas Confetti |

---

## 🗄️ Database Architecture & Models

```
User (Staff) ───< Role ───< RolePermission >─── Permission
Customer ───< CustomerAddress
Customer ───< Order ───< OrderItem
Customer ───< Cart ───< CartItem
Order ───< Payment
Order ───< Refund
Order ───< Shipment
Order ───< DiscountUsage >─── Discount
Product ───< ProductVariant ───< InventoryMovement
Product ───< ProductImage
Product ───< ProductOption
Product ───< CollectionProduct >─── Collection
Theme ───< ThemeSection
Theme ───< ThemeSettings
Menu ───< MenuItem
Page (CMS)
Media
StoreSettings
NewsletterSubscriber
AuditLog
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 18+ (tested on Node v20 & v26)
- npm or pnpm

### 2. Installation
```bash
# Clone and enter directory
cd /Users/adnan/ecomm

# Install dependencies (already completed)
npm install
```

### 3. Database Migration & Seeding (Neon PostgreSQL)
```bash
# Push schema directly to Neon PostgreSQL database
npx prisma db push

# Seed with luxury sample products, categories, orders, customers, and active theme
node prisma/seed.js
```

### 4. Run the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔐 Default Demo Credentials

### Store Owner Portal (`/admin/login`)
- **Email:** `admin@ecomm.local`
- **Password:** `Password123!`
- **Role:** Owner (Unrestricted store access)

### Customer Portal (`/account/login`)
- **Email:** `jane.doe@example.com`
- **Password:** `Password123!`
- **Profile:** Jane Doe (VIP Repeat Buyer with existing order history)

---

## 🧪 Automated Testing
Run the comprehensive end-to-end automated platform test suite:
```bash
node scripts/test-e2e.js
```
This script tests:
1. Active theme and dynamic section retrieval
2. Catalog inventory and pricing
3. Server-side cart creation and discount code calculation
4. Transactional order creation with inventory decrement
5. Order fulfillment and tracking number generation
6. Dynamic theme customizer database updates

---

## 📁 Directory Structure

```
ecomm/
├── app/
│   ├── (storefront)/           # Customer-facing shopping storefront
│   │   ├── account/            # Customer profile, orders, login & register
│   │   ├── cart/               # Full shopping bag page
│   │   ├── checkout/           # Multi-step checkout with payment simulation
│   │   ├── collections/[handle]# Dynamic collection showcases
│   │   ├── order-confirmation/ # Celebratory order receipt page
│   │   ├── pages/[handle]/     # CMS pages (About, Contact, Policies)
│   │   ├── products/[handle]/  # Product detail with variant picker
│   │   ├── search/             # Predictive product search
│   │   ├── layout.tsx          # Storefront layout (Announcement, Header, Footer)
│   │   └── page.tsx            # Dynamic homepage driven by ThemeSection records
│   ├── admin/                  # Shopify-grade management dashboard
│   │   ├── analytics/          # Sales trajectories and metrics
│   │   ├── collections/        # Collection CRUD & product association
│   │   ├── content/            # CMS pages CRUD
│   │   ├── customers/          # CRM & client histories
│   │   ├── discounts/          # Promotion engine & coupons
│   │   ├── inventory/          # Real-time stock control & audit logs
│   │   ├── login/              # Admin authentication
│   │   ├── media/              # File and image asset manager
│   │   ├── menus/              # Header and footer navigation editor
│   │   ├── online-store/
│   │   │   └── customize/      # VISUAL STOREFRONT CUSTOMIZER
│   │   ├── orders/             # Order fulfillment, refunds, and notes
│   │   ├── products/           # Product and variant CRUD
│   │   ├── settings/           # Store settings, currencies, and taxes
│   │   ├── users/              # RBAC staff authorizations
│   │   └── page.tsx            # Dashboard overview with KPI cards & charts
│   ├── api/                    # REST Route Handlers
│   ├── globals.css             # TailwindCSS base styles
│   └── layout.tsx              # Root HTML wrapper
├── components/
│   ├── admin/                  # Admin UI components, Sidebar, Header, Forms
│   │   └── customizer/         # Theme Customizer (Preview, Left Tree, Inspector)
│   └── storefront/             # Customer UI, Header, Footer, Cards, Drawer
│       └── sections/           # Schema-driven section renderers
├── lib/
│   ├── auth/                   # JWT and session management
│   ├── database/               # Prisma client singleton
│   └── utilities/              # Currency formatting, slugify, cn
├── prisma/
│   ├── schema.prisma           # Prisma relational database schema
│   └── seed.js                 # Database seed script
├── services/                   # Business logic and database operations
│   ├── analyticsService.ts
│   ├── cartService.ts
│   ├── collectionService.ts
│   ├── discountService.ts
│   ├── orderService.ts
│   ├── productService.ts
│   ├── settingsService.ts
│   ├── themeRegistry.ts        # Section schemas definition registry
│   └── themeService.ts         # Theme and section CRUD operations
├── types/                      # TypeScript interfaces
└── scripts/
    └── test-e2e.js             # Automated end-to-end verification script
```
