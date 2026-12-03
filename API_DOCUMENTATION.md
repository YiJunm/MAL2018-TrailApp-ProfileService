\# REST API Documentation – Country Trust TrailApp



\## 1. API Information

\- Application Name: Country Trust TrailApp (ProfileService \& ActivityService)

\- Backend Framework: Python Flask (with Flasgger / Swagger UI)

\- ProfileService Base URL: http://localhost:5000 (Swagger UI: http://localhost:5000/apidocs)

\- ActivityService Base URL: http://localhost:5001 (Swagger UI: http://localhost:5001/apidocs)

\- Database: Microsoft SQL Server (TrailAppDB, schema CW2)



\## 2. Authentication \& Test Accounts

\- Users log in via POST /api/login. The frontend stores session state in sessionStorage and sends X-User-Role and X-User-Id headers on update/delete requests.

\- Note: Full stateless JWT token signing is not implemented yet in this prototype.



| Email | Role | Access Level |

| :--- | :--- | :--- |

| grace@plymouth.ac.uk | Administrator (role\_id: 1) | View all profiles, inspect details, create/edit/delete users |

| tim@plymouth.ac.uk | General User (role\_id: 2) | View/update own profile \& preferences, log/delete own activities |

| ada@plymouth.ac.uk | General User (role\_id: 2) | View/update own profile \& preferences, log/delete own activities |



\## 3. API Endpoints Summary



| Service | Method | Endpoint | Purpose |

| :--- | :--- | :--- | :--- |

| ProfileService (:5000) | GET | /api/health | Check API health and SQL Server CW2 connection |

| ProfileService (:5000) | POST | /api/login | Authenticate user credentials and return profile/role |

| ProfileService (:5000) | GET | /api/users | Retrieve all user profiles and preferences |

| ProfileService (:5000) | GET | /api/users/<user\_id> | Retrieve a single user profile by ID |

| ProfileService (:5000) | POST | /api/users | Create a new user profile and sync preferences |

| ProfileService (:5000) | PUT | /api/users/<user\_id> | Update user profile details and preferences |

| ProfileService (:5000) | DELETE | /api/users/<user\_id> | Delete user preferences and user profile record |

| ActivityService (:5001) | GET | /api/health | Check ActivityService status and database connection |

| ActivityService (:5001) | GET | /api/activities/user/<user\_id> | Retrieve completed activities and summary stats for a user |

| ActivityService (:5001) | POST | /api/activities | Log a new completed trail activity |

| ActivityService (:5001) | DELETE | /api/activities/<activity\_id> | Delete an activity record by ID |



\## 4. Sample Requests \& Responses



\### 4.1 User Login (POST /api/login)

\- Request Body: {"email": "grace@plymouth.ac.uk", "password": "ISAD123!"}

\- Response (200 OK): {"message": "Login successful", "user": {"user\_id": 1, "username": "Grace Hopper", "email": "grace@plymouth.ac.uk", "role\_id": 1, "role\_name": "Administrator"}}

\- Error (401 Unauthorized): {"error": "Invalid email or password"}



\### 4.2 Create User Profile (POST /api/users)

\- Request Body: {"username": "new\_walker", "email": "walker@plymouth.ac.uk", "preferences": "Hiking, Trail Running", "role\_id": 2}

\- Response (201 Created): Returns the created user object.

\- Errors: 400 Bad Request (missing username), 409 Conflict (duplicate email or username).



\### 4.3 Log Completed Activity (POST /api/activities)

\- Request Body: {"user\_id": 2, "trail\_name": "Cornwall Coast Path", "activity\_type": "Hiking", "distance\_km": 9.5, "duration\_mins": 140, "completed\_date": "2026-12-02"}

\- Response (201 Created): {"message": "Activity logged successfully", "activity\_record\_id": 1}



\## 5. HTTP Status Codes \& Security Notes

\- Status Codes: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 500 Internal Server Error.

\- Security: Both Flask services use parameterised SQL queries (?) to prevent SQL injection and enable CORS via flask-cors.

