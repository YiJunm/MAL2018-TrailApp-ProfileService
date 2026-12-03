const API_BASE = "http://localhost:5000";
const ACTIVITY_API_BASE = "http://localhost:5001";

const alertBox = document.getElementById("alertBox");
const roleBadge = document.getElementById("roleBadge");
const currentUserLabel = document.getElementById("currentUserLabel");
const logoutBtn = document.getElementById("logoutBtn");
const generalUserSection = document.getElementById("generalUserSection");
const adminSection = document.getElementById("adminSection");

function showAlert(message, type = "info") {
  if (!alertBox) return;
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
}

function hideAlert() {
  if (!alertBox) return;
  alertBox.className = "alert hidden";
  alertBox.textContent = "";
}

let session = null;
try {
  const raw = sessionStorage.getItem("trailapp_session");
  if (raw) session = JSON.parse(raw);
} catch {
  session = null;
}

if (!session || !session.email) {
  window.location.replace("/login.html");
}

function authHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (session && session.role) {
    headers["X-User-Role"] = String(session.role);
  }
  if (session && session.user_id) {
    headers["X-User-Id"] = String(session.user_id);
  }
  return headers;
}

function getDemoExtras(user) {
  return {
    location: (user && user.location) || "",
    difficulty: (user && user.difficulty) || "Moderate",
    preferences: (user && user.preferences) || "",
    bio: (user && user.bio) || "",
    trails_completed: Number((user && user.trails_completed) ?? 0),
    distance_km: Number((user && user.distance_km) ?? 0),
    saved_trails: Array.isArray(user && user.saved_trails)
      ? [...user.saved_trails]
      : []
  };
}

async function fetchActivityData(userId) {
  if (!userId) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${ACTIVITY_API_BASE}/api/activities/user/${userId}`, {
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const activities = Array.isArray(data && data.activities)
      ? data.activities
      : Array.isArray(data)
        ? data
        : [];
    const summary = data && data.summary
      ? {
          trails_completed: Number(data.summary.trails_completed ?? activities.length ?? 0),
          distance_km: Number(data.summary.total_distance_km ?? 0)
        }
      : null;
    return { summary, activities };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function fetchActivitySummary(userId) {
  const payload = await fetchActivityData(userId);
  return payload ? payload.summary : null;
}

async function fetchUsersSafely() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE}/api/users`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    clearTimeout(timer);
    showAlert(`Backend API unreachable (${err.message}). Displaying session state.`, "info");
    return [];
  }
}

