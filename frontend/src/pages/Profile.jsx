import { useState } from "react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import Staff from "./Staff";

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    setSaving(true);
    try {
      await api.put("/auth/password", form);
      setMsg("Password updated");
      setForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Could not update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My profile</h1>
          <p className="d-muted">Your account and team</p>
        </div>
      </div>

      <div className="panel profile-card">
        <div className="avatar big">{user?.name?.[0]?.toUpperCase()}</div>
        <div>
          <div className="profile-name">{user?.name}</div>
          <div className="d-muted">{user?.email}</div>
          <span className="badge paid">{user?.role}</span>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16, maxWidth: 520 }}>
        <div className="panel-head"><h3>Change password</h3></div>
        <form onSubmit={changePassword}>
          <label className="field-label">
            Current password
            <input name="currentPassword" type="password" value={form.currentPassword} onChange={setField} required />
          </label>
          <label className="field-label">
            New password
            <input name="newPassword" type="password" minLength={6} value={form.newPassword} onChange={setField} required />
          </label>
          {error && <div className="form-error">{error}</div>}
          {msg && <div className="form-ok">{msg}</div>}
          <button type="submit" className="btn-primary btn-reset" style={{ marginTop: 12 }} disabled={saving}>
            {saving ? "Saving..." : "Update password"}
          </button>
        </form>
      </div>

      {user?.role === "admin" && <Staff />}
    </div>
  );
}