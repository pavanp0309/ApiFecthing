

/**
 * BASE URL for your backend API.
 *
 * - Comes from your .env file:  VITE_API_BASE="http://localhost:4000"
 * - If the env variable is missing, we fall back to localhost:4000
 * - This allows your frontend to easily switch between:
 *      - mock JSON server (local)
 *      - real backend (staging)
 *      - production server
 *
 * Why use an environment variable?
 * → Keeps backend and frontend fully independent.
 */
const BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";



/**
 * Unified response handler for ALL API calls.
 * ----------------------------------------------------------
 * This function:
 *   1. Checks if the backend returned an error (resp.ok = false)
 *   2. Tries to read the JSON body to extract the error message
 *   3. Builds a clean, user-friendly Error object
 *   4. For success:
 *        - Returns parsed JSON
 *        - Returns null for DELETE (204 No Content)
 *
 * Why do we centralize this?
 * → Without this, every API call would need to rewrite error handling code.
 */
async function handleResp(resp) {
  // If HTTP status is NOT in the 200–299 range
  if (!resp.ok) {
    let body = {};

    // Some servers return JSON bodies on failure, some don't.
    // We guard with try/catch so the app never crashes.
    try {
      body = await resp.json();
    } catch {
      body = {};
    }

    // Prefer backend message, then fallback messages
    const message =
      body.message || resp.statusText || "Something went wrong with the API";

    // Create a clean Error object
    const err = new Error(message);
    err.status = resp.status; // attach status for UI/logic use

    throw err; // push error up to the component
  }

  // DELETE operations often return: 204 No Content
  if (resp.status === 204) return null;

  // Normal case → return parsed JSON from backend
  return resp.json();
}



/**
 * API OBJECT
 * ----------------------------------------------------------
 * Contains all CRUD operations for "/users".
 *
 * Each method uses:
 *   - async/await for readability
 *   - fetch() to communicate with json-server
 *   - handleResp() for consistent error and JSON handling
 *
 * This keeps your components clean and focused on UI logic.
 */
export const api = {

  /**
   * GET /users
   * Fetch all users from the backend.
   *
   * Accepts `signal` to support request cancellation
   * (useful inside useEffect cleanup).
   */
  async listUsers(signal) {
    const res = await fetch(`${BASE}/users`, { signal });
    return handleResp(res);
  },



  /**
   * POST /users
   * Create a new user.
   *
   * - user = { name, email, password, mobile }
   * - json-server returns the new user with an "id"
   */
  async createUser(user) {
    const res = await fetch(`${BASE}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });

    return handleResp(res);
  },



  /**
   * PUT /users/:id
   * Update an existing user completely.
   *
   * json-server PUT replaces the whole user object
   * (you can switch to PATCH if you prefer partial updates)
   */
  async updateUser(id, user) {
    const res = await fetch(`${BASE}/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });

    return handleResp(res);
  },



  /**
   * DELETE /users/:id
   * Remove a user.
   *
   * json-server returns 204 No Content
   * → handleResp() converts that into `null`
   */
  async deleteUser(id) {
    const res = await fetch(`${BASE}/users/${id}`, {
      method: "DELETE",
    });

    return handleResp(res);
  },
};
