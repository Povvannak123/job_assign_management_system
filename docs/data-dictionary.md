# Data Dictionary
## Job Assign Management System

Each table lists **Field Name**, **Description**, and **Data type**.

---

## 1. users

Staff and admin accounts.

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique user number. Primary key. | Bigint |
| staff_id | Login ID shown to staff (example: 00001). Unique. | varchar(20) |
| name | Full name of the user. | varchar(255) |
| email | Email address. Unique. | varchar(255) |
| password | Hashed password. | varchar(255) |
| role | User role. Values: `admin`, `staff`. | varchar(20) |
| position | Job title (example: Cashier, Supervisor). | varchar(255) |
| phone_number | Phone number. | varchar(20) |
| gender | Gender. | varchar(10) |
| start_date | Date the staff started work. | date |
| location_row | Store aisle / row assigned to the staff. | varchar(100) |
| day_off | Weekly day off. | varchar(20) |
| store_name | Store or branch name. | varchar(50) |
| shift | Work shift (morning, afternoon, night). | varchar(30) |
| avatar | Profile photo path. | varchar(255) |
| is_active | Account status. `true` = active, `false` = deactivated. | Boolean |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## 2. tasks

Jobs assigned to staff.

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique task number. Primary key. | Bigint |
| title | Task name. | varchar(255) |
| description | Task details. | text |
| assigned_to | Staff who must do the task. Foreign key to `users.id`. | Bigint |
| created_by | Admin who created the task. Foreign key to `users.id`. | Bigint |
| status | Task status. Values: `not_started`, `in_progress`, `completed`. | varchar(20) |
| priority | Task priority. Values: `low`, `medium`, `high`. | varchar(20) |
| due_date | Date the task must be finished. | date |
| completed_at | Date and time the task was completed. | timestamp |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## 3. task_comments

Comments and photo proof on a task.

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique comment number. Primary key. | Bigint |
| task_id | Task this comment belongs to. Foreign key to `tasks.id`. | Bigint |
| user_id | User who wrote the comment. Foreign key to `users.id`. | Bigint |
| comment | Comment text. | text |
| photo_proof | Photo proof file path (JPG/PNG). | varchar(255) |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## 4. task_template_items

Daily / weekly / monthly task templates for each staff member.

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique template item number. Primary key. | Bigint |
| staff_id | Staff who owns this template. Foreign key to `users.id`. | Bigint |
| title | Template task name. | varchar(500) |
| category | Repeat type. Values: `daily`, `weekly`, `monthly`, `quarterly`. | varchar(20) |
| sort_order | Display order of the item. | Smallint |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## 5. notifications

In-app alerts sent to users (task assigned, and similar).

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique notification number. Primary key. | uuid |
| type | Notification class / type. | varchar(255) |
| notifiable_type | Model that receives the notification (usually `App\Models\User`). | varchar(255) |
| notifiable_id | User who receives the notification. Foreign key to `users.id`. | Bigint |
| data | Notification payload (task title, due date, and related data). | text |
| read_at | Date and time the user read the notification. Null = unread. | timestamp |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## 6. settings

Store, shift, and system configuration.

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique setting number. Primary key. | Bigint |
| key | Setting key (example: `store.name`). Unique. | varchar(255) |
| value | Setting value. | text |
| group | Setting group. Values include `store`, `shift`, `notifications`, `tasks`, `inventory`, `system`. | varchar(255) |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## 7. personal_access_tokens

Login tokens (Laravel Sanctum).

| Field Name | Description | Data type |
|------------|-------------|-----------|
| id | Unique token number. Primary key. | Bigint |
| tokenable_type | Model that owns the token (`App\Models\User`). | varchar(255) |
| tokenable_id | User who owns the token. Foreign key to `users.id`. | Bigint |
| name | Token name. | text |
| token | Hashed access token. Unique. | varchar(64) |
| abilities | Token permissions. | text |
| last_used_at | Date and time the token was last used. | timestamp |
| expires_at | Date and time the token expires. | timestamp |
| created_at | Date and time the row was created. | timestamp |
| updated_at | Date and time the row was last updated. | timestamp |

---

## Foreign keys

| Table | Column | References | On delete |
|-------|--------|------------|-----------|
| tasks | assigned_to | users.id | SET NULL |
| tasks | created_by | users.id | CASCADE |
| task_comments | task_id | tasks.id | CASCADE |
| task_comments | user_id | users.id | CASCADE |
| task_template_items | staff_id | users.id | CASCADE |
| notifications | notifiable_id | users.id | (polymorphic) |
| personal_access_tokens | tokenable_id | users.id | (polymorphic) |

---

## Allowed values

| Field | Allowed values |
|-------|----------------|
| users.role | `admin`, `staff` |
| users.is_active | `true`, `false` |
| tasks.status | `not_started`, `in_progress`, `completed` |
| tasks.priority | `low`, `medium`, `high` |
| task_template_items.category | `daily`, `weekly`, `monthly`, `quarterly` |
