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
- **Testing:** xUnit (Domain state transition rules & ownership authorization)

---

## Clean Architecture Overview

```text
LiveLine/
├── backend/
│   ├── src/
│   │   ├── LiveLine.Domain/          # Core Entities (Organization, Queue, QueueEntry), Enums, Exceptions
│   │   ├── LiveLine.Application/     # Focused Services (Auth, AdminOrganization, OrgQueue, PublicQueue), DTOs, Mappers
│   │   ├── LiveLine.Infrastructure/  # SQL Server DbContext, Migrations, Repositories, JWT & PasswordHasher
│   │   └── LiveLine.Api/             # Thin Controllers (endpoints only), SignalR QueueHub, GlobalExceptionHandler
│   └── tests/
│       └── LiveLine.Tests/           # xUnit unit tests
└── frontend/                         # Angular Standalone App + Bootstrap 5 (RTL/LTR)
```

### System Architecture
```mermaid
flowchart LR
    Phone["Visitor Phone Browser (Angular SPA)"]
    Desk["Org / Admin Browser (Angular SPA + JWT)"]

    subgraph Api["LiveLine.Api (Thin Controllers + SignalR)"]
        PubCtrl["PublicQueuesController (Per-IP Rate Limited)"]
        OrgCtrl["OrgQueuesController & AuthController (Per-IP Rate Limited)"]
        AdminCtrl["AdminOrganizationsController (Admin Role)"]
        Hub["QueueHub (/hubs/queue)"]
    end

    subgraph App["LiveLine.Application (Services)"]
        Services["AuthService | AdminOrganizationService | OrgQueueService | PublicQueueService"]
    end

    subgraph Infra["LiveLine.Infrastructure (Repositories)"]
        Repos["OrganizationRepository | QueueRepository"]
        DB[("SQL Server (LiveLineDb)")]
    end

    Phone -->|"GET /api/public/queues/{id}"| PubCtrl
    Phone <-->|"WSS /hubs/queue"| Hub
    Desk -->|"REST + Bearer JWT"| OrgCtrl
    Desk -->|"REST + Bearer JWT"| AdminCtrl
    PubCtrl --> Services
    OrgCtrl --> Services
    AdminCtrl --> Services
    Services --> Repos
    Services --> Hub
    Repos --> DB
```

### Database Schema (ERD)
```mermaid
erDiagram
    ORGANIZATION ||--o{ QUEUE : "manages"
    QUEUE ||--o{ QUEUE_ENTRY : "contains"

    ORGANIZATION {
        int Id PK
        string Name
        string Email UK
        string PasswordHash
        bool IsActive
        datetime CreatedAtUtc
    }

    QUEUE {
        int Id PK "Identity(101, 1)"
        int OrganizationId FK
        string Title
        string Category
        string Status
        int CurrentTurn
        datetime ScheduledStartUtc
        datetime ScheduledEndUtc
        int DelayMinutes
        int EstimatedMinutesPerTurn
        datetime TurnEndsAtUtc
        string Note
    }

    QUEUE_ENTRY {
        int Id PK
        int QueueId FK
        int TurnNumber "Fixed sequential number"
        string CustomerName
        string PhoneNumber "Egyptian 010/011/012/015"
        bool IsCancelled "Soft-cancel & auto-skip"
    }
```

### Queue Lifecycle & State Rules
```mermaid
stateDiagram-v2
    [*] --> NotStarted : Create Queue (Turn = 0, Est. min/turn)
    NotStarted --> NotStarted : Overdue +5m alert (Start or Delay)
    NotStarted --> Delayed : Delay Queue (+DelayMinutes)
    NotStarted --> Cancelled : Cancel Queue
    NotStarted --> InProgress : +1 Next Turn (Starts TurnEndsAtUtc timer)

    Delayed --> Delayed : Overdue +5m after delayed start (Re-delay or Start)
    Delayed --> InProgress : +1 Next Turn (Clears delay & starts timer)
    Delayed --> Cancelled : Cancel Queue

    InProgress --> InProgress : +1 Next Turn (Auto-skips cancelled entries & resets timer) / Extend (+ExtraMinutes)
    InProgress --> Finished : Finish Queue (or confirm modal after last active person)

    Finished --> [*] : Blocked on /q/{id} by activeQueueGuard
    Cancelled --> [*] : Blocked on /q/{id} by activeQueueGuard
```

### Real-Time Sync Sequence (SignalR)
```mermaid
sequenceDiagram
    actor Visitor as Visitor Phone
    participant SPA as Angular Public Page
    participant Hub as SignalR QueueHub
    participant API as OrgQueuesController
    participant Svc as OrgQueueService
    participant DB as SQL Server

    Visitor->>SPA: Opens /q/101
    SPA->>API: GET /api/public/queues/101
    SPA->>Hub: JoinQueue(101)
    Note over API,DB: Organization clicks "+1 Next Turn"
    API->>Svc: AdvanceTurnAsync(orgId, 101, +1)
    Svc->>DB: SaveChangesAsync()
    Svc->>Hub: NotifyQueueUpdatedAsync(PublicQueueDto)
    Hub-->>SPA: Push "QueueUpdated"
    SPA-->>Visitor: Turn & countdown update live without refresh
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

### 3. Run Automated Tests
```powershell
cd backend
dotnet test
```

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
