import os
import pyodbc
from flasgger import Swagger
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)
swagger = Swagger(app)

# SQL Server connection configuration (access host port 1433 from container via host.docker.internal)
DB_SERVER = os.getenv("DB_SERVER", "host.docker.internal,1433")
DB_NAME = os.getenv("DB_NAME", "TrailAppDB")
DB_USER = os.getenv("DB_USER", "sa")
DB_PASSWORD = os.getenv("DB_PASSWORD", "Admin@2026")

CONN_STR = (
    "DRIVER={ODBC Driver 18 for SQL Server};"
    f"SERVER={DB_SERVER};"
    f"DATABASE={DB_NAME};"
    f"UID={DB_USER};"
    f"PWD={DB_PASSWORD};"
    "Encrypt=yes;"
    "TrustServerCertificate=yes;"
)

# Table 2 preset credential accounts and default profile supplemental information
PRESET_CREDENTIALS = {
    "grace@plymouth.ac.uk": {
        "username": "Grace Hopper",
        "password": "ISAD123!",
        "role_id": 1,
    },
    "tim@plymouth.ac.uk": {
        "username": "Tim Berners-Lee",
        "password": "COMP2001!",
        "role_id": 2,
    },
    "ada@plymouth.ac.uk": {
        "username": "Ada Lovelace",
        "password": "insecurePassword",
        "role_id": 2,
    },
}

DEFAULT_EXTRAS = {
    1: {
        "location": "Plymouth, UK",
        "difficulty": "Moderate",
        "bio": "Managing user profiles and supporting Country Trust trail members.",
        "trails_completed": 8,
        "distance_km": 34.0,
        "saved_trails": [
            "Plymouth Hoe Coastal Path · Moderate (6.4 km)",
            "Mount Edgcumbe Woodland Loop · Easy (4.2 km)",
        ],
    },
    2: {
        "location": "Exeter, Devon",
        "difficulty": "Moderate",
        "bio": "Exploring South West walking routes on weekends.",
        "trails_completed": 14,
        "distance_km": 68.5,
        "saved_trails": [
            "Seven Sisters Cliff Walk · Moderate (11.2 km)",
            "Dartmoor High Moor Loop · Challenging (15.6 km)",
        ],
    },
    3: {
        "location": "Bath, Somerset",
        "difficulty": "Easy",
        "bio": "Enjoying relaxed nature walks and landscape photography.",
        "trails_completed": 9,
        "distance_km": 41.2,
        "saved_trails": [
            "Arthur's Seat Ridge Trail · Moderate (5.8 km)",
            "Lake District Tarn Circuit · Easy (4.9 km)",
        ],
    },
}


def get_db_connection():
    return pyodbc.connect(CONN_STR, timeout=5)


def is_authorised_for_user(target_user_id):
    req_role = (request.headers.get("X-User-Role") or "").strip().lower()
    req_uid = (request.headers.get("X-User-Id") or "").strip()
    if not req_role and not req_uid:
        return True
    if "admin" in req_role or req_role == "1":
        return True
    return req_uid.isdigit() and int(req_uid) == int(target_user_id)


def fetch_user_preferences_map(cursor):
    """Retrieve each user's activity preference names from CW2.USER_PREFERENCE JOIN CW2.ACTIVITY_TYPE"""
    prefs_map = {}
    cursor.execute("""
        SELECT up.UserID, atp.ActivityName
        FROM CW2.USER_PREFERENCE up
        JOIN CW2.ACTIVITY_TYPE atp ON up.ActivityID = atp.ActivityID
        ORDER BY up.UserID, atp.ActivityID
    """)
    for row in cursor.fetchall():
        if row.UserID is not None and row.ActivityName is not None:
            prefs_map.setdefault(int(row.UserID), []).append(str(row.ActivityName))
    return prefs_map


