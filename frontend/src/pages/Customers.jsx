import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import api from "../api";
import Modal from "../components/Modal";
import { STATES } from "../constants/states";

const emptyForm = { name: "", phone: "", email: "", gstin: "", address: "", state: "Haryana" };

export default function Customers() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .get("/customers", { params: { search } })
      .then((res) => setItems(res.data))
      .finally(() => setLoading(false));

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search]);

  const openAdd = () => {
    setError("");
    setModal({ id: null, form: emptyForm });
  };
  const openEdit = (c) => {
    setError("");
    setModal({
      id: c._id,
      form: {
        name: c.name,
        phone: c.phone || "",
        email: c.email || "",
        gstin: c.gstin || "",
        address: c.address || "",
        state: c.state,
      },
    });
  };

  const setField = (e) =>
    setModal({ ...modal, form: { ...modal.form, [e.target.name]: e.target.value } });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (modal.id) await api.put(`/customers/${modal.id}`, modal.form);
      else await api.post("/customers", modal.form);
      setModal(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save customer");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try {
      await api.delete(`/customers/${c._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Customers</h1>
          <p className="d-muted">{items.length} customers</p>
        </div>
        <button className="btn-primary btn-reset" onClick={openAdd}>
          <Plus size={18} /> Add customer
        </button>
      </div>

      <div className="panel">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search customers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="empty">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty">No customers found. Add your first customer.</div>
        ) : (
          <div className="table-wrap">
            <table className="d-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>GSTIN</th>
                  <th>State</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c._id}>
                    <td className="strong">{c.name}</td>
                    <td>{c.phone || "-"}</td>
                    <td>{c.gstin || "-"}</td>
                    <td>{c.state}</td>
                    <td className="right">
                      <button className="icon-btn dark" onClick={() => openEdit(c)} title="Edit">
                        <Pencil size={17} />
                      </button>
                      <button className="icon-btn dark danger" onClick={() => remove(c)} title="Delete">
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <Modal title={modal.id ? "Edit customer" : "Add customer"} onClose={() => setModal(null)}>
          <form onSubmit={save} className="form-grid">
            <label className="full">
              Customer name
              <input name="name" value={modal.form.name} onChange={setField} required />
            </label>
            <label>
              Phone
              <input name="phone" value={modal.form.phone} onChange={setField} />
            </label>
            <label>
              Email
              <input name="email" type="email" value={modal.form.email} onChange={setField} />
            </label>
            <label>
              GSTIN (optional)
              <input name="gstin" value={modal.form.gstin} onChange={setField} />
            </label>
            <label>
              State
              <select name="state" value={modal.form.state} onChange={setField} required>
                {STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="full">
              Address
              <input name="address" value={modal.form.address} onChange={setField} />
            </label>

            {error && <div className="form-error full">{error}</div>}

            <div className="modal-actions full">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary btn-reset" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}