import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Download, IndianRupee } from "lucide-react";
import api from "../api";
import Modal from "../components/Modal";

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [payFor, setPayFor] = useState(null);

  const load = () =>
    Promise.all([
      api.get("/invoices"),
      api.get("/customers"),
      api.get("/products"),
      api.get("/business"),
    ])
      .then(([i, c, p, b]) => {
        setInvoices(i.data);
        setCustomers(c.data);
        setProducts(p.data);
        setBusiness(b.data);
      })
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const downloadPdf = async (inv) => {
    try {
      const res = await api.get(`/invoices/${inv._id}/pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${inv.invoiceNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Could not download PDF. Is your business profile saved?");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Invoices</h1>
          <p className="d-muted">{invoices.length} invoices</p>
        </div>
        <button
          className="btn-primary btn-reset"
          onClick={() => {
            if (!business) return alert("Please save your business profile in Settings first.");
            setCreating(true);
          }}
        >
          <Plus size={18} /> New invoice
        </button>
      </div>

      <div className="panel">
        {loading ? (
          <div className="empty">Loading...</div>
        ) : invoices.length === 0 ? (
          <div className="empty">No invoices yet. Create your first invoice.</div>
        ) : (
          <div className="table-wrap">
            <table className="d-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th className="right">Total</th>
                  <th className="right">Balance</th>
                  <th>Status</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const balance = round2(inv.grandTotal - inv.paidAmount);
                  return (
                    <tr key={inv._id}>
                      <td className="strong">{inv.invoiceNumber}</td>
                      <td>{inv.customerName}</td>
                      <td>{new Date(inv.date).toLocaleDateString("en-IN")}</td>
                      <td className="right strong">{money(inv.grandTotal)}</td>
                      <td className="right">{money(balance)}</td>
                      <td>
                        <span className={`badge ${inv.paymentStatus}`}>{inv.paymentStatus}</span>
                      </td>
                      <td className="right">
                        {balance > 0 && (
                          <button className="icon-btn dark" title="Record payment" onClick={() => setPayFor(inv)}>
                            <IndianRupee size={17} />
                          </button>
                        )}
                        <button className="icon-btn dark" title="Download PDF" onClick={() => downloadPdf(inv)}>
                          <Download size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {creating && (
        <CreateInvoice
          customers={customers}
          products={products}
          business={business}
          onClose={() => setCreating(false)}
          onDone={() => {
            setCreating(false);
            load();
          }}
        />
      )}

      {payFor && (
        <PaymentModal
          invoice={payFor}
          onClose={() => setPayFor(null)}
          onDone={() => {
            setPayFor(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function CreateInvoice({ customers, products, business, onClose, onDone }) {
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ productId: "", qty: 1, discount: 0 }]);
  const [paidAmount, setPaidAmount] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const customer = customers.find((c) => c._id === customerId);
  const isInterState =
    customer && business
      ? customer.state.trim().toLowerCase() !== business.state.trim().toLowerCase()
      : false;

  const setLine = (i, key, value) =>
    setLines(lines.map((l, idx) => (idx === i ? { ...l, [key]: value } : l)));

  // Live calculation, same logic as the backend
  const calc = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    lines.forEach((l) => {
      const p = products.find((x) => x._id === l.productId);
      if (!p) return;
      const taxable = round2(Number(l.qty || 0) * p.price * (1 - Number(l.discount || 0) / 100));
      subtotal += taxable;
      tax += round2((taxable * p.gstRate) / 100);
    });
    subtotal = round2(subtotal);
    tax = round2(tax);
    return { subtotal, tax, total: round2(subtotal + tax) };
  }, [lines, products]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!customerId) return setError("Please select a customer");
    const items = lines
      .filter((l) => l.productId)
      .map((l) => ({
        productId: l.productId,
        qty: Number(l.qty),
        discount: Number(l.discount || 0),
      }));
    if (items.length === 0) return setError("Add at least one product");
    setSaving(true);
    try {
      await api.post("/invoices", { customerId, items, paidAmount: Number(paidAmount || 0) });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create invoice");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="New invoice" onClose={onClose}>
      <form onSubmit={submit}>
        <label className="field-label">
          Customer
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.state})
              </option>
            ))}
          </select>
        </label>

        {customer && (
          <p className="tax-note">
            {isInterState
              ? `Different state (${customer.state}): IGST will apply`
              : "Same state: CGST + SGST will apply"}
          </p>
        )}

        <div className="line-head">
          <span>Product</span>
          <span>Qty</span>
          <span>Disc %</span>
          <span />
        </div>
        {lines.map((l, i) => {
          const p = products.find((x) => x._id === l.productId);
          return (
            <div className="line-row" key={i}>
              <select value={l.productId} onChange={(e) => setLine(i, "productId", e.target.value)}>
                <option value="">Select product</option>
                {products.map((pr) => (
                  <option key={pr._id} value={pr._id}>
                    {pr.name} - {money(pr.price)} ({pr.stock} in stock)
                  </option>
                ))}
              </select>
              <input type="number" min="1" value={l.qty} onChange={(e) => setLine(i, "qty", e.target.value)} />
              <input type="number" min="0" max="100" value={l.discount} onChange={(e) => setLine(i, "discount", e.target.value)} />
              <button
                type="button"
                className="icon-btn dark danger"
                disabled={lines.length === 1}
                onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
              >
                <Trash2 size={17} />
              </button>
              {p && l.qty > p.stock && <div className="line-warn">Only {p.stock} in stock</div>}
            </div>
          );
        })}

        <button
          type="button"
          className="btn-ghost"
          onClick={() => setLines([...lines, { productId: "", qty: 1, discount: 0 }])}
        >
          + Add another product
        </button>

        <div className="totals-box">
          <div className="row"><span className="d-muted">Subtotal</span><span>{money(calc.subtotal)}</span></div>
          {isInterState ? (
            <div className="row"><span className="d-muted">IGST</span><span>{money(calc.tax)}</span></div>
          ) : (
            <>
              <div className="row"><span className="d-muted">CGST</span><span>{money(calc.tax / 2)}</span></div>
              <div className="row"><span className="d-muted">SGST</span><span>{money(calc.tax / 2)}</span></div>
            </>
          )}
          <div className="row total"><span>Grand total</span><span>{money(calc.total)}</span></div>
        </div>

        <label className="field-label">
          Amount paid now (₹)
          <input type="number" min="0" max={calc.total} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
        </label>

        {error && <div className="form-error">{error}</div>}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary btn-reset" disabled={saving}>
            {saving ? "Creating..." : "Create invoice"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PaymentModal({ invoice, onClose, onDone }) {
  const balance = round2(invoice.grandTotal - invoice.paidAmount);
  const [amount, setAmount] = useState(balance);
  const [method, setMethod] = useState("upi");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/payments", {
        invoiceId: invoice._id,
        amount: Number(amount),
        method,
      });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || "Could not record payment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Payment for ${invoice.invoiceNumber}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="d-muted">Balance due: <strong>{money(balance)}</strong></p>
        <label className="field-label">
          Amount (₹)
          <input type="number" min="1" max={balance} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <label className="field-label">
          Method
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="bank">Bank transfer</option>
          </select>
        </label>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary btn-reset" disabled={saving}>
            {saving ? "Saving..." : "Record payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}