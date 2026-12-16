# Context Diagram
## Job Assign Management System

![Context Diagram](./context-diagram.png)

Editable drawing: [context-diagram.svg](./context-diagram.svg)

---

## Data Flow Description

### Admin
| Direction | Data Flow |
|-----------|-----------|
| → System  | manage staff, manage tasks, view report |
| ← System  | staff data, task data, dashboard, reports |

### Staff
| Direction | Data Flow |
|-----------|-----------|
| → System  | view tasks, update status, add comment, upload photo proof |
| ← System  | task list, task details, notifications |

### Guest *(Unauthenticated)*
| Direction | Data Flow |
|-----------|-----------|
| → System  | browse login |
| ← System  | get auth (redirect to dashboard) |

### Manager *(Supervisor)*
| Direction | Data Flow |
|-----------|-----------|
| → System  | view performance, manage tasks |
| ← System  | performance report, report confirm |

---

## External Entities

| Entity   | Description |
|----------|-------------|
| **admin**    | Manages all staff accounts and tasks; views dashboard & reports |
| **staff**    | Views & updates assigned tasks; adds comments and photo proof |
| **guest**    | Unauthenticated user — can only access the login page |
| **manager**  | Supervisor role — reviews staff performance and confirms reports |
