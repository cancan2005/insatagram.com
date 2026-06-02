import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { fmtErr } from "@/lib/api";

const AdminLogin = () => {
  const { t, user, login } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/admin/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(fmtErr(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-login-page" className="pt-32 min-h-screen flex items-start justify-center">
      <div className="w-full max-w-md surface p-8 md:p-10 mx-6">
        <h1 className="font-display text-3xl mb-2" style={{ color: "var(--rb-cream)" }}>{t("admin.login")}</h1>
        <p className="text-sm text-[var(--rb-muted)] mb-8">Riva Bulvar Aspava</p>
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{t("admin.email")}</label>
            <input
              data-testid="admin-email"
              type="email"
              required
              className="rb-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest mb-2 text-[var(--rb-gold)]">{t("admin.password")}</label>
            <input
              data-testid="admin-password"
              type="password"
              required
              className="rb-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p data-testid="admin-error" className="text-sm" style={{ color: "#e87b7b" }}>{error}</p>}
          <button
            data-testid="admin-submit"
            type="submit"
            disabled={busy}
            className="btn-gold w-full py-3.5 text-xs uppercase tracking-[0.25em] inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <LogIn size={14} /> {busy ? t("common.loading") : t("admin.signIn")}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
