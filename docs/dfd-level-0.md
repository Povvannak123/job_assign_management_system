# Data Flow Diagram – Level 0
## Job Assign Management System

Level 0 expands context process **0** into numbered processes, data stores, and labelled data flows — in the same style as the sample (external entity left, processes center, data stores right).

![DFD Level 0](./dfd-level-0.png)

Separate drawings:
- [Admin](./dfd-level-0-admin.png) · [dfd-level-0-admin.svg](./dfd-level-0-admin.svg)
- [Staff](./dfd-level-0-staff.png) · [dfd-level-0-staff.svg](./dfd-level-0-staff.svg)

Editable combined: [dfd-level-0.svg](./dfd-level-0.svg)

---

## 1. Admin

### Processes

| Process | Name | Description |
|---------|------|-------------|
| **1.0** | login account | Authenticate admin with staff ID / password |
| **2.0** | error message | Return invalid login or inactive account |
| **3.0** | dashboard overview | Show total, completed, in-progress, overdue tasks |
| **4.0** | staff management | Create, edit, activate / deactivate staff |
| **5.0** | task management | Create, edit, delete, assign tasks |
| **6.0** | daily assignment | Generate daily tasks from staff templates |
| **7.0** | performance report | Staff completion rate by date range |
| **8.0** | notification | Store task-assigned notifications |
| **9.0** | settings management | Store name, shift, and app settings |
| **10.0** | profile management | Update admin profile and password |

### Data stores

| Store | Table | Used by |
|-------|-------|---------|
| D1 | tbl_users | 1.0, 4.0, 10.0 |
| D2 | tbl_tasks | 3.0, 5.0, 6.0, 7.0 |
| D3 | tbl_task_template_items | 6.0 |
| D4 | tbl_notifications | 8.0 |
| D5 | tbl_settings | 9.0 |

---

## 2. Staff

### Processes

| Process | Name | Description |
|---------|------|-------------|
| **1.0** | login account | Authenticate staff with staff ID / password |
| **2.0** | error message | Return invalid login or inactive account |
| **3.0** | staff dashboard | Personal task summary |
| **4.0** | view my tasks | List assigned tasks by status |
| **5.0** | update task status | `not_started` → `in_progress` → `completed` |
| **6.0** | add comment / photo | Comment + JPG/PNG proof (max 5MB) |
| **7.0** | notification | Read task-assigned notifications |
| **8.0** | profile management | Update profile and password |

### Data stores

| Store | Table | Used by |
|-------|-------|---------|
| D1 | tbl_users | 1.0, 8.0 |
| D2 | tbl_tasks | 3.0, 4.0, 5.0 |
| D3 | tbl_task_comments | 6.0 |
| D4 | tbl_notifications | 7.0 |
