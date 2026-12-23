import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard")
      .then((res) => setStats(res.data))
      .catch((err) => {
        if (err.response?.status === 401) logout();
        else setError("Could not load dashboard");
      });
  }, []);

  return (
    <div className="container">
      <header className="topbar">
        <h2>Dashboard</h2>
        <div>
          <span className="muted">{user?.name} ({user?.role})</span>
          <button className="small" onClick={logout}>Logout</button>
        </div>
      </header>

      {error && <div className="error">{error}</div>}
      {!stats && !error && <p>Loading...</p>}

      {stats && (
        <>
          <div className="grid">
            <Stat label="Today's sales" value={money(stats.todaySales)} sub={`${stats.todayInvoices} invoices`} />
            <Stat label="This month" value={money(stats.monthSales)} sub={`${stats.monthInvoices} invoices`} />
            <Stat label="Pending payments" value={money(stats.pendingAmount)} sub={`${stats.pendingInvoices} invoices`} />
            <Stat label="Low stock items" value={stats.lowStockCount} sub={`of ${stats.totalProducts} products`} />
            <Stat label="Customers" value={stats.totalCustomers} />
          </div>

          <div className="card">
            <h3>Top products</h3>
            {stats.topProducts.length === 0 ? (
              <p className="muted">No sales yet</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Product</th><th>Qty sold</th><th>Revenue</th></tr>
                </thead>
                <tbody>
                  {stats.topProducts.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td>{p.qtySold}</td>
                      <td>{money(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="card stat">
      <div className="muted">{label}</div>
      <div className="value">{value}</div>
      {sub && <div className="muted">{sub}</div>}
    </div>
  );
}