async function fetchSingleUser(userId) {
  const res = await fetch(`${API_BASE}/api/users/${userId}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

function initGeneralUserView(users) {
  adminSection.classList.add("hidden");
  generalUserSection.classList.remove("hidden");

  const myUsernameInput = document.getElementById("myUsername");
  const myLocationInput = document.getElementById("myLocation");
  const myDifficultySelect = document.getElementById("myDifficulty");
  const myPreferencesInput = document.getElementById("myPreferences");
  const myBioInput = document.getElementById("myBio");
  const myProfileForm = document.getElementById("myProfileForm");
  const saveMyProfileBtn = document.getElementById("saveMyProfileBtn");
  const deleteMyProfileBtn = document.getElementById("deleteMyProfileBtn");
  const addTrailForm = document.getElementById("addTrailForm");
  const newTrailInput = document.getElementById("newTrailInput");
  const loggedActivitiesListEl = document.getElementById("loggedActivitiesList");

  const logActivityForm = document.getElementById("logActivityForm");
  const logActivityBtn = document.getElementById("logActivityBtn");
  const actTrailNameInput = document.getElementById("actTrailName");
  const actTypeInput = document.getElementById("actType");
  const actDistanceInput = document.getElementById("actDistanceKm");
  const actDurationInput = document.getElementById("actDurationMins");
  const actCompletedDateInput = document.getElementById("actCompletedDate");

  let currentProfile =
    users.find(
      (u) =>
        (session.user_id && Number(u.user_id) === Number(session.user_id)) ||
        (session.email && u.email && u.email.trim().toLowerCase() === session.email.toLowerCase())
    ) || null;

  const extras = getDemoExtras(currentProfile || session);
  let savedTrails = Array.isArray(currentProfile && currentProfile.saved_trails)
    ? [...currentProfile.saved_trails]
    : [...extras.saved_trails];

  let trailsCompleted = Number((currentProfile && currentProfile.trails_completed) ?? extras.trails_completed);
  let distanceKm = Number((currentProfile && currentProfile.distance_km) ?? extras.distance_km);

  function renderLoggedActivities(activities) {
    if (!loggedActivitiesListEl) return;
    loggedActivitiesListEl.innerHTML = "";

    if (!Array.isArray(activities) || !activities.length) {
      const emptyLi = document.createElement("li");
      emptyLi.textContent = "No logged activities yet.";
      loggedActivitiesListEl.appendChild(emptyLi);
      return;
    }

    activities.forEach((act) => {
      const activityId =
        act.activity_record_id ??
        act.activity_id ??
        act.activityId ??
        act.ActivityID ??
        act.Activity_ID ??
        act.id ??
        act.Id ??
        null;
      const trailLabel =
        act.trail_name || act.TrailName || act.trailName || act.activity_type || "Completed Trail";
      const distLabel = act.distance_km ?? act.DistanceKm ?? "";
      const minsLabel = act.duration_mins ?? act.DurationMins ?? "";
      const dateLabel = act.completed_date ?? act.CompletedDate ?? "";

      const li = document.createElement("li");
      li.style.display = "flex";
      li.style.justifyContent = "space-between";
      li.style.alignItems = "center";
      li.style.gap = "10px";

      const span = document.createElement("span");
      const metaParts = [];
      if (distLabel !== "") metaParts.push(`${distLabel} km`);
      if (minsLabel !== "") metaParts.push(`${minsLabel} mins`);
      if (dateLabel) metaParts.push(String(dateLabel));
      span.textContent = metaParts.length
        ? `${trailLabel} · ${metaParts.join(" · ")}`
        : trailLabel;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger";
      delBtn.textContent = "Delete";
      delBtn.disabled = false;
      delBtn.addEventListener("click", async () => {
        if (!activityId) {
          showAlert("Cannot find activity ID field.", "error");
          return;
        }
        if (!window.confirm(`Delete activity "${trailLabel}"?`)) return;
        delBtn.disabled = true;
        try {
          const res = await fetch(`${ACTIVITY_API_BASE}/api/activities/${activityId}`, {
            method: "DELETE"
          });
          if (!res.ok) {
            const errText = await res.text();
            throw new Error(`HTTP ${res.status} ${errText}`);
          }
          await refreshStatsAndTrails();
          showAlert("Activity deleted and summary updated.", "success");
        } catch (err) {
          delBtn.disabled = false;
          showAlert(`Failed to delete activity: ${err.message}`, "error");
        }
      });

      li.appendChild(span);
      li.appendChild(delBtn);
      loggedActivitiesListEl.appendChild(li);
    });
  }

  async function refreshStatsAndTrails() {
    const activeUserId =
      (currentProfile && currentProfile.user_id) ||
      (session && session.user_id) ||
      null;

    const activityPayload = await fetchActivityData(activeUserId);
    if (activityPayload) {
      if (activityPayload.summary) {
        trailsCompleted = activityPayload.summary.trails_completed;
        distanceKm = activityPayload.summary.distance_km;
      }
      renderLoggedActivities(activityPayload.activities);
    } else {
      renderLoggedActivities([]);
    }

    document.getElementById("statTrailsCompleted").textContent = String(trailsCompleted);
    document.getElementById("statDistanceKm").textContent = `${distanceKm} km`;
    document.getElementById("statSavedCount").textContent = String(savedTrails.length);

    const listEl = document.getElementById("savedTrailsList");
    listEl.innerHTML = "";
    if (!savedTrails.length) {
      const emptyLi = document.createElement("li");
      emptyLi.textContent = "No saved trails yet. Add a trail above.";
      listEl.appendChild(emptyLi);
      return;
    }

    savedTrails.forEach((trailName, idx) => {
      const li = document.createElement("li");
      li.style.display = "flex";
      li.style.justifyContent = "space-between";
      li.style.alignItems = "center";
      li.style.gap = "10px";

      const span = document.createElement("span");
      span.textContent = trailName;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-sm btn-outline";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", async () => {
        const previous = [...savedTrails];
        savedTrails.splice(idx, 1);
        await refreshStatsAndTrails();

        if (currentProfile && currentProfile.user_id) {
          try {
            const res = await fetch(`${API_BASE}/api/users/${currentProfile.user_id}`, {
              method: "PUT",
              headers: authHeaders(),
              body: JSON.stringify({ saved_trails: savedTrails })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            currentProfile.saved_trails = [...savedTrails];
            showAlert("Removed trail from your saved list.", "success");
          } catch (err) {
            savedTrails = previous;
            await refreshStatsAndTrails();
            showAlert(`Failed to update saved trails: ${err.message}`, "error");
          }
        }
      });

      li.appendChild(span);
      li.appendChild(removeBtn);
      listEl.appendChild(li);
    });
  }

  if (currentProfile) {
    myUsernameInput.value = currentProfile.username || "";
    myLocationInput.value = currentProfile.location || extras.location;
    myDifficultySelect.value = currentProfile.difficulty || extras.difficulty;
    myPreferencesInput.value = currentProfile.preferences || extras.preferences;
    myBioInput.value = currentProfile.bio || extras.bio;
    document.getElementById("userCardTitle").textContent = `My Profile (#${currentProfile.user_id})`;
    saveMyProfileBtn.textContent = "Update Profile";
    deleteMyProfileBtn.disabled = false;
  } else {
    myUsernameInput.value = session.username || "";
    myLocationInput.value = extras.location;
    myDifficultySelect.value = extras.difficulty;
    myPreferencesInput.value = extras.preferences;
    myBioInput.value = extras.bio;
    document.getElementById("userCardTitle").textContent = "Create My Profile";
    saveMyProfileBtn.textContent = "Create Profile";
    deleteMyProfileBtn.disabled = true;
  }

  refreshStatsAndTrails();

  if (logActivityForm) {
    logActivityForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert();

      const activeUserId =
        Number((currentProfile && currentProfile.user_id) || (session && session.user_id) || 0);
      const trailName = (actTrailNameInput.value || "").trim();
      const activityType = (actTypeInput.value || "Hiking").trim();
      const distanceKmVal = Number(actDistanceInput.value);
      const durationMinsVal = Number(actDurationInput.value);
      const completedDateVal = (actCompletedDateInput.value || "").trim();

      if (!activeUserId) {
        showAlert("Missing user ID for logging activity.", "error");
        return;
      }
      if (!trailName || !distanceKmVal || distanceKmVal <= 0 || !durationMinsVal || durationMinsVal <= 0 || !completedDateVal) {
        showAlert("Please fill in trail name, valid distance (> 0), duration (> 0), and date.", "error");
        return;
      }

      logActivityBtn.disabled = true;
      try {
        const res = await fetch(`${ACTIVITY_API_BASE}/api/activities`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            activity_type: activityType,
            completed_date: completedDateVal,
            distance_km: distanceKmVal,
            duration_mins: durationMinsVal,
            trail_name: trailName,
            user_id: activeUserId
          })
        });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`HTTP ${res.status} ${errText}`);
        }

        actTrailNameInput.value = "";
        actDistanceInput.value = "";
        actDurationInput.value = "";
        await refreshStatsAndTrails();
        showAlert("Completed activity logged and summary updated.", "success");
      } catch (err) {
        showAlert(`Failed to log activity: ${err.message}`, "error");
      } finally {
        logActivityBtn.disabled = false;
      }
    });
  }

  addTrailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert();
    const trailText = (newTrailInput.value || "").trim();
    if (!trailText) {
      showAlert("Please enter a trail name before adding.", "error");
      return;
    }

    savedTrails.unshift(trailText);
    newTrailInput.value = "";
    await refreshStatsAndTrails();

    if (currentProfile && currentProfile.user_id) {
      try {
        const res = await fetch(`${API_BASE}/api/users/${currentProfile.user_id}`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ saved_trails: savedTrails })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        currentProfile.saved_trails = [...savedTrails];
        showAlert("Trail added to your saved trails.", "success");
      } catch (err) {
        showAlert(`Trail added locally, but API sync failed: ${err.message}`, "info");
      }
    } else {
      showAlert("Trail added to your saved trails.", "success");
    }
  });

  myProfileForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert();

    const username = myUsernameInput.value.trim();
    const location = myLocationInput.value.trim();
    const difficulty = myDifficultySelect.value;
    const preferences = myPreferencesInput.value.trim();
    const bio = myBioInput.value.trim();

    if (!username) {
      showAlert("Username is required to create or update your profile.", "error");
      return;
    }

    saveMyProfileBtn.disabled = true;

    try {
      if (currentProfile && currentProfile.user_id) {
        const res = await fetch(`${API_BASE}/api/users/${currentProfile.user_id}`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({
            username,
            email: currentProfile.email || session.email,
            location,
            difficulty,
            preferences,
            bio,
            saved_trails: savedTrails,
            role_id: currentProfile.role_id || 2
          })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        currentProfile.username = username;
        currentProfile.location = location;
        currentProfile.difficulty = difficulty;
        currentProfile.preferences = preferences;
        currentProfile.bio = bio;
        currentProfile.saved_trails = [...savedTrails];
        session.username = username;
        sessionStorage.setItem("trailapp_session", JSON.stringify(session));
        currentUserLabel.textContent = `${username} (${session.email})`;
        showAlert("Your profile has been updated.", "success");
      } else {
        const res = await fetch(`${API_BASE}/api/users`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            username,
            email: session.email,
            location,
            difficulty,
            preferences,
            bio,
            saved_trails: savedTrails,
            role_id: 2
          })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const created = await res.json();
        currentProfile = created && created.user_id ? created : { username, role_id: 2 };
        if (currentProfile.user_id) {
          session.user_id = currentProfile.user_id;
          session.username = username;
          sessionStorage.setItem("trailapp_session", JSON.stringify(session));
          document.getElementById("userCardTitle").textContent = `My Profile (#${currentProfile.user_id})`;
          saveMyProfileBtn.textContent = "Update Profile";
          deleteMyProfileBtn.disabled = false;
        }
        currentUserLabel.textContent = `${username} (${session.email})`;
        showAlert("Your profile has been created.", "success");
      }
    } catch (err) {
      showAlert(`Profile save failed: ${err.message}`, "error");
    } finally {
      saveMyProfileBtn.disabled = false;
    }
  });

  deleteMyProfileBtn.addEventListener("click", async () => {
    if (!currentProfile || !currentProfile.user_id) return;
    if (!window.confirm("Delete your profile and all associated account data?")) {
      return;
    }

    deleteMyProfileBtn.disabled = true;
    try {
      const res = await fetch(`${API_BASE}/api/users/${currentProfile.user_id}`, {
        method: "DELETE",
        headers: authHeaders()
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      currentProfile = null;
      delete session.user_id;
      sessionStorage.setItem("trailapp_session", JSON.stringify(session));
      myUsernameInput.value = "";
      document.getElementById("userCardTitle").textContent = "Create My Profile";
      saveMyProfileBtn.textContent = "Create Profile";
      showAlert("Your profile and associated data have been deleted.", "success");
    } catch (err) {
      deleteMyProfileBtn.disabled = false;
      showAlert(`Delete failed: ${err.message}`, "error");
    }
  });
}

function initAdminView(users) {
  generalUserSection.classList.add("hidden");
  adminSection.classList.remove("hidden");

  const tbody = document.getElementById("adminUsersBody");
  const refreshBtn = document.getElementById("refreshUsersBtn");
  const searchInput = document.getElementById("adminSearchInput");

  const adminAddForm = document.getElementById("adminAddForm");
  const addUsernameInput = document.getElementById("addUsername");
  const addEmailInput = document.getElementById("addEmail");
  const addRoleIdSelect = document.getElementById("addRoleId");
  const addLocationInput = document.getElementById("addLocation");
  const addDifficultySelect = document.getElementById("addDifficulty");
  const addPreferencesInput = document.getElementById("addPreferences");
  const addUserBtn = document.getElementById("addUserBtn");

  const detailCard = document.getElementById("adminDetailCard");
  const detailUserId = document.getElementById("detailUserId");
  const detailContent = document.getElementById("detailContent");
  const closeDetailBtn = document.getElementById("closeDetailBtn");
  const editCard = document.getElementById("adminEditCard");
  const editForm = document.getElementById("adminEditForm");
  const cancelEditBtn = document.getElementById("cancelEditBtn");

  let allUsers = Array.isArray(users) ? users : [];
  let activeEditUser = null;

  async function submitNewUser() {
    hideAlert();
    const username = (addUsernameInput.value || "").trim();
    const email = (addEmailInput.value || "").trim().toLowerCase();
    const roleId = Number((addRoleIdSelect && addRoleIdSelect.value) || 2);
    const location = (addLocationInput.value || "").trim();
    const difficulty = (addDifficultySelect && addDifficultySelect.value) || "Moderate";
    const preferences = (addPreferencesInput.value || "").trim();

    if (!username) {
      showAlert("Username is required to add a user.", "error");
      return;
    }
    if (!email || !email.includes("@")) {
      showAlert("A valid email is required to add a user.", "error");
      return;
    }

    if (addUserBtn) addUserBtn.disabled = true;

    try {
      const res = await fetch(`${API_BASE}/api/users`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          username,
          email,
          role_id: roleId,
          location,
          difficulty,
          preferences,
          bio: "",
          saved_trails: []
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status} ${errText}`);
      }

      addUsernameInput.value = "";
      addEmailInput.value = "";
      addLocationInput.value = "";
      addPreferencesInput.value = "";

      allUsers = await fetchUsersSafely();
      renderRows(getFilteredUsers());

      const roleLabel = roleId === 1 ? "Administrator" : "General User";
      showAlert(`Added ${roleLabel} "${username}" and refreshed table.`, "success");
    } catch (err) {
      showAlert(`Failed to add user: ${err.message}`, "error");
    } finally {
      if (addUserBtn) addUserBtn.disabled = false;
    }
  }

  if (adminAddForm) {
    adminAddForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitNewUser();
    });
  }

  async function showUserDetails(userObj) {
    const extras = getDemoExtras(userObj);
    const savedList = Array.isArray(userObj.saved_trails)
      ? userObj.saved_trails
      : extras.saved_trails;

    let completed = Number(userObj.trails_completed ?? extras.trails_completed);
    let distance = Number(userObj.distance_km ?? extras.distance_km);

    const activitySummary = await fetchActivitySummary(userObj.user_id);
    if (activitySummary) {
      completed = activitySummary.trails_completed;
      distance = activitySummary.distance_km;
    }

    detailUserId.textContent = String(userObj.user_id ?? "");
    detailContent.innerHTML = "";

    const rows = [
      ["Username", String(userObj.username || "")],
      ["Email", String(userObj.email || "")],
      [
        "Role",
        userObj.role_name || (Number(userObj.role_id) === 1 ? "Administrator" : "General User")
      ],
      ["Location", String(userObj.location || extras.location)],
      ["Preferred Difficulty", String(userObj.difficulty || extras.difficulty)],
      ["Preferences", String(userObj.preferences || extras.preferences)],
      ["Bio", String(userObj.bio || extras.bio)],
      ["Statistics", `${completed} trails completed · ${distance} km · ${savedList.length} saved`],
      ["Saved Trails", savedList.length ? savedList.join("; ") : "None"]
    ];

    rows.forEach(([label, val]) => {
      const p = document.createElement("p");
      p.style.margin = "0";
      p.style.fontSize = "14px";
      const strong = document.createElement("strong");
      strong.textContent = `${label}: `;
      const span = document.createElement("span");
      span.textContent = val;
      p.appendChild(strong);
      p.appendChild(span);
      detailContent.appendChild(p);
    });

    detailCard.classList.remove("hidden");
  }

  closeDetailBtn.addEventListener("click", () => {
    detailCard.classList.add("hidden");
  });

  function getFilteredUsers() {
    const q = (searchInput && searchInput.value ? searchInput.value : "").trim().toLowerCase();
    if (!q) return allUsers;
    return allUsers.filter(
      (u) =>
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q)
    );
  }

  function renderRows(list) {
    tbody.innerHTML = "";
    if (!list.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8;
      td.textContent = "No matching user profiles found.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    list.forEach((u) => {
      const extras = getDemoExtras(u);
      const locText = u.location || extras.location;
      const diffText = u.difficulty || extras.difficulty;
      const prefText = u.preferences || extras.preferences;
      const savedCount = Array.isArray(u.saved_trails)
        ? u.saved_trails.length
        : extras.saved_trails.length;

      const tr = document.createElement("tr");

      const tdId = document.createElement("td");
      tdId.textContent = String(u.user_id ?? "");

      const tdUser = document.createElement("td");
      tdUser.textContent = String(u.username ?? "");

      const tdEmail = document.createElement("td");
      tdEmail.textContent = String(u.email ?? "");

      const tdRole = document.createElement("td");
      tdRole.textContent =
        u.role_name || (Number(u.role_id) === 1 ? "Administrator" : "General User");

      const tdLocDiff = document.createElement("td");
      tdLocDiff.textContent = `${locText} · ${diffText}`;

      const tdPref = document.createElement("td");
      tdPref.textContent = prefText;

      const tdSaved = document.createElement("td");
      tdSaved.textContent = String(savedCount);

      const tdActions = document.createElement("td");
      tdActions.className = "actions-cell";

      const viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "btn btn-sm btn-outline";
      viewBtn.textContent = "View";
      viewBtn.addEventListener("click", async () => {
        try {
          const fresh = await fetchSingleUser(u.user_id);
          await showUserDetails(fresh);
        } catch {
          await showUserDetails(u);
        }
      });

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-sm btn-outline";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => {
        activeEditUser = u;
        document.getElementById("editUserIdLabel").textContent = String(u.user_id ?? "");
        document.getElementById("editUsername").value = u.username || "";
        document.getElementById("editEmail").value = u.email || "";
        document.getElementById("editLocation").value = locText;
        document.getElementById("editDifficulty").value = diffText;
        document.getElementById("editPreferences").value = prefText;
        editCard.classList.remove("hidden");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-sm btn-danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(`Delete user #${u.user_id} (${u.username})?`)) return;
        try {
          const res = await fetch(`${API_BASE}/api/users/${u.user_id}`, {
            method: "DELETE",
            headers: authHeaders()
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          if (detailUserId.textContent === String(u.user_id)) {
            detailCard.classList.add("hidden");
          }
          showAlert(`User #${u.user_id} removed.`, "success");
          allUsers = await fetchUsersSafely();
          renderRows(getFilteredUsers());
        } catch (err) {
          showAlert(`Delete failed: ${err.message}`, "error");
        }
      });

      tdActions.appendChild(viewBtn);
      tdActions.appendChild(editBtn);
      tdActions.appendChild(delBtn);

      tr.appendChild(tdId);
      tr.appendChild(tdUser);
      tr.appendChild(tdEmail);
      tr.appendChild(tdRole);
      tr.appendChild(tdLocDiff);
      tr.appendChild(tdPref);
      tr.appendChild(tdSaved);
      tr.appendChild(tdActions);
      tbody.appendChild(tr);
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderRows(getFilteredUsers());
    });
  }

  cancelEditBtn.addEventListener("click", () => {
    activeEditUser = null;
    editCard.classList.add("hidden");
  });

  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeEditUser) return;

    const updatedUsername = document.getElementById("editUsername").value.trim();
    const updatedEmail = document.getElementById("editEmail").value.trim();
    const updatedLocation = document.getElementById("editLocation").value.trim();
    const updatedDifficulty = document.getElementById("editDifficulty").value;
    const updatedPref = document.getElementById("editPreferences").value.trim();

    if (!updatedUsername) {
      showAlert("Username cannot be empty.", "error");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/users/${activeEditUser.user_id}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          username: updatedUsername,
          email: updatedEmail,
          location: updatedLocation,
          difficulty: updatedDifficulty,
          preferences: updatedPref,
          role_id: activeEditUser.role_id || 2
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      editCard.classList.add("hidden");
      activeEditUser = null;
      showAlert("User profile updated.", "success");
      allUsers = await fetchUsersSafely();
      renderRows(getFilteredUsers());
    } catch (err) {
      showAlert(`Update failed: ${err.message}`, "error");
    }
  });

  refreshBtn.addEventListener("click", async () => {
    hideAlert();
    allUsers = await fetchUsersSafely();
    renderRows(getFilteredUsers());
  });

  renderRows(allUsers);
}

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem("trailapp_session");
  window.location.replace("/login.html");
});

(async function boot() {
  if (!session || !session.email) return;

  const isAdmin =
    Number(session.role_id) === 1 ||
    String(session.role || "").toLowerCase().includes("admin");

  roleBadge.textContent = isAdmin ? "Administrator View" : "General User View";
  currentUserLabel.textContent = `${session.username || "User"} (${session.email})`;

  const users = await fetchUsersSafely();
  if (isAdmin) {
    initAdminView(users);
  } else {
    initGeneralUserView(users);
  }
})();