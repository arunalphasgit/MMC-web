import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import api, { errMsg } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import { Field } from "../components/ui.jsx";
import heroBg from "../assets/hero-bg.png";

const strength = (p) =>
  [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length +
  (p.length >= 8 ? 1 : 0);

export default function Auth() {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const token = params.get("token");
  const [mode, setMode] = useState(token ? "reset" : "login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [captchaOk, setCaptchaOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const switchTo = (m) => {
    setMode(m);
    setMsg(null);
    setShowPassword(false);
    setCaptchaOk(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;

    if (!captchaOk) {
      setMsg({ ok: false, text: "Please verify that you are not a robot." });
      return;
    }

    setBusy(true);
    setMsg(null);
    try {
      if (mode === "login") await login(f.email, f.password);
      else if (mode === "register") {
        const { data } = await api.post("/auth/register", f);
        setMsg({ ok: true, text: data.message });
        setF({ name: "", email: "", password: "" });
      } else if (mode === "forgot") {
        const { data } = await api.post("/auth/forgot-password", {
          email: f.email,
        });
        setMsg({ ok: true, text: data.message });
      } else {
        const { data } = await api.post("/auth/reset-password", {
          token,
          password: f.password,
        });
        setMsg({ ok: true, text: data.message });
        setMode("login");
        window.history.replaceState({}, "", "/login");
      }
    } catch (err) {
      setMsg({ ok: false, text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const title = {
    login: "Welcome back",
    register: "Create your account",
    forgot: "Reset password",
    reset: "Choose a new password",
  }[mode];
  const s = strength(f.password);

  return (
    <div className="grid min-h-screen bg-[#fdf8f2] lg:grid-cols-2">
      <style>{`
        @keyframes mmcRiseUp {
          0% {
            opacity: 0;
            transform: translateY(34px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .mmc-rise-up {
          animation: mmcRiseUp 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .mmc-rise-delay {
          animation: mmcRiseUp 0.95s cubic-bezier(0.22, 1, 0.36, 1) 0.14s both;
        }
      `}</style>

      {/* Left Brand Panel */}
      <div
        className="relative hidden overflow-hidden bg-espresso p-12 text-cream lg:flex lg:flex-col lg:justify-between"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(45, 16, 0, 0.32) 0%, rgba(35, 12, 0, 0.18) 45%, rgba(28, 9, 0, 0.62) 100%), url(${heroBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="mmc-rise-up relative flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-latte text-xl font-black text-espresso shadow-lg">
            M
          </div>
          <span className="text-2xl font-extrabold tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
            MMC
          </span>
        </div>

        <div className="mmc-rise-delay relative max-w-md">
          <h1 className="text-4xl font-black leading-tight tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] sm:text-5xl">
            Healthy Choices, Happier Lives.
          </h1>
          <p className="mt-3 text-sm font-semibold text-cream drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
            Nourishing mornings, mindful habits, and effortless tracking — all
            in one place.
          </p>
        </div>

        <p className="mmc-rise-delay relative text-xs font-medium text-cream/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
          © {new Date().getFullYear()} MMC – Made Magic Conscious
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex items-center justify-center p-5 sm:p-10">
        <div className="animate-fade-up w-full max-w-[420px] rounded-3xl border border-sand/60 bg-white/95 p-7 shadow-[0_20px_50px_rgba(92,50,24,0.08)] sm:p-9">
          {/* Logo Header */}
          <div className="mb-6 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-mocha text-base font-black text-white shadow-sm">
              M
            </div>
            <span className="text-lg font-extrabold tracking-tight text-espresso">
              MMC
            </span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-espresso sm:text-3xl">
            {title}
          </h2>
          <p className="mb-6 mt-1 text-sm text-mocha/80">
            {mode === "register"
              ? "An administrator must approve your account before you can sign in."
              : mode === "forgot"
                ? "Enter your email to get a reset link."
                : mode === "reset"
                  ? "Use a strong password."
                  : "Sign in to continue to your dashboard."}
          </p>

          <form onSubmit={submit} className="space-y-4" noValidate={false}>
            {mode === "register" && (
              <Field label="Full name">
                <input
                  className="input"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={f.name}
                  onChange={set("name")}
                />
              </Field>
            )}

            {mode !== "reset" && (
              <Field label="Email">
                <input
                  className="input"
                  type="email"
                  required
                  autoComplete="email"
                  value={f.email}
                  onChange={set("email")}
                />
              </Field>
            )}

            {mode !== "forgot" && (
              <Field
                label="Password"
                hint={
                  mode !== "login"
                    ? "8+ characters with upper, lower, number and symbol"
                    : undefined
                }
              >
                <div className="relative flex items-center">
                  <input
                    className="input pr-12"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={f.password}
                    onChange={set("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 rounded-md p-1 text-mocha/75 transition hover:bg-sand/40 hover:text-espresso"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                {mode !== "login" && (
                  <div className="mt-2 flex gap-1" aria-hidden>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          i <= s
                            ? s < 3
                              ? "bg-red-500"
                              : s < 5
                                ? "bg-amber-500"
                                : "bg-emerald-600"
                            : "bg-sand"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </Field>
            )}

            {/* Compact Scaled reCAPTCHA (Inline transform always works) */}
            <div
              className="flex items-center justify-center pt-1"
              style={{ height: "62px" }}
            >
              <div
                style={{
                  transform: "scale(0.76)",
                  transformOrigin: "center center",
                }}
              >
                <ReCAPTCHA
                  sitekey="6LeaTFEuAAAAAGH0vzlf6D2xiJ-3uWE1ww4U2Lra"
                  onChange={(val) => setCaptchaOk(!!val)}
                />
              </div>
            </div>

            {msg && (
              <p
                role="alert"
                className={`rounded-xl p-3 text-sm font-medium ${
                  msg.ok
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {msg.text}
              </p>
            )}

            <button
              className="btn btn-primary w-full py-2.5 text-sm font-semibold shadow-sm transition hover:shadow-md"
              disabled={busy}
            >
              {busy
                ? "Please wait…"
                : {
                    login: "Sign in",
                    register: "Request access",
                    forgot: "Send reset link",
                    reset: "Update password",
                  }[mode]}
            </button>
          </form>

          {/* Clean Secondary Links */}
          <div className="mt-5 flex items-center justify-between text-xs font-medium text-mocha">
            {mode === "login" ? (
              <>
                <button
                  type="button"
                  className="transition hover:text-espresso hover:underline"
                  onClick={() => switchTo("register")}
                >
                  Request access
                </button>
                <button
                  type="button"
                  className="transition hover:text-espresso hover:underline"
                  onClick={() => switchTo("forgot")}
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                className="transition hover:text-espresso hover:underline"
                onClick={() => switchTo("login")}
              >
                ← Back to sign in
              </button>
            )}
          </div>

          {/* Minimal Professional Contact Icons */}
          <div className="mt-6 border-t border-sand/70 pt-5">
            <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-wider text-mocha/55">
              Connect with us
            </p>
            <div className="flex items-center justify-center gap-3">
              <a
                href="mailto:mmc.nutrifoods@gmail.com?subject=Help%20Needed%20-%20MMC"
                title="Email Us"
                aria-label="Email Us"
                className="grid h-9 w-9 place-items-center rounded-full border border-sand bg-[#fdf8f2] text-mocha transition hover:-translate-y-0.5 hover:border-espresso/40 hover:bg-white hover:text-espresso hover:shadow-sm"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </a>

              <a
                href="https://wa.me/917871704199?text=Hi%2C%20I%20need%20help%20with%20MMC%20login"
                target="_blank"
                rel="noreferrer"
                title="Chat on WhatsApp"
                aria-label="Chat on WhatsApp"
                className="grid h-9 w-9 place-items-center rounded-full border border-sand bg-[#fdf8f2] text-emerald-600 transition hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-emerald-50 hover:shadow-sm"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.4 1.29-1.93 1.37-.49.07-1.11.1-1.79-.11-.41-.13-.94-.3-1.62-.59-2.85-1.23-4.71-4.1-4.85-4.29-.14-.19-1.16-1.54-1.16-2.94 0-1.4.73-2.09.99-2.37.26-.28.57-.35.76-.35.19 0 .38 0 .55.01.18.01.41-.07.64.49.24.57.81 1.97.88 2.11.07.14.12.31.02.5-.09.19-.14.31-.28.47-.14.17-.3.37-.43.5-.14.14-.29.29-.12.57.17.28.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.29 1.41.28.14.45.12.61-.07.17-.19.71-.83.9-1.11.19-.28.38-.24.64-.14.26.09 1.66.78 1.94.92.28.14.47.21.54.33.07.12.07.68-.17 1.36z" />
                </svg>
              </a>

              <a
                href="https://www.instagram.com/mmc.mornings?fqnt=MTJpbjdqb3FuZGl5ag=="
                target="_blank"
                rel="noreferrer"
                title="Follow us on Instagram"
                aria-label="Follow us on Instagram"
                className="grid h-9 w-9 place-items-center rounded-full border border-sand bg-[#fdf8f2] text-pink-600 transition hover:-translate-y-0.5 hover:border-pink-400/60 hover:bg-pink-50 hover:shadow-sm"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
