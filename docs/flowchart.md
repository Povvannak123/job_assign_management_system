# Flowchart
## Job Assign Management System

Simple admin and staff flows, in the same style as the sample.

---

## 1. Admin

```mermaid
flowchart TD
    A(["Start"]) --> B[/"Input Credentials"/]
    B --> C{"Sign In"}
    C -->|No| B
    C -->|Yes| D["Dashboard"]

    D --> E["Staff Mgt"]
    D --> F["Task Mgt"]
    D --> G["Reports"]
    D --> H["Settings"]

    E --> I["Action<br/>(Add, Edit, Update, Delete)"]
    F --> I
    G --> I
    H --> I

    I --> J(["End"])
```

---

## 2. Staff

```mermaid
flowchart TD
    A(["Start"]) --> B[/"Input Credentials"/]
    B --> C{"Sign In"}
    C -->|No| B
    C -->|Yes| D["Staff Dashboard"]

    D --> E["My Tasks"]
    D --> F["Notifications"]
    D --> G["Profile"]

    E --> H["Action<br/>(Start, Complete, Comment)"]
    F --> H
    G --> H

    H --> I(["End"])
```

---

## Steps

### Admin
1. Start
2. Input staff ID and password
3. Sign in — **No** returns to input, **Yes** opens Dashboard
4. Choose **Staff Mgt**, **Task Mgt**, **Reports**, or **Settings**
5. Do **Add / Edit / Update / Delete**
6. End

### Staff
1. Start
2. Input staff ID and password
3. Sign in — **No** returns to input, **Yes** opens Staff Dashboard
4. Choose **My Tasks**, **Notifications**, or **Profile**
5. **Start / Complete / Comment** on a task
6. End
