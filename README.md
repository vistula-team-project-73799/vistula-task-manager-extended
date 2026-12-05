# Vistula Task Manager – Extended

Practical Assignment – Advanced Task Manager & Team Collaboration (Team Project – IT).

**Student ID:** 73799

## Links

- Live application: https://vistula-team-project-73799.github.io/vistula-task-manager-extended/
- Statistics page: https://vistula-team-project-73799.github.io/vistula-task-manager-extended/statistics.html
- Application info: https://vistula-team-project-73799.github.io/vistula-task-manager-extended/info.json
- Repository: https://github.com/vistula-team-project-73799/vistula-task-manager-extended

## Technologies

- HTML, CSS, JavaScript (no framework, no backend server)
- Supabase (PostgreSQL) and the Supabase REST API
- GitHub Pages

## Features

- Display, create, edit and delete tasks; mark them completed / incomplete
- Display and create categories
- Assign a category to a task and change it (Edit → choose another category → Save changes)
- Category name shown next to each task
- Filter by category and by completion status (also combined, e.g. incomplete tasks in University)
- Statistics page (`statistics.html`), implemented by my teammate through a Pull Request
- All data is stored in Supabase and stays after refreshing the page

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure: task form, filters, task list, category form |
| `app.js` | All logic: requests to the Supabase REST API and rendering |
| `style.css` | Styles |
| `config.json` | Public Supabase configuration (project URL + publishable key) |
| `info.json` | Application information (`studentId`, `applicationName`, `version`) |
| `statistics.html` | Statistics page (teammate's Pull Request) |
| `database.sql` | SQL that creates the tables, the relationship, RLS policies and sample data |

## Database structure

A separate Supabase project is used as the demonstration database, so the database of
Practical Assignment 1 is not changed.

**categories**

| Column | Type | Rules |
|---|---|---|
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

**tasks**

| Column | Type | Rules |
|---|---|---|
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default `false` |
| category_id | BIGINT | Required, foreign key → `categories.id` |

## Relationship between tasks and categories

**One-to-many:** one category can contain many tasks, and each task belongs to exactly one category.

The relationship is created by the foreign key `tasks.category_id → categories.id`. The database
refuses a task whose `category_id` does not exist in `categories`. Because of this foreign key,
the Supabase REST API can return a task together with its category in one request:
`select=*,categories(name)`.

```
categories (1) ──────< tasks (many)
   id  <──────────── category_id
```

## Security (Row Level Security)

The publishable key in `config.json` is public by design. Access is controlled by RLS policies
(see `database.sql`):
- `categories`: anonymous users may **read** and **create**, but not update or delete
- `tasks`: anonymous users may read, create, update and delete (demo data only)

No secret keys, service role keys or database passwords are stored in this repository.

## REST API requests

Base URL: `https://<project-ref>.supabase.co/rest/v1`
Headers on every request: `apikey: <publishable key>`, `Content-Type: application/json`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` | Create a category, body `{"name":"Sport"}` |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from category 1 |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| PATCH | `/tasks?id=eq.1` | Update task 1, e.g. body `{"category_id":2}` |

Example (curl):

```bash
URL=https://<project-ref>.supabase.co/rest/v1
KEY=<publishable key>

curl "$URL/categories?select=*" -H "apikey: $KEY"
curl "$URL/tasks?select=*,categories(name)" -H "apikey: $KEY"
curl "$URL/tasks?category_id=eq.1&completed=eq.false" -H "apikey: $KEY"
curl -X POST "$URL/categories" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"name":"Sport"}'
curl -X PATCH "$URL/tasks?id=eq.1" -H "apikey: $KEY" -H "Content-Type: application/json" -d '{"category_id":2}'
```

Example response of `GET /tasks?select=*,categories(name)`:

```json
[
  { "id": 1, "title": "Fuzzy Logic homework", "description": "Exercises 1-5",
    "completed": false, "category_id": 1, "categories": { "name": "University" } }
]
```

## How to run

1. Create a new Supabase project and run `database.sql` in the SQL Editor.
2. Put the project URL and publishable key into `config.json`.
3. Serve the folder over HTTP (e.g. `python3 -m http.server 8000`) or open the GitHub Pages link.

## Team collaboration

Teammate: student **72011** ([vistula-team-project-72011](https://github.com/vistula-team-project-72011)).

| Merged Pull Request | Description |
|---|---|
| [vistula-team-project-73799/vistula-task-manager-extended#1](https://github.com/vistula-team-project-73799/vistula-task-manager-extended/pull/1) | Teammate (72011) added `statistics.html` to this repository; reviewed, tested and merged by me |
| [vistula-team-project-72011/vistula-task-manager-extended#1](https://github.com/vistula-team-project-72011/vistula-task-manager-extended/pull/1) | I (73799) added the equivalent statistics page to my teammate's repository ([live](https://vistula-team-project-72011.github.io/vistula-task-manager-extended/statistics.html)) |
