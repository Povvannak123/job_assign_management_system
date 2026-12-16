# Data Flow Diagram Level 0 (Chen Notation)
## Job Assign Management System — Whole Project

Chen Level 0 expands context process **0** into numbered processes, data stores, relationship diamonds, and attributes. External flows stay balanced with the [context diagram](./context-diagram.md) and [context Chen diagram](./context-diagram-chen.md).

Chen notation: **rectangle** = external entity / data store, **rounded box** = Level 0 process, **diamond** = relationship / data flow, **oval** = attribute. Underlined attributes are primary keys. **1** / **N** = cardinality.

![DFD Level 0 Chen Notation](./dfd-level-0-chen.png)

Editable drawing: [dfd-level-0-chen.svg](./dfd-level-0-chen.svg)

---

## External entities

| Entity | Attributes | Description |
|--------|------------|-------------|
| **Guest** | username, password | Unauthenticated login only |
| **Admin** | <u>id</u>, staff_id, name, role | Manages staff, tasks, dashboard, reports |
| **Store Manager** | <u>id</u>, name, role | Reviews performance and confirms reports |
| **Staff** | <u>id</u>, staff_id, name, shift | Views / updates tasks, comments, notifications |

---

## Processes (explosion of process 0)

| Process | Name | Description |
|---------|------|-------------|
| **1.0** | Authenticate User | Staff ID / password check |
| **2.0** | Manage Staff | Create, edit, activate / deactivate staff |
| **3.0** | Dashboard & Reports | Task totals and admin reports |
| **4.0** | Manage & Assign Tasks | Create / assign tasks from templates |
| **5.0** | Performance Report | Completion rate; manager review / confirm |
| **6.0** | View & Update Tasks | Staff task list, details, status |
| **7.0** | Comment & Photo Proof | Comment and JPG/PNG proof |
| **8.0** | Notifications | Unread task-assigned notices |

---

## Data stores

| Store | Entity name | Key attributes | Used by |
|-------|-------------|----------------|---------|
| **D1** | Users | <u>id</u>, staff_id, role | 1.0, 2.0 |
| **D2** | Tasks | <u>id</u>, title, status | 3.0, 4.0, 5.0, 6.0 |
| **D3** | Task_Comment | <u>id</u>, comment, photo_proof | 7.0 |
| **D4** | Notification | <u>id</u>, type, read_at | 4.0, 8.0 |
| **D5** | Task_Template | <u>id</u>, title, category | 4.0 |

---

## Relationships (Chen diamonds)

### External entity → process

| Relationship | From | To | Cardinality | Context data flow |
|--------------|------|----|-------------|-------------------|
| **logs_in** | Guest | 1.0 | N : 1 | browse login, get auth |
| **manages** | Admin | 2.0 | 1 : N | manage staff, staff data |
| **views** | Admin | 3.0 | 1 : 1 | view report, dashboard, reports |
| **assigns** | Admin | 4.0 | 1 : N | manage tasks, task data |
| **assigns** | Store Manager | 4.0 | 1 : N | manage tasks |
| **reviews** | Store Manager | 5.0 | 1 : N | view performance, performance report |
| **confirms** | Store Manager | 5.0 | N : N | report confirm |
| **updates** | Staff | 6.0 | 1 : N | view tasks, update status, task list, task details |
| **comments** | Staff | 7.0 | N : N | add comment, upload photo proof |
| **receives** | Staff | 8.0 | 1 : N | notifications |

### Process → data store

| Relationship | From | To | Data flow |
|--------------|------|----|-----------|
| **looks_up** | 1.0 | D1 Users | user lookup |
| **maintains** | 2.0 | D1 Users | staff records |
| **reads** | 3.0 | D2 Tasks | task stats |
| **writes** | 4.0 | D2 Tasks | task records |
| **uses** | 4.0 | D5 Task_Template | templates |
| **creates** | 4.0 | D4 Notification | notification |
| **reads** | 5.0 | D2 Tasks | task stats |
| **uses** | 6.0 | D2 Tasks | task records |
| **writes** | 7.0 | D3 Task_Comment | comment / photo proof |
| **reads** | 8.0 | D4 Notification | unread notify |

---

## Compact Chen form

Guest —**logs_in**— 1.0 —**looks_up**— D1 Users  
Admin —**manages**— 2.0 —**maintains**— D1 Users  
Admin —**views**— 3.0 —**reads**— D2 Tasks  
Admin / Store Manager —**assigns**— 4.0 —**writes**— D2 Tasks  
4.0 —**uses**— D5 Task_Template  
4.0 —**creates**— D4 Notification  
Store Manager —**reviews** / **confirms**— 5.0 —**reads**— D2 Tasks  
Staff —**updates**— 6.0 —**uses**— D2 Tasks  
Staff —**comments**— 7.0 —**writes**— D3 Task_Comment  
Staff —**receives**— 8.0 —**reads**— D4 Notification
