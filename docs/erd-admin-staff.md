# Chen ERD — Admin and Staff

## Job Assign Management System — Lucky Super Market Exchange Square

Rectangle = entity. Diamond = relationship. Oval = attribute. Underline = primary key.

![Chen ERD with Admin and Staff](erd-chen-admin-staff.png)

Drawing file: [erd-chen-admin-staff.svg](erd-chen-admin-staff.svg)

Admin and Staff are both accounts in the `users` table. `role` separates them: `admin` or `staff`.

## Who does what

**Admin**

- manages many Staff
- creates many Tasks (`created_by`)
- configures many Settings

**Staff**

- is assigned many Tasks (`assigned_to`)
- writes many Task Comments (`user_id`)
- owns many Task Templates (`staff_id`)
- receives many Notifications (`notifiable_id`)

**Task** has many Task Comments (`task_id`).

Every relationship is 1 to N.
