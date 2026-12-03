# Application Testing Documentation - Country Trust TrailApp

## 1. Testing Information
- Application Name: Country Trust TrailApp (ProfileService & ActivityService)
- Student Name: Sim Yi Jun
- Testing Date: 2026-12-03
- Testing Environment: Docker Desktop & Microsoft SQL Server (TrailAppDB)
- Browser: Chrome / Edge

## 2. Test Environment
- Frontend UI: http://localhost:8080/login.html
- ProfileService API & Swagger: http://localhost:5000 (http://localhost:5000/apidocs)
- ActivityService API & Swagger: http://localhost:5001 (http://localhost:5001/apidocs)
- Database: Microsoft SQL Server (TrailAppDB, schema CW2, port 1433)
- Containers: profileservice-container, activityservice-container, trailapp-ui

## 3. Functional Test Cases

### TC001 - Administrator Login (Valid Credentials)
- Objective: Verify administrator login and redirect to user management view.
- Steps: Open http://localhost:8080/login.html, enter grace@plymouth.ac.uk and ISAD123!, click Sign In.
- Expected Result: Redirect to /index.html showing Administrator View (200 OK).
- Status: Pass | Evidence: TC001_admin_login.png

### TC002 - General User Login (Valid Credentials)
- Objective: Verify general user login and redirect to profile and activity view.
- Steps: Open http://localhost:8080/login.html, enter tim@plymouth.ac.uk and COMP2001!, click Sign In.
- Expected Result: Redirect to /index.html showing General User View (200 OK).
- Status: Pass | Evidence: TC002_user_login.png

### TC003 - Invalid Login Credentials
- Objective: Verify invalid login details are rejected.
- Steps: Open login page, enter an invalid email or wrong password, click Sign In.
- Expected Result: Error alert is displayed and access is blocked (401 Unauthorized).
- Status: Pass | Evidence: TC003_invalid_login.png

### TC004 - Create New User Profile
- Objective: Verify creating a new user profile and preferences via POST /api/users.
- Steps: Submit username new_walker, email walker@plymouth.ac.uk, role 2, and preferences Hiking, Trail Running.
- Expected Result: Profile is created in CW2.Users and preferences are synced (201 Created).
- Status: Pass | Evidence: TC004_create_user.png

### TC005 - View All and Single User Profiles
- Objective: Verify GET /api/users and GET /api/users/<user_id>.
- Steps: Load user list in Administrator View and click View on a user row.
- Expected Result: User rows and detailed profile fields are displayed (200 OK).
- Status: Pass | Evidence: TC005_view_users.png

### TC006 - Update User Profile and Preferences
- Objective: Verify updating profile fields and preferences via PUT /api/users/<user_id>.
- Steps: Edit user profile or preferences and save changes.
- Expected Result: Updated details are saved in CW2 and persist on reload (200 OK).
- Status: Pass | Evidence: TC006_update_user.png

### TC007 - Delete User Profile
- Objective: Verify deleting a user profile via DELETE /api/users/<user_id>.
- Steps: Click Delete on a test user and confirm.
- Expected Result: User preference rows and user record are removed (200 OK).
- Status: Pass | Evidence: TC007_delete_user.png

### TC008 - Log and Delete Completed Activity
- Objective: Verify POST /api/activities and DELETE /api/activities/<activity_id> on ActivityService.
- Steps: Log a completed trail activity in General User View, verify summary updates, then delete the activity.
- Expected Result: Activity is inserted into CW2.Activities (201 Created) and removed when deleted (200 OK).
- Status: Pass | Evidence: TC008_activity_crud.png

## 4. Input Validation & Security Test Cases

### TC009 - Empty Username or Duplicate Account
- Objective: Verify validation on missing username or duplicate email/username.
- Steps: Submit POST /api/users with empty username, or with an existing email/username.
- Expected Result: Returns 400 Bad Request for empty username or 409 Conflict for duplicate account.
- Status: Pass | Evidence: TC009_validation_duplicate.png

### TC010 - Invalid Activity Numeric Values
- Objective: Verify non-positive distance or duration is rejected.
- Steps: Submit POST /api/activities with distance_km <= 0 or duration_mins <= 0.
- Expected Result: Rejected with 400 Bad Request.
- Status: Pass | Evidence: TC010_invalid_activity.png

### TC011 - Unauthenticated Access Redirect
- Objective: Verify accessing /index.html without a session redirects to login.
- Steps: Clear sessionStorage or click Logout, then open http://localhost:8080/index.html.
- Expected Result: Redirects to /login.html.
- Status: Pass | Evidence: TC011_unauthenticated_redirect.png

### TC012 - Cross-User Modification Restriction
- Objective: Verify non-admin requests for another user ID are rejected.
- Steps: Send PUT or DELETE on /api/users/1 with X-User-Role: General User and X-User-Id: 2.
- Expected Result: Rejected with 403 Forbidden.
- Status: Pass | Evidence: TC012_rbac_forbidden.png

## 5. Deployment & Persistence Test Cases

### TC013 - Docker Containers and Health Checks
- Objective: Verify all containers start and health endpoints respond.
- Steps: Run docker compose up -d and docker compose ps, then check /api/health on ports 5000 and 5001.
- Expected Result: All 3 containers are running and both health checks return 200 OK.
- Status: Pass | Evidence: TC013_docker_health.png

### TC014 - Database Persistence Across Container Restarts
- Objective: Verify data remains after stopping and starting containers.
- Steps: Add a record, run docker compose down then docker compose up -d, and check the UI and CW2 tables.
- Expected Result: Saved records remain in SQL Server (TrailAppDB).
- Status: Pass | Evidence: TC014_persistence.png

## 6. Test Summary
- Total: 14 | Passed: 14 | Failed: 0