# Admin Chen Notation
## Job Assign Management System — Lucky Super Market Exchange Square

Chen notation: **rectangle** = entity, **diamond** = relationship, **oval** = attribute. Underlined attributes are primary keys.

![Admin Chen Notation](./admin-chen-flowchart.png)

---

## Entities

| Entity | Meaning |
|--------|---------|
| **Admin** | Administrator account that controls the system |
| **Login** | Sign-in with staff ID and password |
| **Dashboard** | Admin home with task statistics |
| **Staff** | Staff accounts managed by admin |
| **Task** | Jobs created and assigned by admin |
| **Report** | Performance report by date range |
| **Setting** | Store, shift, and system configuration |

## Relationships

| Relationship | From | To | Cardinality |
|--------------|------|----|-------------|
| **logs_in** | Admin | Login | 1 : 1 |
| **views** | Admin | Dashboard | 1 : 1 |
| **manages** | Admin | Staff | 1 : N |
| **assigns** | Admin | Task | 1 : N |
| **reviews** | Admin | Report | 1 : N |
| **configures** | Admin | Setting | 1 : N |

## Attributes

**Admin** (**<u>id</u>**, staff_id, name, email, role, password)

**Login** (username, password, auth_token)

**Dashboard** (total_tasks, completed, in_progress, overdue)

**Staff** (**<u>id</u>**, staff_id, name, position, shift, is_active)

**Task** (**<u>id</u>**, title, status, priority, due_date)

**Report** (date_from, date_to, performance_rate)

**Setting** (**<u>key</u>**, value, group)

---

## Compact Chen form

Admin —**logs_in**— Login  
Admin —**views**— Dashboard  
Admin —**manages** (1:N)— Staff  
Admin —**assigns** (1:N)— Task  
Admin —**reviews** (1:N)— Report  
Admin —**configures** (1:N)— Setting
