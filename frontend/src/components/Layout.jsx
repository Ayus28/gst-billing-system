import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Package,
  Users,
  BarChart3,
  LogOut,
  Menu,
  Settings as SettingsIcon,
  UserCog,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/app.css";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/invoices", label: "Invoices", icon: FileText },
  { to: "/products", label: "Products", icon: Package },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/staff", label: "Staff", icon: UserCog, adminOnly: true },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${open ? "open" : ""}`}>
        <div className="app-logo">
          <span className="logo-mark">₹</span>
          <span>GST Billing</span>
        </div>

        <nav className="app-nav">
          {links
            .filter((l) => !l.adminOnly || user?.role === "admin")
            .map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                onClick={() => setOpen(false)}
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">{user?.name?.[0]?.toUpperCase() || "U"}</div>
          <div className="user-info">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role}</div>
          </div>
          <button className="icon-btn" onClick={logout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {open && <div className="app-overlay" onClick={() => setOpen(false)} />}

      <div className="app-main">
        <header className="app-topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="topbar-title">GST Billing &amp; Inventory</div>
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}