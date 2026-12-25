import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha"; // <-- Pudhusa add pannathu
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
  const [captchaOk, setCaptchaOk] = useState(false); // <-- Robot verification state
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const switchTo = (m) => {
    setMode(m);
    setMsg(null);
    setShowPassword(false);
    setCaptchaOk(false); // <-- Mode maarum pothu reset aagum
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;

    // Robot verification check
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
    <div className="grid min-h-screen lg:grid-cols-2">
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

      <div className="flex items-center justify-center p-6">
        <div className="animate-fade-up w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-mocha font-black text-white">
              M
            </div>
            <span className="text-xl font-bold">MMC</span>
          </div>
          <h2 className="text-3xl font-bold">{title}</h2>
          <p className="mb-6 mt-1 text-sm text-mocha">
            {mode === "register"
              ? "An administrator must approve your account before you can sign in."
              : mode === "forgot"
                ? "Enter your email to get a reset link."
                : mode === "reset"
                  ? "Use a strong password."
                  : "Sign in to continue."}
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
                {/* Show / Hide password section */}
                <div className="relative flex items-center">
                  <input
                    className="input pr-16"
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
                    className="absolute right-3 text-xs font-semibold text-mocha hover:text-espresso"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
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

            {/* Google reCAPTCHA Checkbox */}
            <div className="flex justify-center pt-1">
              <ReCAPTCHA
                sitekey="UNGA_GOOGLE_SITE_KEY_INGA_PODUNGA"
                onChange={(val) => setCaptchaOk(!!val)}
              />
            </div>

            {msg && (
              <p
                role="alert"
                className={`rounded-xl p-3 text-sm ${
                  msg.ok
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-red-50 text-red-800"
                }`}
              >
                {msg.text}
              </p>
            )}
            <button className="btn btn-primary w-full py-2.5" disabled={busy}>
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

          <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm text-mocha">
            {mode === "login" ? (
              <>
                <button
                  className="underline"
                  onClick={() => switchTo("register")}
                >
                  Request access
                </button>
                <button
                  className="underline"
                  onClick={() => switchTo("forgot")}
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button className="underline" onClick={() => switchTo("login")}>
                ← Back to sign in
              </button>
            )}
          </div>

          {/* Direct Email & WhatsApp Contact */}
          <div className="mt-6 border-t border-sand pt-4 text-center text-xs text-mocha">
            <p className="mb-2 font-medium">Need help? Contact us:</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <a
                href="mailto:yourmail@gmail.com?subject=Help%20Needed%20-%20MMC"
                className="font-semibold underline hover:text-espresso"
              >
                📧 mmc.nutrifoods@gmail.com
              </a>
              <a
                href="https://wa.me/919876543210?text=Hi%2C%20I%20need%20help%20with%20MMC%20login"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-emerald-700 underline hover:text-emerald-900"
              >
                💬 WhatsApp: +91 7871704199
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
