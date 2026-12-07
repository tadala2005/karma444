"use client";
import { Turnstile } from "./turnstile";


import {
  useState
} from "react";

import Link from "next/link";
import { safeNext } from "@/lib/safe-next";

import {
  useSearchParams
} from "next/navigation";

import {
  ArrowRight,
  Eye,
  EyeOff
} from "lucide-react";

type Props = {
  mode: "login" | "register";
  cover: string;
};

export function AuthForm({
  mode,
  cover
}: Props) {
  const params = useSearchParams();

  const googleError=params.get("google");
  const googleLink="/api/auth/google?next="+encodeURIComponent(params.get("next")||"/account");
  const [turnstileToken,setTurnstileToken]=useState("");
  const [challengeReset,setChallengeReset]=useState(0);
  const [totp,setTotp]=useState("");
  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [visible, setVisible] =
    useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  async function submit(
    event: React.FormEvent
  ) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      const response = await fetch(
        `/api/auth/${mode}`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({...form,turnstileToken,totp})
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
          "Authentication failed."
        );
      }

      window.location.assign(safeNext(params.get("next")));

    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Authentication failed."
      );

      setBusy(false);setTurnstileToken("");setChallengeReset(x=>x+1);
    }
  }

  return (
    <main className="auth-shell">
      <div
        className="auth-art"
        style={{
          backgroundImage:
            `linear-gradient(150deg, #121212db, #111111a0), url("${cover}")`
        }}
      >
        <div>
          <p className="eyebrow light">
            ACCESS THE CULTURE
          </p>

          <h2>
            YOU GET
            <br />
            WHAT YOU
            <br />
            <i>DESERVE.</i>
          </h2>

          <p>
            THIS IS KARMA CURATED.
          </p>
        </div>
      </div>

      <div className="auth-form-wrap">
        <Link
          className="eyebrow"
          href="/"
        >
          ← BACK TO KARMA CURATED
        </Link>

        <h1>
          {mode === "login"
            ? "WELCOME BACK."
            : "JOIN THE MOVEMENT."}
        </h1>

        <p className="auth-sub">
          {mode === "login"
            ? "Pick up where you left off."
            : "Create an account with Google to track orders and event registrations. Shopping as a guest does not require an account."}
        </p>

        {googleError && <p className="error-msg" role="alert">Google sign-in could not be completed. Try again, or use your existing sign-in method.</p>}
        <a className="btn orange fill" href={googleLink} style={{width:"100%",justifyContent:"center",marginBottom:18}}>CONTINUE WITH GOOGLE <ArrowRight size={18}/></a>
        {mode === "login" && <>
        <p className="auth-sub">Existing password account? Sign in below.</p>
        <form
          onSubmit={submit}
          className="auth-fields"
        >


          <label>
            EMAIL ADDRESS

            <input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={event =>
                setForm(previous => ({
                  ...previous,
                  email: event.target.value
                }))
              }
            />
          </label>

          <label>
            PASSWORD

            <div
              style={{
                display: "flex",
                alignItems: "center",
                position: "relative"
              }}
            >
              <input
                type={
                  visible
                    ? "text"
                    : "password"
                }
                required
                minLength={1}
                maxLength={128}
                autoComplete="current-password"
                value={form.password}
                onChange={event =>
                  setForm(previous => ({
                    ...previous,
                    password:
                      event.target.value
                  }))
                }
                style={{
                  paddingRight: 58
                }}
              />

              <button
                type="button"
                aria-label={
                  visible
                    ? "Hide password"
                    : "Show password"
                }
                onClick={() =>
                  setVisible(!visible)
                }
                style={{
                  position: "absolute",
                  right: 10,
                  background: "transparent",
                  border: 0,
                  padding: 8,
                  cursor: "pointer"
                }}
              >
                {visible ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>


          </label>

          <label>ADMIN VERIFICATION CODE (ADMIN ONLY)<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={totp} onChange={e=>setTotp(e.target.value)}/></label>
          <Turnstile action="login" onToken={setTurnstileToken} reset={challengeReset}/>
          {error && (
            <p
              className="error-msg"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            className="btn orange fill"
            disabled={busy || Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken)}
          >
            {busy
              ? "PLEASE WAIT..."
              : "SIGN IN"}

            <ArrowRight size={18} />
          </button>
        </form>
        </>}

        {mode === "register" && (
          <Link
            href="/shop"
            className="plain-back"
          >
            CONTINUE SHOPPING AS A GUEST
            <ArrowRight size={16} />
          </Link>
        )}

        <p className="switch-auth">
          {mode === "login"
            ? "Don't have an account? "
            : "Already registered? "}

          <Link
            href={
              mode === "login"
                ? "/register"
                : "/login"
            }
          >
            {mode === "login"
              ? "JOIN KARMA CURATED"
              : "SIGN IN"}
          </Link>
        </p>
      </div>
    </main>
  );
}
