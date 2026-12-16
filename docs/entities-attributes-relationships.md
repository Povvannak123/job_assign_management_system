# Entities, Attributes, and Relationships
## Job Assign Management System — Lucky Super Market Exchange Square

---

## 1. Entity list

| Entity | Table | Description |
|--------|-------|-------------|
| **users** | users | Admin and staff accounts |
| **tasks** | tasks | Jobs assigned to staff |
| **task_comments** | task_comments | Comments and photo proof on a task |
| **task_template_items** | task_template_items | Daily / weekly / monthly templates per staff |
| **notifications** | notifications | In-app alerts (task assigned, and similar) |
| **settings** | settings | Store, shift, and system configuration |
| **personal_access_tokens** | personal_access_tokens | Login tokens (Laravel Sanctum) |

---

## 2. Attributes

### 2.1 users

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | Bigint | Unique user number |
| staff_id | UK | varchar(20) | Login ID (example: 00001) |
| name | | varchar(255) | Full name |
| email | UK | varchar(255) | Email address |
| password | | varchar(255) | Hashed password |
| role | | varchar(20) | `admin` or `staff` |
| position | | varchar(255) | Job title (Cashier, Supervisor, …) |
| phone_number | | varchar(20) | Phone number |
| gender | | varchar(10) | Gender |
| start_date | | date | Date the staff started work |
| location_row | | varchar(100) | Store aisle / row |
| day_off | | varchar(20) | Weekly day off |
| store_name | | varchar(50) | Store or branch name |
| shift | | varchar(30) | morning / afternoon / night |
| avatar | | varchar(255) | Profile photo path |
| is_active | | Boolean | `true` = active, `false` = deactivated |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

### 2.2 tasks

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | Bigint | Unique task number |
| title | | varchar(255) | Task name |
| description | | text | Task details |
| assigned_to | FK | Bigint | Staff who must do the task → `users.id` |
| created_by | FK | Bigint | Admin who created the task → `users.id` |
| status | | varchar(20) | `not_started`, `in_progress`, `completed` |
| priority | | varchar(20) | `low`, `medium`, `high` |
| due_date | | date | Due date |
| completed_at | | timestamp | Time the task was completed |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

### 2.3 task_comments

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | Bigint | Unique comment number |
| task_id | FK | Bigint | Task this comment belongs to → `tasks.id` |
| user_id | FK | Bigint | User who wrote the comment → `users.id` |
| comment | | text | Comment text |
| photo_proof | | varchar(255) | Photo proof file path (JPG/PNG) |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

### 2.4 task_template_items

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | Bigint | Unique template item number |
| staff_id | FK | Bigint | Staff who owns this template → `users.id` |
| title | | varchar(500) | Template task name |
| category | | varchar(20) | `daily`, `weekly`, `monthly`, `quarterly` |
| sort_order | | Smallint | Display order |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

### 2.5 notifications

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | uuid | Unique notification number |
| type | | varchar(255) | Notification class / type |
| notifiable_type | | varchar(255) | Receiver model (usually `App\Models\User`) |
| notifiable_id | FK | Bigint | User who receives it → `users.id` |
| data | | text | Payload (task title, due date, …) |
| read_at | | timestamp | Read time. Null = unread |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

### 2.6 settings

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | Bigint | Unique setting number |
| key | UK | varchar(255) | Setting key (example: `store.name`) |
| value | | text | Setting value |
| group | | varchar(255) | `store`, `shift`, `notifications`, `tasks`, `inventory`, `system` |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

### 2.7 personal_access_tokens

| Attribute | Key | Type | Description |
|-----------|-----|------|-------------|
| id | PK | Bigint | Unique token number |
| tokenable_type | | varchar(255) | Owner model (`App\Models\User`) |
| tokenable_id | FK | Bigint | User who owns the token → `users.id` |
| name | | text | Token name |
| token | UK | varchar(64) | Hashed access token |
| abilities | | text | Token permissions |
| last_used_at | | timestamp | Last used time |
| expires_at | | timestamp | Expiry time |
| created_at | | timestamp | Created time |
| updated_at | | timestamp | Last updated time |

---

## 3. Relationships

| # | Relationship name | From | To | Cardinality | Foreign key | On delete |
|---|-------------------|------|----|-------------|-------------|-----------|
| 1 | **creates** | users | tasks | 1 : N | tasks.created_by | CASCADE |
| 2 | **assigned** | users | tasks | 1 : N | tasks.assigned_to | SET NULL |
| 3 | **writes** | users | task_comments | 1 : N | task_comments.user_id | CASCADE |
| 4 | **has** | tasks | task_comments | 1 : N | task_comments.task_id | CASCADE |
| 5 | **defines** | users | task_template_items | 1 : N | task_template_items.staff_id | CASCADE |
| 6 | **receives** | users | notifications | 1 : N | notifications.notifiable_id | polymorphic |
| 7 | **owns** | users | personal_access_tokens | 1 : N | personal_access_tokens.tokenable_id | polymorphic |

**settings** has no relationship (standalone key-value store).

---

## 4. Relationship meaning

1. **creates** — one admin can create many tasks.
2. **assigned** — one staff can be assigned many tasks. A task has at most one assignee.
3. **writes** — one user can write many comments.
4. **has** — one task can have many comments / photo proofs.
5. **defines** — one staff can have many template items (daily / weekly / monthly).
6. **receives** — one user can receive many notifications.
7. **owns** — one user can have many login tokens.

---

## 5. Compact Chen form

users (**id**, staff_id, name, email, password, role, position, phone_number, gender, start_date, location_row, day_off, store_name, shift, avatar, is_active)

tasks (**id**, title, description, *assigned_to*, *created_by*, status, priority, due_date, completed_at)

task_comments (**id**, *task_id*, *user_id*, comment, photo_proof)

task_template_items (**id**, *staff_id*, title, category, sort_order)

notifications (**id**, type, notifiable_type, *notifiable_id*, data, read_at)

settings (**id**, key, value, group)

personal_access_tokens (**id**, tokenable_type, *tokenable_id*, name, token, abilities, last_used_at, expires_at)

**Bold** = primary key · *Italic* = foreign key
