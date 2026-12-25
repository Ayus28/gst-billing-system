import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api from "../api";
import Modal from "../components/Modal";
import { useAuth } from "../context/AuthContext";

const empty = { name: "", email: "", password: "", role: "staff" };

export default function Staff() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .get("/staff")
      .then((res) => setItems(res.data))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const setField = (e) => setModal({ ...modal, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/staff", modal);
      setModal(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add user");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Remove ${u.name}?`)) return;
    try {
      await api.delete(`/staff/${u._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not remove user");
    }
  };

  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head">
        <div>
          <h3>Team members</h3>
          <p className="d-muted">{items.length} people have access to this business</p>
        </div>
        <button className="btn-primary btn-reset" onClick={() => { setError(""); setModal(empty); }}>
          <Plus size={18} /> Add team member
        </button>
      </div>

      {loading ? (
        <div className="empty">Loading...</div>
      ) : (
        <div className="table-wrap">
          <table className="d-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u._id}>
                  <td className="strong">{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className="badge partial">{u.role}</span></td>
                  <td className="right">
                    {u._id !== user.id && (
                      <button className="icon-btn dark danger" onClick={() => remove(u)} title="Remove">
                        <Trash2 size={17} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Modal title="Add team member" onClose={() => setModal(null)}>
          <form onSubmit={save} className="form-grid">
            <label className="full">
              Full name
              <input name="name" value={modal.name} onChange={setField} required />
            </label>
            <label className="full">
              Email
              <input name="email" type="email" value={modal.email} onChange={setField} required />
            </label>
            <label>
              Password
              <input name="password" type="text" minLength={6} value={modal.password} onChange={setField} required />
            </label>
            <label>
              Role
              <select name="role" value={modal.role} onChange={setField}>
                <option value="manager">Manager</option>
                <option value="staff">Staff</option>
                <option value="accountant">Accountant</option>
              </select>
            </label>
            {error && <div className="form-error full">{error}</div>}
            <div className="modal-actions full">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary btn-reset" disabled={saving}>
                {saving ? "Adding..." : "Add member"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}