def sync_user_preferences(cursor, user_id, pref_text):
    """Synchronize user preference text into CW2.ACTIVITY_TYPE and CW2.USER_PREFERENCE"""
    cursor.execute("DELETE FROM CW2.USER_PREFERENCE WHERE UserID = ?", (user_id,))
    items = [p.strip() for p in str(pref_text or "").split(",") if p.strip()]
    for name in items[:5]:
        cursor.execute(
            "SELECT ActivityID FROM CW2.ACTIVITY_TYPE WHERE LOWER(ActivityName) = LOWER(?)",
            (name,),
        )
        row = cursor.fetchone()
        if row and row.ActivityID is not None:
            act_id = int(row.ActivityID)
        else:
            cursor.execute(
                """
                INSERT INTO CW2.ACTIVITY_TYPE (ActivityName)
                VALUES (?)
                """,
                (name[:100],),
            )
            cursor.execute("SELECT CAST(SCOPE_IDENTITY() AS INT)")
            new_act = cursor.fetchone()
            act_id = int(new_act[0]) if new_act and new_act[0] is not None else 1
        cursor.execute(
            "INSERT INTO CW2.USER_PREFERENCE (UserID, ActivityID) VALUES (?, ?)",
            (user_id, act_id),
        )


def build_user_dict(row, prefs_map):
    uid = int(row.UserID)
    role_id = int(row.RoleID) if row.RoleID is not None else 2
    role_name = getattr(row, "RoleName", None) or (
        "Administrator" if role_id == 1 else "General User"
    )
    pref_list = prefs_map.get(uid, [])
    extra = DEFAULT_EXTRAS.get(
        uid,
        {
            "location": "",
            "difficulty": "Moderate",
            "bio": "",
            "trails_completed": 0,
            "distance_km": 0,
            "saved_trails": [],
        },
    )
    return {
        "user_id": uid,
        "username": str(row.Username or ""),
        "email": str(row.Email or ""),
        "role_id": role_id,
        "role_name": str(role_name),
        "location": extra["location"],
        "difficulty": extra["difficulty"],
        "preferences": ", ".join(pref_list) if pref_list else "",
        "bio": extra["bio"],
        "trails_completed": extra["trails_completed"],
        "distance_km": extra["distance_km"],
        "saved_trails": extra["saved_trails"],
    }


@app.route("/api/health", methods=["GET"])
def health_check():
    """Health check and SQL Server database status
    ---
    tags:
      - System
    responses:
      200:
        description: Service and database connected
      500:
        description: Database connection error
    """
    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT DB_NAME() AS db_name")
            db = cur.fetchone().db_name
        return jsonify({"status": "ok", "database": db, "schema": "CW2"}), 200
    except Exception as e:
        return jsonify({"status": "error", "detail": str(e)}), 500


@app.route("/api/login", methods=["POST"])
def login():
    """Authenticate user with email and password against Table 2 & CW2.Users
    ---
    tags:
      - Authentication
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          required:
            - email
            - password
          properties:
            email:
              type: string
              example: grace@plymouth.ac.uk
            password:
              type: string
              example: ISAD123!
    responses:
      200:
        description: Login successful
      401:
        description: Invalid credentials
    """
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    cred = PRESET_CREDENTIALS.get(email)
    if not cred or cred["password"] != password:
        return jsonify({"error": "Invalid email or password"}), 401

    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            prefs_map = fetch_user_preferences_map(cur)
            cur.execute(
                """
                SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
                FROM CW2.Users u
                LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
                WHERE LOWER(u.Email) = ?
                """,
                (email,),
            )
            row = cur.fetchone()
            if row:
                user_obj = build_user_dict(row, prefs_map)
            else:
                user_obj = {
                    "user_id": None,
                    "username": cred["username"],
                    "email": email,
                    "role_id": cred["role_id"],
                    "role_name": "Administrator" if cred["role_id"] == 1 else "General User",
                }
        return jsonify({"message": "Login successful", "user": user_obj}), 200
    except Exception as e:
        return jsonify({"error": f"Database error: {str(e)}"}), 500


@app.route("/api/users", methods=["GET"])
def get_users():
    """Get all user profiles from CW2.Users
    ---
    tags:
      - Users
    responses:
      200:
        description: List of user profiles
    """
    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            prefs_map = fetch_user_preferences_map(cur)
            cur.execute("""
                SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
                FROM CW2.Users u
                LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
                ORDER BY u.UserID
            """)
            rows = cur.fetchall()
            result = [build_user_dict(r, prefs_map) for r in rows]
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": f"Database error: {str(e)}"}), 500


