import { useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import api from "../api";
import Modal from "../components/Modal";

const emptyForm = {
  name: "",
  hsnCode: "",
  unit: "pcs",
  price: "",
  gstRate: 18,
  stock: 0,
  lowStockLimit: 5,
};

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function Products() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { id, form }
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .get("/products", { params: { search } })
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
  const openEdit = (p) => {
    setError("");
    setModal({
      id: p._id,
      form: {
        name: p.name,
        hsnCode: p.hsnCode || "",
        unit: p.unit || "pcs",
        price: p.price,
        gstRate: p.gstRate,
        stock: p.stock,
        lowStockLimit: p.lowStockLimit,
      },
    });
  };

  const setField = (e) =>
    setModal({ ...modal, form: { ...modal.form, [e.target.name]: e.target.value } });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const f = modal.form;
    const body = {
      ...f,
      price: Number(f.price),
      gstRate: Number(f.gstRate),
      stock: Number(f.stock),
      lowStockLimit: Number(f.lowStockLimit),
    };
    try {
      if (modal.id) await api.put(`/products/${modal.id}`, body);
      else await api.post("/products", body);
      setModal(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save product");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Could not delete");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p className="d-muted">{items.length} items in your inventory</p>
        </div>
        <button className="btn-primary btn-reset" onClick={openAdd}>
          <Plus size={18} /> Add product
        </button>
      </div>

      <div className="panel">
        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="empty">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty">No products found. Add your first product.</div>
        ) : (
          <div className="table-wrap">
            <table className="d-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>HSN</th>
                  <th className="right">Price</th>
                  <th className="right">GST</th>
                  <th className="right">Stock</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p._id}>
                    <td className="strong">{p.name}</td>
                    <td>{p.hsnCode || "-"}</td>
                    <td className="right">{money(p.price)}</td>
                    <td className="right">{p.gstRate}%</td>
                    <td className="right">
                      <span className={`badge ${p.stock <= p.lowStockLimit ? "pending" : "paid"}`}>
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    <td className="right">
                      <button className="icon-btn dark" onClick={() => openEdit(p)} title="Edit">
                        <Pencil size={17} />
                      </button>
                      <button className="icon-btn dark danger" onClick={() => remove(p)} title="Delete">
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
        <Modal title={modal.id ? "Edit product" : "Add product"} onClose={() => setModal(null)}>
          <form onSubmit={save} className="form-grid">
            <label className="full">
              Product name
              <input name="name" value={modal.form.name} onChange={setField} required />
            </label>
            <label>
              HSN code
              <input name="hsnCode" value={modal.form.hsnCode} onChange={setField} />
            </label>
            <label>
              Unit
              <input name="unit" value={modal.form.unit} onChange={setField} placeholder="pcs, kg, bag" />
            </label>
            <label>
              Price (₹)
              <input name="price" type="number" min="0" step="0.01" value={modal.form.price} onChange={setField} required />
            </label>
            <label>
              GST rate
              <select name="gstRate" value={modal.form.gstRate} onChange={setField}>
                {[0, 5, 12, 18, 28].map((r) => (
                  <option key={r} value={r}>{r}%</option>
                ))}
              </select>
            </label>
            <label>
              Stock
              <input name="stock" type="number" min="0" value={modal.form.stock} onChange={setField} />
            </label>
            <label>
              Low stock alert at
              <input name="lowStockLimit" type="number" min="0" value={modal.form.lowStockLimit} onChange={setField} />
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