// src/App.jsx
import React, { useEffect, useState } from "react";
import { api } from "./api/api";

/**
 * Minimal teaching app in one file:
 * - useEffect: initial fetch (with AbortController cleanup)
 * - Controlled form: name, email, password, mobile
 * - Create (POST), Inline Edit (all fields -> PUT), Delete (DELETE)
 */

export default function App() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", mobile: "" });

  // Inline edit state
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", password: "", mobile: "" });

  // initial load
  useEffect(() => {
    const ac = new AbortController();
    async function load() {
      setLoading(true);
      setErr("");
      try {
        const data = await api.listUsers(ac.signal);
        setUsers(data || []);
      } catch (e) {
        if (e.name !== "AbortError") setErr(e.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => ac.abort(); // cleanup to avoid state updates after unmount
  }, []);

  function onChange(e) {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  }

  function validate(obj) {
    if (!obj.name.trim()) return "Name required";
    if (!/\S+@\S+\.\S+/.test(obj.email)) return "Valid email required";
    if (obj.password.length < 6) return "Password >= 6 chars";
    if (!/^\d{10}$/.test(obj.mobile)) return "Mobile must be 10 digits";
    return null;
  }

  async function handleCreate(e) {
    e.preventDefault();
    const v = validate(form);
    if (v) { setErr(v); return; }
    setErr("");
    // optimistic UI: show immediately
    const tempId = Date.now();
    const optimistic = { id: tempId, ...form };
    setUsers(u => [optimistic, ...u]);
    setForm({ name: "", email: "", password: "", mobile: "" });

    try {
      const created = await api.createUser(form);
      // replace optimistic with server object
      setUsers(u => u.map(x => x.id === tempId ? created : x));
    } catch (e) {
      // revert optimistic
      setUsers(u => u.filter(x => x.id !== tempId));
      setErr(e.message || "Create failed");
    }
  }

  // Start editing a user: populate editForm and set editId
  function startEdit(user) {
    setEditId(user.id);
    setEditForm({
      name: user.name || "",
      email: user.email || "",
      password: user.password || "",
      mobile: user.mobile || ""
    });
    setErr("");
  }

  // Cancel edit: discard changes
  function cancelEdit() {
    setEditId(null);
    setEditForm({ name: "", email: "", password: "", mobile: "" });
  }

  // Save edit: validate -> PUT -> update UI (optimistic + sync)
  async function saveEdit(id) {
    const v = validate(editForm);
    if (v) { setErr(v); return; }
    setErr("");
    // optimistic update locally
    setUsers(u => u.map(x => x.id === id ? { id, ...editForm } : x));
    try {
      const updated = await api.updateUser(id, editForm);
      // replace with server response (if it differs)
      if (updated) setUsers(u => u.map(x => x.id === id ? updated : x));
    } catch (e) {
      setErr(e.message || "Update failed");
      // recovery: reload list from server
      try {
        const fresh = await api.listUsers();
        setUsers(fresh || []);
      } catch {}
    } finally {
      setEditId(null);
      setEditForm({ name: "", email: "", password: "", mobile: "" });
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this user?")) return;
    const snapshot = users;
    setUsers(u => u.filter(x => x.id !== id)); // optimistic remove
    try {
      await api.deleteUser(id);
    } catch (e) {
      setErr(e.message || "Delete failed");
      setUsers(snapshot); // revert
    }
  }

  return (
    <div style={{ maxWidth: 720, margin: "24px auto", padding: 12 }}>
      <h3>useEffect + json-server — Minimal (Inline Edit)</h3>

      <form onSubmit={handleCreate} style={{ marginBottom: 12, border: "1px solid #eee", padding: 12 }}>
        <input name="name" placeholder="Name" value={form.name} onChange={onChange} style={{ display: "block", marginBottom: 6 }} />
        <input name="email" placeholder="Email" value={form.email} onChange={onChange} style={{ display: "block", marginBottom: 6 }} />
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={onChange} style={{ display: "block", marginBottom: 6 }} />
        <input name="mobile" placeholder="Mobile (10 digits)" value={form.mobile} onChange={onChange} style={{ display: "block", marginBottom: 6 }} />
        <button type="submit">Create</button>
      </form>

      {err && <div style={{ color: "crimson", marginBottom: 8 }}>{err} <button onClick={() => setErr("")}>Dismiss</button></div>}

      <div style={{ marginBottom: 8 }}>Users: {loading ? "Loading…" : users.length}</div>

      <div style={{ border: "1px solid #eee", borderRadius: 6 }}>
        {loading ? (
          <div style={{ padding: 12 }}>Loading…</div>
        ) : users.length === 0 ? (
          <div style={{ padding: 12 }}>No users</div>
        ) : (
          users.map(user => {
            const isEditing = editId === user.id;
            return (
              <div key={user.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: 8, borderBottom: "1px solid #fafafa" }}>
                {isEditing ? (
                  <div style={{ flex: 1, display: "grid", gap: 6 }}>
                    <input
                      value={editForm.name}
                      onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="Name"
                    />
                    <input
                      value={editForm.email}
                      onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))}
                      placeholder="Email"
                    />
                    <input
                      type="password"
                      value={editForm.password}
                      onChange={(e) => setEditForm(f => ({ ...f, password: e.target.value }))}
                      placeholder="Password"
                    />
                    <input
                      value={editForm.mobile}
                      onChange={(e) => setEditForm(f => ({ ...f, mobile: e.target.value }))}
                      placeholder="Mobile"
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => saveEdit(user.id)}>Save</button>
                      <button onClick={cancelEdit}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{user.name}</div>
                      <div style={{ fontSize: 13, color: "#555" }}>{user.email} • {user.mobile}</div>
                    </div>
                    <button onClick={() => startEdit(user)}>Edit</button>
                    <button onClick={() => handleDelete(user.id)}>Delete</button>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      <div style={{ marginTop: 12, fontSize: 12, color: "#666" }}>
        Tip: open DevTools Network tab to watch the GET/POST/PUT/DELETE calls.
      </div>
    </div>
  );
}
