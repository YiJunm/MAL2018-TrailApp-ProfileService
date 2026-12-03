# TrailApp ProfileService (COMP2001 / MAL2018 CW2)

Backend and frontend files for the Country Trust TrailApp ProfileService. Built with Python (Flask) and connected to a Microsoft SQL Server database (`TrailAppDB`, `CW2` schema) to handle user login, profiles, roles, and activity preferences.

## Links & Docker Images
- **GitHub:** `https://github.com/YiJunm/MAL2018-TrailApp-ProfileService` (`YiJunm`)
- **Backend Image:** `simyj/trailapp-profileservice-api:latest`
- **Frontend Image:** `simyj/trailapp-profileservice-ui:latest`

## Project Files
- `app.py` – Flask REST API and Swagger (Flasgger) endpoints
- `docker-compose.yml` & `Dockerfile` – Container setup for running the API and UI
- `requirements.txt` – Python libraries (`Flask`, `flask-cors`, `flasgger`, `pyodbc`)
- `sql/01_tables/` – `CW2` table scripts (`Activities`, `ACTIVITY_TYPE`, `ROLES`, `USER_PREFERENCE`, `UserLog`, `Users`)
- `sql/02_views/` – `vw_UserProfile` view script
- `sql/03_stored_procedures/` – Stored procedures for user CRUD (`sp_CreateUserProfile`, `sp_DeleteUser`, `sp_DeleteUserProfile`, `sp_GetUser`, `sp_GetUserProfiles`, `sp_InsertUser`, `sp_UpdateUser`)
- `sql/04_triggers/` – `trg_AfterUserInsert` trigger script
- `frontend/` – Web pages and assets (`index.html`, `login.html`, `js/app.js`, `css/style.css`, `server.py`)

## API Routes (`/api`)
| Method | Route | What it does |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Checks API status and SQL Server `CW2` connection |
| `POST` | `/api/login` | Verifies login credentials and returns user profile and role |
| `GET` | `/api/users` | Lists all user profiles (Administrator view) |
| `GET` | `/api/users/<user_id>` | Gets a single user profile by ID |
| `POST` | `/api/users` | Adds a new user profile after checking duplicate email/username |
| `PUT` | `/api/users/<user_id>` | Updates user profile details and activity preferences |
| `DELETE` | `/api/users/<user_id>` | Deletes a user profile and its preference records |

Swagger UI is at `http://localhost:5000/apidocs`.

## Local Setup (Docker)
1. Start Microsoft SQL Server on port `1433` with `TrailAppDB` and the `CW2` schema ready.
2. Run in the project folder:
   ```bash
   docker compose pull
   docker compose up -d