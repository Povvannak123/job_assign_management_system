# Admin Flowchart
## Job Assign Management System — Lucky Super Market Exchange Square

![Admin Flowchart](./admin-flowchart.png)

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

## Steps

1. **Start**
2. **Input Credentials** — admin enters staff ID and password
3. **Sign In**
   - **No** — invalid login, return to Input Credentials
   - **Yes** — open Admin Dashboard
4. **Dashboard** — choose a module
   - **Staff Mgt** — create, edit, activate / deactivate staff
   - **Task Mgt** — create, edit, assign, delete tasks
   - **Reports** — view performance by date range
   - **Settings** — store, shift, and system settings
5. **Action** — Add, Edit, Update, Delete
6. **End**
