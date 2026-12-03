\# TrailApp · ProfileService Microservice (COMP2001 / MAL2018 CW2)



A containerised RESTful microservice built with Python (Flask) and Microsoft SQL Server (`CW2` schema) to manage user profiles, roles, and activity preferences for the Country Trust TrailApp.



\## Repository \& Deployment Details

\- \*\*GitHub Username:\*\* `YiJunm`

\- \*\*Repository:\*\* `https://github.com/YiJunm/MAL2018-TrailApp-ProfileService`

\- \*\*Docker Hub Image (API):\*\* `simyj/trailapp-profileservice-api:latest`

\- \*\*Docker Hub Image (UI):\*\* `simyj/trailapp-profileservice-ui:latest`



\## Project Structure

\- `app.py` — Flask RESTful API \& Swagger (Flasgger) specification for `ProfileService`

\- `docker-compose.yml` — Multi-container orchestration for API and frontend UI

\- `Dockerfile` — Container build instructions for the backend service

\- `requirements.txt` — Python dependencies (`Flask`, `flask-cors`, `flasgger`, `pyodbc`)

\- `sql/01\_tables/` — `CW2` table DDL scripts (`Activities`, `ACTIVITY\_TYPE`, `ROLES`, `USER\_PREFERENCE`, `UserLog`, `Users`)

\- `sql/02\_views/` — `CW2` view script (`vw\_UserProfile`)

\- `sql/03\_stored\_procedures/` — `CW2` stored procedures (`sp\_CreateUserProfile`, `sp\_DeleteUser`, `sp\_DeleteUserProfile`, `sp\_GetUser`, `sp\_GetUserProfiles`, `sp\_InsertUser`, `sp\_UpdateUser`)

\- `sql/04\_triggers/` — `CW2` trigger script (`trg\_AfterUserInsert`)

\- `frontend/` — Web interface (`index.html`, `login.html`, `js/app.js`, `css/style.css`, `server.py`)



\## API Endpoints (`/api`)

| Method | Endpoint | Description |

| :--- | :--- | :--- |

| `GET` | `/api/health` | Health check and SQL Server `CW2` connection verification |

| `POST` | `/api/login` | Authenticate user credentials and retrieve profile/role |

| `GET` | `/api/users` | Retrieve all user profiles (`Administrator` view) |

| `GET` | `/api/users/<user\_id>` | Retrieve a single user profile by ID |

| `POST` | `/api/users` | Create a new user profile (with duplicate email/username check) |

| `PUT` | `/api/users/<user\_id>` | Update an existing user profile and activity preferences |

| `DELETE` | `/api/users/<user\_id>` | Delete a user profile and associated preference records |



Swagger UI is available at: `http://localhost:5000/apidocs`



\## Running with Docker Compose

1\. Ensure Microsoft SQL Server is running locally on port `1433` with database `TrailAppDB` and schema `CW2` initialised.

2\. Start the containers:

&#x20;  ```bash

&#x20;  docker compose pull

&#x20;  docker compose up -d

