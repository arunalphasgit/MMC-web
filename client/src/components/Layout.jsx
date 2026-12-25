import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  Coffee,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "../AuthContext.jsx";
import api, { errMsg } from "../api.js";
import { Badge, Field, Modal, useToast } from "./ui.jsx";

const BRAND = {
  mark: "M",
  title: "MMC NutriFoods",
  subtitle: "Accounts & Billing",
};

const NAV = [
  ["dashboard", "/", "Overview", LayoutDashboard],
  ["sales", "/sales", "Sales", ShoppingCart],
  ["payments", "/payments ", "Payments ", Wallet],
  ["expenses", "/expenses", "Expenses", Receipt],
  ["products", "/products", "Products & Stock", Package],
  ["products", "/breakfast", "Healthy Food", Coffee],
  ["reports", "/reports", "Reports", BarChart3],
  ["users", "/users", "Users", Users],
  ["audit", "/audit", "Activity Log", ShieldCheck],
  ["settings", "/settings", "Settings", Settings],
];

function ProfileModal({ open, onClose }) {
  const { user } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ current: "", password: "" });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api.post("/auth/change-password", f);
      toast("Password changed");
      setF({ current: "", password: "" });
      onClose();
    } catch (err) {
      toast(errMsg(err), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="My account">
      <p className="text-sm">
        <b>{user?.name}</b> · {user?.email} · <Badge>{user?.role}</Badge>
      </p>
      <form onSubmit={save} className="mt-4 space-y-3">
        <Field label="Current password">
          <input
            type="password"
            required
            className="input"
            autoComplete="current-password"
            value={f.current}
            onChange={(e) => setF({ ...f, current: e.target.value })}
          />
        </Field>
        <Field
          label="New password"
          hint="10+ characters with upper, lower, number and symbol"
        >
          <input
            type="password"
            required
            className="input"
            autoComplete="new-password"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
          />
        </Field>
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </button>
      </form>
    </Modal>
  );
}

export default function Layout() {
  const { user, logout, can, settings } = useAuth();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const loc = useLocation();
  const links = NAV.filter(([m]) => can(m, "read"));

  const sidebar = (
    <nav
      className="flex h-full flex-col bg-espresso text-cream"
      aria-label="Main navigation"
    >
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-latte font-black text-espresso">
          {BRAND.mark}
        </div>
        <div className="leading-tight">
          <p className="font-bold">{BRAND.title}</p>
          <p className="text-xs text-latte">{BRAND.subtitle}</p>
        </div>
      </div>
      <ul className="flex-1 space-y-1 overflow-y-auto px-3">
        {links.map(([m, to, label, Icon], i) => (
          <li
            key={to}
            className="animate-fade-up"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <NavLink
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${isActive ? "bg-latte text-espresso shadow" : "text-cream/80 hover:bg-white/10 hover:text-white"}`
              }
            >
              <Icon size={18} /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <button
        onClick={logout}
        className="m-3 flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-cream/80 transition hover:bg-white/10"
      >
        <LogOut size={18} /> Log out
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-espresso/50 animate-fade-in"
            onClick={() => setOpen(false)}
          />
          <aside className="animate-slide-in relative h-full w-64">
            <button
              className="absolute right-2 top-2 z-10 rounded-lg p-1 text-cream"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X />
            </button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sand bg-cream/90 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 hover:bg-sand lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>
            <p className="font-semibold">{settings.businessName}</p>
          </div>
          <button
            onClick={() => setProfile(true)}
            className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm hover:bg-sand"
            aria-label="My account"
          >
            <KeyRound size={16} className="text-mocha" />{" "}
            <span className="hidden sm:inline">{user.name}</span>{" "}
            <Badge>{user.role}</Badge>
          </button>
        </header>
        <main
          key={loc.pathname}
          className="animate-fade-up mx-auto max-w-7xl p-4 sm:p-6"
        >
          <Outlet />
        </main>
      </div>
      <ProfileModal open={profile} onClose={() => setProfile(false)} />
    </div>
  );
}
