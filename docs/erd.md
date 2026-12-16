# Entity Relationship Diagram (Chen Model)

## Job Assign Management System — Lucky Super Market Exchange Square

Notation: **rectangle** = entity · **diamond** = relationship · **oval** = attribute · underline = primary key

![Entity Relationship Diagram (Chen Model)](erd-chen-model.png)

Editable drawing: [erd-chen-model.svg](erd-chen-model.svg)

---

## 1. Entities and attributes

Primary keys are underlined.

### users

<u>id</u>, staff_id, name, email, password, role, position, phone_number, gender, start_date, location_row, day_off, store_name, shift, avatar, is_active

### tasks

<u>id</u>, title, description, status, priority, due_date, completed_at

### task_comments

<u>id</u>, comment, photo_proof

### task_template_items

<u>id</u>, title, category, sort_order

### notifications

<u>id</u>, type, data, read_at, notifiable_type

### settings

<u>id</u>, key, value, group

`settings` has no relationship to another entity.

---

## 2. Relationships

| Relationship | Entity | Cardinality | Entity | Foreign key |
|---|---|---|---|---|
| creates | users | 1 : N | tasks | created_by |
| assigned | users | 1 : N | tasks | assigned_to |
| writes | users | 1 : N | task_comments | user_id |
| has | tasks | 1 : N | task_comments | task_id |
| defines | users | 1 : N | task_template_items | staff_id |
| receives | users | 1 : N | notifications | notifiable_id |

Meaning:

1. **creates** — one user can create many tasks. Every task has one creator.
2. **assigned** — one user can be assigned many tasks. A task has at most one assignee.
3. **writes** — one user can write many comments.
4. **has** — one task can have many comments and photo proofs.
5. **defines** — one staff user can have many template items (daily, weekly, monthly, quarterly).
6. **receives** — one user can receive many notifications.

---

## 3. Chen diagram (text)

```
                         (id) (title) (description) (status) (priority) (due_date) (completed_at)
                                            \    |      |       |        |        /
                                             \   |      |       |        |       /
                                              +-------- tasks --------+
                                             /            |            \
                                            /             | 1           \
                                     N     /              |              \ N
                              <creates>                   <has>            <writes>
                             /   (created_by)             |                (user_id)
                            /                             | N
                      1    /                              |
        (id) (staff_id)   /                    +---- task_comments ----+
        (name) (email)   /                     (id) (comment) (photo_proof)
        (password) (role)
        (position) (phone_number)         users
        (gender) (start_date)               |
        (location_row) (day_off)            | 1
        (store_name) (shift)                |
        (avatar) (is_active)            <assigned>
                                            | N
                                            |
                                         tasks
                                        (assigned_to)


        users --1-- <defines> --N-- task_template_items
                    (staff_id)      (id) (title) (category) (sort_order)

        users --1-- <receives> --N-- notifications
                    (notifiable_id)  (id) (type) (data) (read_at) (notifiable_type)

        settings
        (id) (key) (value) (group)
```

---

## 4. Compact schema

users (<u>id</u>, staff_id, name, email, password, role, position, phone_number, gender, start_date, location_row, day_off, store_name, shift, avatar, is_active)

tasks (<u>id</u>, title, description, *assigned_to*, *created_by*, status, priority, due_date, completed_at)

task_comments (<u>id</u>, *task_id*, *user_id*, comment, photo_proof)

task_template_items (<u>id</u>, *staff_id*, title, category, sort_order)

notifications (<u>id</u>, type, notifiable_type, *notifiable_id*, data, read_at)

settings (<u>id</u>, key, value, group)

Underline = primary key. *Italic* = foreign key.

---

## 5. Mermaid preview

This block uses crow's-foot notation so it can be previewed in the editor. The Chen drawing is the figure at the top of this file.

```mermaid
erDiagram
    users ||--o{ tasks : creates
    users ||--o{ tasks : assigned
    users ||--o{ task_comments : writes
    tasks ||--o{ task_comments : has
    users ||--o{ task_template_items : defines
    users ||--o{ notifications : receives

    users {
        bigint id PK
        string staff_id UK
        string name
        string email UK
        string password
        string role
        string position
        string phone_number
        string gender
        date start_date
        string location_row
        string day_off
        string store_name
        string shift
        string avatar
        boolean is_active
    }

    tasks {
        bigint id PK
        string title
        text description
        bigint assigned_to FK
        bigint created_by FK
        string status
        string priority
        date due_date
        timestamp completed_at
    }

    task_comments {
        bigint id PK
        bigint task_id FK
        bigint user_id FK
        text comment
        string photo_proof
    }

    task_template_items {
        bigint id PK
        bigint staff_id FK
        string title
        string category
        smallint sort_order
    }

    notifications {
        uuid id PK
        string type
        string notifiable_type
        bigint notifiable_id FK
        text data
        timestamp read_at
    }

    settings {
        bigint id PK
        string key UK
        text value
        string group
    }
```

