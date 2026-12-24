import { useEffect, useState } from "react";
import api from "../api";
import { STATES } from "../constants/states";

const empty = { name: "", gstin: "", address: "", state: "Haryana", phone: "", upiId: "" };

export default function Settings() {
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/business").then((res) => {
      if (res.data) setForm({ ...empty, ...res.data });
    });
  }, []);

  const setField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    setSaving(true);
    try {
      const { name, gstin, address, state, phone, upiId } = form;
      await api.put("/business", { name, gstin, address, state, phone, upiId });
      setMsg("Business profile saved");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Business settings</h1>
          <p className="d-muted">These details appear on your invoices</p>
        </div>
      </div>

      <div className="panel" style={{ maxWidth: 720 }}>
        <form onSubmit={save} className="form-grid">
          <label className="full">
            Business name
            <input name="name" value={form.name} onChange={setField} required />
          </label>
          <label>
            GSTIN
            <input name="gstin" value={form.gstin || ""} onChange={setField} />
          </label>
          <label>
            Phone
            <input name="phone" value={form.phone || ""} onChange={setField} />
          </label>
          <label>
            State
            <select name="state" value={form.state} onChange={setField} required>
              {STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            UPI ID (for QR on invoice)
            <input name="upiId" value={form.upiId || ""} onChange={setField} placeholder="name@bank" />
          </label>
          <label className="full">
            Address
            <input name="address" value={form.address || ""} onChange={setField} />
          </label>

          {error && <div className="form-error full">{error}</div>}
          {msg && <div className="form-ok full">{msg}</div>}

          <div className="modal-actions full">
            <button type="submit" className="btn-primary btn-reset" disabled={saving}>
              {saving ? "Saving..." : "Save settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}