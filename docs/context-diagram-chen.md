# Context Diagram (Chen Notation)
## Job Assign Management System — Lucky Super Market Exchange Square

Chen notation: **rectangle** = entity, **diamond** = relationship, **oval** = attribute. Underlined attributes are primary keys.

![Context Diagram Chen Notation](./context-diagram-chen.png)

Editable drawing: [context-diagram-chen.svg](./context-diagram-chen.svg)

---

## Entities

| Entity | Type | Description |
|--------|------|-------------|
| **Job Assign System** | System | Central system (context process 0) |
| **Admin** | External | Manages staff, tasks, dashboard, and reports |
| **Staff** | External | Views and updates assigned tasks |
| **Guest** | External | Unauthenticated user — login only |
| **Manager** | External | Reviews performance and confirms reports |

## Relationships

| Relationship | From | To | Cardinality | Context data flow |
|--------------|------|----|-------------|-------------|
| **manages** | Admin | Job Assign System | 1 : N | manage staff, manage tasks |
| **views** | Admin | Job Assign System | 1 : 1 | view report, dashboard, staff data, task data |
| **logs_in** | Guest | Job Assign System | N : 1 | browse login, get auth |
| **updates** | Staff | Job Assign System | 1 : N | view tasks, update status |
| **comments** | Staff | Job Assign System | N : N | add comment, upload photo proof |
| **reviews** | Manager | Job Assign System | 1 : N | view performance |
| **confirms** | Manager | Job Assign System | N : N | report confirm |

## Attributes

**Admin** (**<u>id</u>**, staff_id, name, role)

**Staff** (**<u>id</u>**, staff_id, name, shift)

**Guest** (username, password)

**Manager** (**<u>id</u>**, name, role)

**Job Assign System** (id, name)

---

## Compact Chen form

Admin —**manages** (1:N)— Job Assign System  
Admin —**views** (1:1)— Job Assign System  
Guest —**logs_in** (N:1)— Job Assign System  
Staff —**updates** (1:N)— Job Assign System  
Staff —**comments** (N:N)— Job Assign System  
Manager —**reviews** (1:N)— Job Assign System  
Manager —**confirms** (N:N)— Job Assign System
