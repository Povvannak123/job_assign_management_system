# Database Design (Relation Schema)
## Job Assign Management System

Notation:

- **Underline** = Primary Key (PK)
- *Italic* = Foreign Key (FK)
- UK = Unique Key

---

## 1. Relation schemas

### 1.1 users

```
users (
  id,
  staff_id,
  name,
  email,
  password,
  role,
  position,
  phone_number,
  gender,
  start_date,
  location_row,
  day_off,
  store_name,
  shift,
  avatar,
  is_active,
  created_at,
  updated_at
)
```

- PK: `id`
- UK: `staff_id`, `email`

### 1.2 tasks

```
tasks (
  id,
  title,
  description,
  assigned_to,
  created_by,
  status,
  priority,
  due_date,
  completed_at,
  created_at,
  updated_at
)
```

- PK: `id`
- FK: `assigned_to` → users(id)
- FK: `created_by` → users(id)

### 1.3 task_comments

```
task_comments (
  id,
  task_id,
  user_id,
  comment,
  photo_proof,
  created_at,
  updated_at
)
```

- PK: `id`
- FK: `task_id` → tasks(id)
- FK: `user_id` → users(id)

### 1.4 task_template_items

```
task_template_items (
  id,
  staff_id,
  title,
  category,
  sort_order,
  created_at,
  updated_at
)
```

- PK: `id`
- FK: `staff_id` → users(id)

### 1.5 notifications

```
notifications (
  id,
  type,
  notifiable_type,
  notifiable_id,
  data,
  read_at,
  created_at,
  updated_at
)
```

- PK: `id`
- FK: `notifiable_id` → users(id)  *(polymorphic with `notifiable_type`)*

### 1.6 settings

```
settings (
  id,
  key,
  value,
  group,
  created_at,
  updated_at
)
```

- PK: `id`
- UK: `key`
- No foreign key (standalone key-value store)

### 1.7 personal_access_tokens

```
personal_access_tokens (
  id,
  tokenable_type,
  tokenable_id,
  name,
  token,
  abilities,
  last_used_at,
  expires_at,
  created_at,
  updated_at
)
```

- PK: `id`
- UK: `token`
- FK: `tokenable_id` → users(id)  *(polymorphic with `tokenable_type`)*

---

## 2. Compact form (for the report)

**users** (**<u>id</u>**, staff_id, name, email, password, role, position, phone_number, gender, start_date, location_row, day_off, store_name, shift, avatar, is_active, created_at, updated_at)

**tasks** (**<u>id</u>**, title, description, *assigned_to*, *created_by*, status, priority, due_date, completed_at, created_at, updated_at)

**task_comments** (**<u>id</u>**, *task_id*, *user_id*, comment, photo_proof, created_at, updated_at)

**task_template_items** (**<u>id</u>**, *staff_id*, title, category, sort_order, created_at, updated_at)

**notifications** (**<u>id</u>**, type, notifiable_type, *notifiable_id*, data, read_at, created_at, updated_at)

**settings** (**<u>id</u>**, key, value, group, created_at, updated_at)

**personal_access_tokens** (**<u>id</u>**, tokenable_type, *tokenable_id*, name, token, abilities, last_used_at, expires_at, created_at, updated_at)

---

## 3. Referential integrity

| Child relation | Foreign key | Parent relation | Delete rule |
|----------------|-------------|-----------------|-------------|
| tasks | assigned_to | users.id | SET NULL |
| tasks | created_by | users.id | CASCADE |
| task_comments | task_id | tasks.id | CASCADE |
| task_comments | user_id | users.id | CASCADE |
| task_template_items | staff_id | users.id | CASCADE |
| notifications | notifiable_id | users.id | polymorphic |
| personal_access_tokens | tokenable_id | users.id | polymorphic |

---

## 4. Relationship mapping

| Relationship (from ERD) | Mapping | Cardinality |
|-------------------------|---------|-------------|
| users **creates** tasks | `tasks.created_by` | 1 : N |
| users **assigned** tasks | `tasks.assigned_to` | 1 : N |
| users **writes** task_comments | `task_comments.user_id` | 1 : N |
| tasks **has** task_comments | `task_comments.task_id` | 1 : N |
| users **defines** task_template_items | `task_template_items.staff_id` | 1 : N |
| users **receives** notifications | `notifications.notifiable_id` | 1 : N |
| users **owns** personal_access_tokens | `personal_access_tokens.tokenable_id` | 1 : N |

---

## 5. Relational schema diagram

```mermaid
erDiagram
    users ||--o{ tasks : "creates (created_by)"
    users ||--o{ tasks : "assigned (assigned_to)"
    users ||--o{ task_comments : "writes (user_id)"
    tasks ||--o{ task_comments : "has (task_id)"
    users ||--o{ task_template_items : "defines (staff_id)"
    users ||--o{ notifications : "receives (notifiable_id)"
    users ||--o{ personal_access_tokens : "owns (tokenable_id)"
    settings

    users {
        bigint id PK
        varchar staff_id UK
        varchar name
        varchar email UK
        varchar password
        varchar role
        varchar position
        varchar phone_number
        varchar gender
        date start_date
        varchar location_row
        varchar day_off
        varchar store_name
        varchar shift
        varchar avatar
        boolean is_active
    }

    tasks {
        bigint id PK
        varchar title
        text description
        bigint assigned_to FK
        bigint created_by FK
        varchar status
        varchar priority
        date due_date
        timestamp completed_at
    }

    task_comments {
        bigint id PK
        bigint task_id FK
        bigint user_id FK
        text comment
        varchar photo_proof
    }

    task_template_items {
        bigint id PK
        bigint staff_id FK
        varchar title
        varchar category
        smallint sort_order
    }

    notifications {
        uuid id PK
        varchar type
        varchar notifiable_type
        bigint notifiable_id FK
        text data
        timestamp read_at
    }

    settings {
        bigint id PK
        varchar key UK
        text value
        varchar group
    }

    personal_access_tokens {
        bigint id PK
        varchar tokenable_type
        bigint tokenable_id FK
        text name
        varchar token UK
        timestamp expires_at
    }
```
