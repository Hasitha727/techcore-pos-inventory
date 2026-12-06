# TechCore POS & Inventory Management System

**IS3200 – Digital Business Management (Go-Digital Project / goD-P)**  
**Faculty of Information Technology, University of Moratuwa**

A full-stack Point-of-Sale (POS), Hardware Compatibility Verification, Serialized Warranty Ledger, and Inventory Governance platform designed for **TechCore Computers (No. 44, Unity Plaza, Colombo 04)**.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router, React 18), TypeScript, Tailwind CSS, Lucide Icons, Axios |
| **Backend** | Java 21, Spring Boot 3.4, Spring Security + JWT (HMAC-SHA256, 8h shift expiry), BCrypt, Spring Data JPA, Spring Mail, OpenPDF |
| **Database** | PostgreSQL 15+ managed with Flyway migrations (`V1__init_schema.sql`), plus local H2 PG-mode profile for zero-config dev |
| **DevOps** | Multi-stage Dockerfiles, `docker-compose.yml`, GitHub Actions CI, Render Blueprint (`render.yaml`) & Vercel ready |

---

## Dual-Portal Features

### Staff Counter Portal (`/staff/*`)
- **Staff Counter Sign In (`/staff/login`)**: Counter 1 / Counter 2 terminal selection + live shift status.
- **Staff Dashboard (`/staff/dashboard`)**: My Bills Today, My Counter Sales, My Pending Items, quick actions & recent receipts.
- **POS Billing (`/staff/pos`)**:
  - Real-time **PC Part Compatibility Engine** (CPU ↔ Motherboard Socket, DDR4/DDR5 RAM, ATX/mATX Form Factor, PSU Wattage headroom + 1-click compatible swap).
  - Mandatory **Serial Number capture** per serial-tracked item.
  - Inline **Quick Create Customer** without resetting the cart.
  - **Custom Discount Request** workflow routed to Owner approval queue.
  - Printable **A4 Tax Invoice** (VAT 18%, barcode, serials, warranty expiry dates, amount in words) & **80mm Thermal Receipt**.
- **Inventory Lookup (`/staff/inventory`)**: Read-only stock levels + **Submit New Item** for owner approval.
- **Customers & Warranty Lookup (`/staff/customers`)**: Instant phone or serial-number warranty verification.
- **Low Stock & Reorders (`/staff/reorders`)**: 1-click reorder recommendations to the owner.
- **Damages & Shift Notes (`/staff/ops`)**: Log defective serials (deducts from sellable stock) & post shift handoff notes.
- **RBAC Guard (`/staff/restricted`)**: Blocks staff from Admin screens.

### Admin / Owner Portal (`/admin/*`)
- **Admin Sign In (`/admin/login`)**: Owner Portal vs POS Override mode + live pending queue counts.
- **Executive Dashboard (`/admin/dashboard`)**: Daily & weekly revenue KPIs, 7-day sales bar chart, top-selling parts, **Pending Approvals Queue** (new staff items + custom discounts), and real **Weekly PDF & CSV Report Export**.
- **Owner POS Billing (`/admin/pos`)**: Instant owner discounts bypassing the approval queue.
- **Inventory & Approvals (`/admin/inventory`)**: Approve/reject staff submissions, edit SKUs, or add items directly to live POS.
- **Reorders & Email Alerts (`/admin/reorders`)**: Create supplier POs, mark stock received, send batch reorder emails & audit automated low-stock email logs.
- **Supplier RMA & Business Notes (`/admin/damages`)**: Update RMA lifecycle (`Not Raised → RMA Pending → Credit Note → Replaced`) and pin team announcements.
- **Customers & Sales Audit (`/admin/customers`)**: Customer directory + invoice & discount governance audit trail.
- **User Management (`/admin/users`)**: Full Staff/Admin CRUD with primary owner protection.

---

## Demo Accounts (Pre-seeded Automatically)

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Owner / Admin** | `ruwan@techcore.lk` | `techcore123` | `/admin/login` |
| **Admin (Accounts)** | `accounts@techcore.lk` | `techcore123` | `/admin/login` |
| **Staff (Counter 1)** | `kasun@techcore.lk` | `techcore123` | `/staff/login` |
| **Staff (Counter 2)** | `sachini@techcore.lk` | `techcore123` | `/staff/login` |
| **Staff (Inactive test)** | `hasitha@techcore.lk` | `techcore123` | Blocked by RBAC |

---

## Quick Local Run

### 1. Start Spring Boot Backend
With zero-config local database (`local` profile — persistent H2 in PostgreSQL mode + Flyway):
```bash
cd backend
# Windows PowerShell:
$env:SPRING_PROFILES_ACTIVE="local"; .\mvnw.cmd spring-boot:run
# macOS / Linux:
SPRING_PROFILES_ACTIVE=local ./mvnw spring-boot:run
```
*(Or with local PostgreSQL 15+: create database `techcore`, set `DB_PASSWORD`, and run `./mvnw spring-boot:run`.)*

### 2. Start Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:3000**!

### 3. Or Run Everything with Docker Compose
```bash
docker compose up --build
```

---

## Live Cloud Deployment (Free Tier — ~10 Minutes)

1. **Push this monorepo to GitHub.**
2. **Backend + PostgreSQL on Render.com:**
   - Go to Render → **New → Blueprint** → Connect your GitHub repo.
   - Render reads `render.yaml` and automatically provisions **PostgreSQL 15 (`techcore-db`)** + **Spring Boot Docker API (`techcore-pos-backend`)**.
   - Copy your Render backend URL (e.g., `https://techcore-pos-backend.onrender.com`).
3. **Frontend on Vercel:**
   - Go to Vercel → **Add New Project** → Import the same GitHub repo.
   - Set **Root Directory** to `frontend`.
   - Add Environment Variable: `NEXT_PUBLIC_API_URL` = `https://techcore-pos-backend.onrender.com/api`.
   - Deploy!
