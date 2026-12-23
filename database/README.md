# Database

Create the MySQL database:

```sql
CREATE DATABASE bot_threads CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Set the matching `DATABASE_URL` in `backend/.env`.

Tables and migrations will be added when the data model and authentication approach are confirmed.
