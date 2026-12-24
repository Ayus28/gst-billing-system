import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import api from "../api";

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const currentMonth = () => new Date().toISOString().slice(0, 7);

export default function Reports() {
  const [month, setMonth] = useState(currentMonth());
  const [sales, setSales] = useState(null);
  const [gst, setGst] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    Promise.all([
      api.get("/reports/sales", { params: { month } }),
      api.get("/reports/gst", { params: { month } }),
    ])
      .then(([s, g]) => {
        setSales(s.data);
        setGst(g.data);
      })
      .catch(() => setError("Could not load reports"));
  }, [month]);

  const exportExcel = async () => {
    try {
      const res = await api.get("/reports/export", {
        params: { month },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sales-report-${month}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Could not export report");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="d-muted">Monthly sales and GST summary</p>
        </div>
        <div className="head-actions">
          <input
            type="month"
            className="month-input"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <button className="btn-primary btn-reset" onClick={exportExcel}>
            <Download size={18} /> Export Excel
          </button>
        </div>
      </div>

      {error && <div className="d-error">{error}</div>}
      {!sales && !error && <div className="empty">Loading...</div>}

      {sales && gst && (
        <>
          <div className="stat-grid">
            <div className="stat-card"><div><div className="d-muted">Invoices</div><div className="stat-value">{sales.totalInvoices}</div></div></div>
            <div className="stat-card"><div><div className="d-muted">Total sales</div><div className="stat-value">{money(sales.totalSales)}</div></div></div>
            <div className="stat-card"><div><div className="d-muted">Collected</div><div className="stat-value">{money(sales.totalPaid)}</div></div></div>
            <div className="stat-card"><div><div className="d-muted">Pending</div><div className="stat-value">{money(sales.totalPending)}</div></div></div>
          </div>

          <div className="two-col">
            <div className="panel">
              <div className="panel-head"><h3>Daily sales</h3></div>
              {sales.daily.length === 0 ? (
                <div className="empty">No sales in this month</div>
              ) : (
                <table className="d-table">
                  <thead>
                    <tr><th>Date</th><th className="right">Invoices</th><th className="right">Sales</th></tr>
                  </thead>
                  <tbody>
                    {sales.daily.map((d) => (
                      <tr key={d.date}>
                        <td>{new Date(d.date).toLocaleDateString("en-IN")}</td>
                        <td className="right">{d.invoices}</td>
                        <td className="right strong">{money(d.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="panel">
              <div className="panel-head"><h3>GST summary</h3></div>
              {gst.rows.length === 0 ? (
                <div className="empty">No GST data</div>
              ) : (
                <table className="d-table">
                  <thead>
                    <tr>
                      <th>Rate</th>
                      <th className="right">Taxable</th>
                      <th className="right">CGST</th>
                      <th className="right">SGST</th>
                      <th className="right">IGST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gst.rows.map((r) => (
                      <tr key={r.gstRate}>
                        <td>{r.gstRate}%</td>
                        <td className="right">{money(r.taxableValue)}</td>
                        <td className="right">{money(r.cgst)}</td>
                        <td className="right">{money(r.sgst)}</td>
                        <td className="right">{money(r.igst)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="strong">Total</td>
                      <td className="right strong">{money(gst.totals.taxableValue)}</td>
                      <td className="right strong">{money(gst.totals.cgst)}</td>
                      <td className="right strong">{money(gst.totals.sgst)}</td>
                      <td className="right strong">{money(gst.totals.igst)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}