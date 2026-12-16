# Chen ERD — whole model

## Job Assign Management System — Lucky Super Market Exchange Square

Rectangle = entity. Diamond = relationship. Oval = attribute. Underline = primary key. Circle **d** = disjoint specialization: every user is exactly one of Admin or Staff.

![Whole Chen ERD](erd-chen-whole.png)

Drawing file: [erd-chen-whole.svg](erd-chen-whole.svg)

Admin and Staff are both stored in `users`. The column `role` is `admin` or `staff`.

## Relationships

All of these are 1 to N.

| Relationship | From | To | Foreign key |
|---|---|---|---|
| manages | Admin | Staff | users.role |
| creates | Admin | Task | created_by |
| configures | Admin | Setting | — |
| assigned | Staff | Task | assigned_to |
| writes | Staff | Task_Comment | user_id |
| has | Task | Task_Comment | task_id |
| owns | Staff | Task_Template | staff_id |
| receives | Staff | Notification | notifiable_id |

## User

Shared by Admin and Staff.

<u>id</u>, staff_id, name, email, password, role, position, phone_number, gender, start_date, location_row, day_off, store_name, shift, avatar, is_active

## Task

<u>id</u>, title, description, status, priority, due_date, completed_at

Foreign keys on the relationships: created_by, assigned_to

## Task_Comment

<u>id</u>, comment, photo_proof

Foreign keys on the relationships: task_id, user_id

## Task_Template

<u>id</u>, title, category, sort_order

Foreign key on the relationship: staff_id

category is daily, weekly, monthly, or quarterly.

## Notification

<u>id</u>, type, notifiable_type, data, read_at

Foreign key on the relationship: notifiable_id

## Setting

<u>id</u>, key, value, group

group is store, shift, notifications, tasks, inventory, or system.

Every table also stores created_at and updated_at. Those timestamps are left off the ovals.
