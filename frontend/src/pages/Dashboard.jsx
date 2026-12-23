import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import {
  IndianRupee,
  TrendingUp,
  Clock,
  AlertTriangle,
  Plus,
  Users,
  Package,
} from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/dashboard"),
      api.get("/reports/sales"),
      api.get("/reports/gst"),
      api.get("/invoices"),
      api.get("/products?lowStock=true"),
    ])
      .then(([stats, sales, gst, invoices, lowStock]) =>
        setData({
          stats: stats.data,
          sales: sales.data,
          gst: gst.data,
          invoices: invoices.data.slice(0, 5),
          lowStock: lowStock.data.slice(0, 5),
        })
      )
      .catch((err) => {
        if (err.response?.status === 401) logout();
        else setError("Could not load dashboard. Is the backend running?");
      });
  }, []);

  if (error) return <div className="d-error">{error}</div>;
  if (!data) return <Skeleton />;

  const { stats, sales, gst, invoices, lowStock } = data;
  const dailyData = sales.daily.map((d) => ({
    day: d.date.slice(8) + "/" + d.date.slice(5, 7),
    sales: d.sales,
  }));

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>
            {greeting()}, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="d-muted">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <Link to="/invoices" className="btn-primary">
          <Plus size={18} /> New invoice
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard
          icon={IndianRupee}
          color="blue"
          label="Today's sales"
          value={money(stats.todaySales)}
          sub={`${stats.todayInvoices} invoices today`}
        />
        <StatCard
          icon={TrendingUp}
          color="green"
          label="This month"
          value={money(stats.monthSales)}
          sub={`${stats.monthInvoices} invoices`}
        />
        <StatCard
          icon={Clock}
          color="orange"
          label="Pending payments"
          value={money(stats.pendingAmount)}
          sub={`${stats.pendingInvoices} unpaid invoices`}
        />
        <StatCard
          icon={AlertTriangle}
          color="red"
          label="Low stock items"
          value={stats.lowStockCount}
          sub={`of ${stats.totalProducts} products`}
        />
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h3>Sales this month</h3>
            <span className="d-muted">{money(sales.totalSales)} total</span>
          </div>
          {dailyData.length === 0 ? (
            <Empty text="No sales this month yet" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f4" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} width={60} />
                <Tooltip
                  formatter={(v) => [money(v), "Sales"]}
                  cursor={{ fill: "#f3f4f6" }}
                />
                <Bar dataKey="sales" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Top products</h3>
            <span className="d-muted">by quantity</span>
          </div>
          {stats.topProducts.length === 0 ? (
            <Empty text="No sales yet" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={stats.topProducts} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef0f4" />
                <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  width={90}
                />
                <Tooltip formatter={(v) => [v, "Qty sold"]} cursor={{ fill: "#f3f4f6" }} />
                <Bar dataKey="qtySold" fill="#10b981" radius={[0, 6, 6, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="two-col wide-left">
        <div className="panel">
          <div className="panel-head">
            <h3>Recent invoices</h3>
            <Link to="/invoices" className="link">View all</Link>
          </div>
          {invoices.length === 0 ? (
            <Empty text="No invoices yet" />
          ) : (
            <div className="table-wrap">
              <table className="d-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th className="right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv._id}>
                      <td className="strong">{inv.invoiceNumber}</td>
                      <td>{inv.customerName}</td>
                      <td>{new Date(inv.date).toLocaleDateString("en-IN")}</td>
                      <td className="right strong">{money(inv.grandTotal)}</td>
                      <td>
                        <span className={`badge ${inv.paymentStatus}`}>{inv.paymentStatus}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="side-stack">
          <div className="panel">
            <div className="panel-head">
              <h3>GST summary</h3>
              <span className="d-muted">this month</span>
            </div>
            <Row label="Taxable value" value={money(gst.totals.taxableValue)} />
            <Row label="CGST" value={money(gst.totals.cgst)} />
            <Row label="SGST" value={money(gst.totals.sgst)} />
            <Row label="IGST" value={money(gst.totals.igst)} />
            <div className="row total">
              <span>Total GST</span>
              <span>{money(gst.totals.totalTax)}</span>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Low stock</h3>
              <span className="d-muted">{stats.lowStockCount} items</span>
            </div>
            {lowStock.length === 0 ? (
              <p className="d-muted ok-text">✔ All products are well stocked</p>
            ) : (
              lowStock.map((p) => (
                <div className="row" key={p._id}>
                  <span>{p.name}</span>
                  <span className="badge pending">{p.stock} left</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="quick-row">
        <Link to="/customers" className="quick">
          <Users size={18} /> {stats.totalCustomers} customers
        </Link>
        <Link to="/products" className="quick">
          <Package size={18} /> {stats.totalProducts} products
        </Link>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, color, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={22} />
      </div>
      <div>
        <div className="d-muted">{label}</div>
        <div className="stat-value">{value}</div>
        <div className="d-muted small">{sub}</div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="row">
      <span className="d-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Empty({ text }) {
  return <div className="empty">{text}</div>;
}

function Skeleton() {
  return (
    <div>
      <div className="sk sk-title" />
      <div className="stat-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="sk sk-card" />
        ))}
      </div>
      <div className="sk sk-big" />
    </div>
  );
}