# LiveLine — Live Queue & Delay Tracker

> **Know your turn before you leave home.**  
> A real-time, bilingual (**Arabic RTL / English LTR**) live queue tracking web application for clinics, banks, salons, workshops, pharmacies, and service offices.

---

## Why LiveLine?
People waste hours waiting in crowded waiting rooms—often only to discover after arriving that the doctor or service provider is delayed or cancelled.

- **Disruption-First Updates:** Clearly highlights `Not Started`, `Delayed` (with adjusted start time & live reason notes), and `Cancelled` states, plus a live pre-start countdown (`Starts in: MM:SS`) before the queue opens.
- **Zero-Friction for Visitors:** No app download, no account, and no phone number required. Enter an active Queue ID (e.g. `101`) or open `/q/101` (inactive/finished queues are blocked by `activeQueueGuard` with a clear toast), optionally save your ticket number in browser memory, and watch turns, countdowns, combined pre-start + queue wait estimates, and cancelled-turn adjustments update **live without refreshing**.
- **Built for Real Operations:** Organizations get automatic **5-minute overdue-start alerts** (prompting to start or delay), per-turn countdown timers with custom extensions, customer registration/editing/soft-cancellation with Egyptian mobile validation (`010/011/012/015`), **auto-skip** on cancelled tickets, soft time-window capacity warnings, startup JWT expiration validation with session-expired toasts, and per-IP rate limiting on both login (`10/min`) and public lookups (`30/min`).
- **Native Arabic (RTL) & English (LTR):** Instant language switching with CSS Logical Properties.

---

## Tech Stack
- **Frontend:** Angular (Standalone Components, Signals, Reactive Forms), Bootstrap 5, `@microsoft/signalr`
- **Backend:** ASP.NET Core Web API (.NET), Clean Architecture (4 layers), EF Core + **SQL Server**, JWT Bearer Authentication, **SignalR**, IP Rate Limiting

---

## Clean Architecture Overview

```text
LiveLine/
├── backend/
│   └── src/
│       ├── LiveLine.Domain/          # Core Entities (Organization, Queue, QueueEntry), Enums, Exceptions
│       ├── LiveLine.Application/     # Focused Services (Auth, AdminOrganization, OrgQueue, PublicQueue), DTOs, Mappers
│       ├── LiveLine.Infrastructure/  # SQL Server DbContext, Migrations, Repositories, JWT & PasswordHasher
│       └── LiveLine.Api/             # Thin Controllers (endpoints only), SignalR QueueHub, GlobalExceptionHandler
└── frontend/                         # Angular Standalone App + Bootstrap 5 (RTL/LTR)
```

---

## How to Run Locally

### Prerequisites
- [.NET SDK](https://dotnet.microsoft.com/) (11.0+)
- SQL Server Express (`.\SQLEXPRESS`)
- Node.js (20+) & Angular CLI

### 1. Backend API & Database
```powershell
cd backend
dotnet ef database update --project src/LiveLine.Infrastructure --startup-project src/LiveLine.Api
dotnet run --project src/LiveLine.Api
```
- API runs on `http://localhost:5121`
- Default dev Admin credentials (in `appsettings.Development.json`):
  - **Email:** `admin@liveline.local`
  - **Password:** `Admin@123456`

### 2. Frontend (Angular)
```powershell
cd frontend
npm install
npx ng serve
```
- App runs on `http://localhost:4200`

---

## Production Deployment Checklist
- **Frontend:** Deploy `frontend/` to **Vercel** or **Cloudflare Pages** (update `API_BASE_URL` in `src/app/core/config/api.config.ts`).
- **Backend + SQL Server:** Deploy `backend/` to **MonsterASP.NET** (free tier includes MS SQL Server + native IIS WebSockets).
- **Required Environment Variables:**
  - `ConnectionStrings__DefaultConnection`
  - `Jwt__Key` (32+ random characters), `Jwt__Issuer`, `Jwt__Audience`
  - `Admin__Email`, `Admin__Password`
  - `Cors__AllowedOrigins__0=https://your-frontend-domain.vercel.app` (explicit origin required for SignalR `.AllowCredentials()`)
- **WebSockets:** Ensure WebSockets are enabled on the host and serve both frontend and backend over `HTTPS` / `WSS`.