@app.route("/api/users/<int:user_id>", methods=["GET"])
def get_single_user(user_id):
    """Get a single user profile by ID from CW2.Users
    ---
    tags:
      - Users
    parameters:
      - name: user_id
        in: path
        type: integer
        required: true
    responses:
      200:
        description: User profile found
      404:
        description: User not found
    """
    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            prefs_map = fetch_user_preferences_map(cur)
            cur.execute(
                """
                SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
                FROM CW2.Users u
                LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
                WHERE u.UserID = ?
                """,
                (user_id,),
            )
            row = cur.fetchone()
            if not row:
                return jsonify({"error": "User not found"}), 404
            return jsonify(build_user_dict(row, prefs_map)), 200
    except Exception as e:
        return jsonify({"error": f"Database error: {str(e)}"}), 500


@app.route("/api/users", methods=["POST"])
def create_user():
    """Create a new user profile in CW2.Users (triggers CW2.trg_AfterUserInsert)
    ---
    tags:
      - Users
    parameters:
      - name: body
        in: body
        required: true
        schema:
          type: object
          required:
            - username
          properties:
            username:
              type: string
              example: new_walker
            email:
              type: string
              example: walker@plymouth.ac.uk
            preferences:
              type: string
              example: Hiking, Trail Running
            role_id:
              type: integer
              example: 2
    responses:
      201:
        description: User profile created
      400:
        description: Missing username
      409:
        description: Email or username already exists
    """
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    if not username:
        return jsonify({"error": "Username is required"}), 400

    email = (data.get("email") or f"{username}@trailapp.local").strip().lower()
    raw_role_id = data.get("role_id")
    role_id = int(raw_role_id) if raw_role_id not in (None, "") else 2
    preferences = data.get("preferences") or ""

    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                SELECT UserID
                FROM CW2.Users
                WHERE LOWER(Email) = ? OR LOWER(Username) = ?
                """,
                (email, username.lower()),
            )
            if cur.fetchone():
                return jsonify({
                    "error": "An account with this email or username already exists."
                }), 409

            cur.execute(
                "SELECT COLUMNPROPERTY(OBJECT_ID('CW2.Users'), 'UserID', 'IsIdentity')"
            )
            is_identity = cur.fetchone()[0]

            if is_identity == 1:
                cur.execute(
                    """
                    SET NOCOUNT ON;
                    DECLARE @InsertedIds TABLE (UserID INT);
                    DECLARE @NewId INT;

                    INSERT INTO CW2.Users (Username, Email, RoleID)
                    OUTPUT INSERTED.UserID INTO @InsertedIds(UserID)
                    VALUES (?, ?, ?);

                    SELECT TOP 1 @NewId = UserID FROM @InsertedIds;
                    SELECT @NewId AS UserID;
                    """,
                    (username[:100], email[:150], role_id),
                )
                row = cur.fetchone()
                new_id = int(row[0]) if row and row[0] is not None else None
                if new_id is None:
                    cur.execute("SELECT CAST(SCOPE_IDENTITY() AS INT)")
                    new_id = int(cur.fetchone()[0])
            else:
                cur.execute("SELECT ISNULL(MAX(UserID), 0) + 1 FROM CW2.Users")
                new_id = int(cur.fetchone()[0])
                cur.execute(
                    """
                    INSERT INTO CW2.Users (UserID, Username, Email, RoleID)
                    VALUES (?, ?, ?, ?)
                    """,
                    (new_id, username[:100], email[:150], role_id),
                )

            if preferences:
                sync_user_preferences(cur, new_id, preferences)
            conn.commit()

            prefs_map = fetch_user_preferences_map(cur)
            cur.execute(
                """
                SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
                FROM CW2.Users u
                LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
                WHERE u.UserID = ?
                """,
                (new_id,),
            )
            created_row = cur.fetchone()
            return jsonify(build_user_dict(created_row, prefs_map)), 201
    except Exception as e:
        print("POST /api/users error:", repr(e), flush=True)
        return jsonify({"error": "Database error", "detail": str(e)}), 500


@app.route("/api/users/<int:user_id>", methods=["PUT"])
def update_user(user_id):
    """Update an existing user profile in CW2.Users and CW2.USER_PREFERENCE
    ---
    tags:
      - Users
    parameters:
      - name: user_id
        in: path
        type: integer
        required: true
      - name: body
        in: body
        required: true
        schema:
          type: object
          properties:
            username:
              type: string
            email:
              type: string
            preferences:
              type: string
            role_id:
              type: integer
    responses:
      200:
        description: User updated
      403:
        description: Forbidden
      404:
        description: User not found
    """
    if not is_authorised_for_user(user_id):
        return jsonify({"error": "Forbidden: insufficient permissions"}), 403

    data = request.get_json(silent=True) or {}

    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                "SELECT UserID, Username, Email, RoleID FROM CW2.Users WHERE UserID = ?",
                (user_id,),
            )
            existing = cur.fetchone()
            if not existing:
                return jsonify({"error": "User not found"}), 404

            raw_username = data.get("username")
            new_username = (
                str(raw_username).strip()
                if raw_username is not None and str(raw_username).strip() != ""
                else str(existing.Username or "")
            )

            raw_email = data.get("email")
            new_email = (
                str(raw_email).strip().lower()
                if raw_email is not None and str(raw_email).strip() != ""
                else str(existing.Email or "")
            )

            new_role_id = int(existing.RoleID) if existing.RoleID is not None else 2
            raw_role = data.get("role_id") if "role_id" in data else data.get("role")
            if raw_role is not None and str(raw_role).strip() != "":
                role_str = str(raw_role).strip().lower()
                if role_str in ("1", "admin", "administrator"):
                    new_role_id = 1
                elif role_str in ("2", "user", "general user"):
                    new_role_id = 2
                else:
                    new_role_id = int(role_str)

            cur.execute(
                """
                UPDATE CW2.Users
                SET Username = ?, Email = ?, RoleID = ?
                WHERE UserID = ?
                """,
                (new_username[:100], new_email[:150], new_role_id, user_id),
            )

            pref_key = (
                "preferences"
                if "preferences" in data
                else ("trail_preferences" if "trail_preferences" in data else None)
            )
            if pref_key is not None:
                sync_user_preferences(cur, user_id, data.get(pref_key))

            conn.commit()

            prefs_map = fetch_user_preferences_map(cur)
            cur.execute(
                """
                SELECT u.UserID, u.Username, u.Email, u.RoleID, r.RoleName
                FROM CW2.Users u
                LEFT JOIN CW2.ROLES r ON u.RoleID = r.RoleID
                WHERE u.UserID = ?
                """,
                (user_id,),
            )
            updated_row = cur.fetchone()
            return jsonify(build_user_dict(updated_row, prefs_map)), 200
    except Exception as e:
        print("PUT /api/users error:", repr(e), flush=True)
        return jsonify({"error": "Database error", "detail": str(e)}), 500


@app.route("/api/users/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):
    """Delete a user profile and associated preferences from CW2
    ---
    tags:
      - Users
    parameters:
      - name: user_id
        in: path
        type: integer
        required: true
    responses:
      200:
        description: User deleted
      403:
        description: Forbidden
      404:
        description: User not found
    """
    if not is_authorised_for_user(user_id):
        return jsonify({"error": "Forbidden: insufficient permissions"}), 403

    try:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT UserID, Username FROM CW2.Users WHERE UserID = ?", (user_id,))
            existing = cur.fetchone()
            if not existing:
                return jsonify({"error": "User not found"}), 404

            cur.execute("DELETE FROM CW2.USER_PREFERENCE WHERE UserID = ?", (user_id,))
            cur.execute("DELETE FROM CW2.Users WHERE UserID = ?", (user_id,))
            conn.commit()

            return jsonify(
                {
                    "message": "Profile and associated data deleted",
                    "user_id": int(existing.UserID),
                    "username": str(existing.Username or ""),
                }
            ), 200
    except Exception as e:
        print("DELETE /api/users error:", repr(e), flush=True)
        return jsonify({"error": "Database error", "detail": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
    