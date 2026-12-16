# System Architecture
## Job Assign Management System — Lucky Super Market Exchange Square

![Job Assign Management System Architecture](./job-assign-system-architecture.png)

---

## Users (Client Side)

| Role | Responsibilities |
|------|------------------|
| **Admin** | Manage staff, manage tasks, view reports, system settings |
| **Store Manager** | Review performance, confirm reports, assign daily tasks |
| **Staff** | View my tasks, update status, add comment / photo proof, view notifications |

---

## Deployment Architecture

```
Browser  →  Frontend (React :5173)  →  HTTPS / REST  →  Backend API (Laravel :8000)  →  PostgreSQL (:5432)
```

| Layer | Technology | Hosting |
|-------|------------|---------|
| Frontend | React 19 + Vite + Tailwind CSS | Docker, port 5173 |
| Backend API | Laravel 11 + Sanctum, `/api/v1` | Docker, port 8000 |
| Database | PostgreSQL 16, `job_assign_db` | Docker, port 5432 |
| DB console | pgAdmin | Docker, port 5050 |
| Network | `job_assign_net` | Docker Compose |

---

## Application Layer

**A. Frontend (Web Application)**  
Admin dashboard, staff dashboard, login, task board, staff CRUD, reports, settings, notification bell.

**B. Backend API (Laravel)**  
Sanctum authentication, staff management, task management, daily assignment, comments / photo proof, performance reports, notifications, settings.

**C. Database (PostgreSQL)**  
`users`, `tasks`, `task_comments`, `task_template_items`, `notifications`, `settings`, `personal_access_tokens`.

---

## Key Functional Flows

1. Login (staff ID + password)
2. Dashboard (stats / my tasks)
3. Assign or view tasks
4. Update status / add photo proof
5. Reports and notifications

---

## Technology Stack

React 19 · Vite · Tailwind CSS · Laravel 11 · PHP 8.2 · PostgreSQL 16 · Laravel Sanctum · Axios · Recharts · Docker Compose
