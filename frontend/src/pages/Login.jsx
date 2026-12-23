import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isSignup) await signup(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Cannot reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsSignup(!isSignup);
    setError("");
  };

  return (
    <div className="login-wrap">
      <div className="login-brand">
        <div className="brand-logo">₹</div>
        <h1>GST Billing &amp; Inventory</h1>
        <p>Smart billing for Indian businesses. Simple, fast and GST compliant.</p>
        <ul>
          <li>✔ Auto CGST / SGST / IGST calculation</li>
          <li>✔ Professional invoice PDF with UPI QR</li>
          <li>✔ Real-time stock and low-stock alerts</li>
          <li>✔ Sales, GST and payment reports</li>
        </ul>
      </div>

      <div className="login-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>{isSignup ? "Create your account" : "Welcome back"}</h2>
          <p className="sub">
            {isSignup ? "Start billing in minutes" : "Login to manage your business"}
          </p>

          {isSignup && (
            <div className="field">
              <label>Full name</label>
              <input name="name" placeholder="Your name" value={form.name} onChange={handleChange} required />
            </div>
          )}

          <div className="field">
            <label>Email</label>
            <input name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
          </div>

          <div className="field">
            <label>Password</label>
            <div className="pw-box">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                minLength={6}
                required
              />
              <button type="button" className="pw-toggle" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? <span className="spinner" /> : isSignup ? "Create account" : "Login"}
          </button>

          <p className="switch-text">
            {isSignup ? "Already have an account?" : "New here?"}{" "}
            <span onClick={toggleMode}>{isSignup ? "Login" : "Create an account"}</span>
          </p>
        </form>
      </div>
    </div>
  );
}