---

## 6. Attribute dictionary

Each table also stores `created_at` and `updated_at`. Those timestamps are left off the Chen ovals.

### users

Admin and staff accounts.

| Attribute | Key | Type | Required | Description |
|---|---|---|---|---|
| id | PK | bigint | yes | User number |
| staff_id | UK | varchar(20) | no | Staff login id, for example `00001` |
| name | | varchar(255) | yes | Full name |
| email | UK | varchar(255) | yes | Email address |
| password | | varchar(255) | yes | Hashed password |
| role | | enum | yes | `admin` or `staff`. Default `staff` |
| position | | varchar(255) | no | Job title, such as Cashier or Supervisor |
| phone_number | | varchar(20) | no | Phone number |
| gender | | varchar(10) | no | Gender |
| start_date | | date | no | Date the person started work |
| location_row | | varchar(100) | no | Store aisle or row |
| day_off | | varchar(20) | no | Weekly day off |
| store_name | | varchar(50) | no | Store or branch name |
| shift | | varchar(30) | no | `morning`, `afternoon`, or `night` |
| avatar | | varchar(255) | no | Profile photo path |
| is_active | | boolean | yes | `true` = active. Default `true` |

### tasks

Jobs assigned to staff.

| Attribute | Key | Type | Required | Description |
|---|---|---|---|---|
| id | PK | bigint | yes | Task number |
| title | | varchar(255) | yes | Task name |
| description | | text | no | Task details |
| assigned_to | FK | bigint | no | Staff who must do the task → `users.id`. Empty means unassigned |
| created_by | FK | bigint | yes | User who created the task → `users.id` |
| status | | enum | yes | `not_started`, `in_progress`, or `completed`. Default `not_started` |
| priority | | enum | yes | `low`, `medium`, or `high`. Default `medium` |
| due_date | | date | no | Due date |
| completed_at | | timestamp | no | Time the task was completed |

### task_comments

Comments and photo proof on a task.

| Attribute | Key | Type | Required | Description |
|---|---|---|---|---|
| id | PK | bigint | yes | Comment number |
| task_id | FK | bigint | yes | Task this comment belongs to → `tasks.id` |
| user_id | FK | bigint | yes | User who wrote the comment → `users.id` |
| comment | | text | no | Comment text |
| photo_proof | | varchar(255) | no | Photo proof file path |

### task_template_items

Repeating task templates owned by one staff member.

| Attribute | Key | Type | Required | Description |
|---|---|---|---|---|
| id | PK | bigint | yes | Template item number |
| staff_id | FK | bigint | yes | Staff who owns this template → `users.id` |
| title | | varchar(500) | yes | Template task name |
| category | | enum | yes | `daily`, `weekly`, `monthly`, or `quarterly`. Default `daily` |
| sort_order | | smallint | yes | Display order. Default `0` |

### notifications

In-app alerts, such as a task being assigned.

| Attribute | Key | Type | Required | Description |
|---|---|---|---|---|
| id | PK | uuid | yes | Notification number |
| type | | varchar(255) | yes | Notification class |
| notifiable_type | | varchar(255) | yes | Receiver type. In this system it is a user |
| notifiable_id | FK | bigint | yes | User who receives it → `users.id` |
| data | | text | yes | Payload, such as task title and due date |
| read_at | | timestamp | no | Read time. Empty means unread |

### settings

Store, shift, and system configuration. This entity stands alone.

| Attribute | Key | Type | Required | Description |
|---|---|---|---|---|
| id | PK | bigint | yes | Setting number |
| key | UK | varchar(255) | yes | Setting name, for example `store.name` |
| value | | text | no | Setting value |
| group | | varchar(255) | yes | `store`, `shift`, `notifications`, `tasks`, `inventory`, or `system`. Default `general` |

---

## 7. Cardinality and participation

| Relationship | Cardinality | Users side | Other side | On delete |
|---|---|---|---|---|
| creates | 1 : N | partial — a user may create no tasks | total — every task has one creator | cascade |
| assigned | 1 : N | partial — a user may have no assigned tasks | partial — a task may be unassigned | set null |
| writes | 1 : N | partial — a user may write no comments | total — every comment has one author | cascade |
| has | 1 : N | partial — a task may have no comments | total — every comment belongs to one task | cascade |
| defines | 1 : N | partial — a user may have no template items | total — every template item belongs to one staff user | cascade |
| receives | 1 : N | partial — a user may have no notifications | total — every notification has one receiver | — |

`settings` does not participate in a relationship.
