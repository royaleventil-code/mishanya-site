"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { orderCabinetPath, orderSessionPath, orderStaffPath } from "@/shared/ded-moroz";
import { OrderAdmin } from "./OrderAdmin";
import { apiIssue } from "./Photos";
import s from "./order-admin.module.css";

type Access = "access" | "signedIn" | "signedOut";

export function OrderCabinet() {
  const [access, setAccess] = useState<Access>();
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const restore = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    window.addEventListener("pageshow", restore);
    async function checkSession() {
      try {
        const res = await fetch(orderSessionPath, { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error(await apiIssue(res));
        const session = await res.json();
        if (controller.signal.aborted) return;
        if (session.method === "access") setAccess("access");
        else if (session.method === "password") setAccess(session.signedIn ? "signedIn" : "signedOut");
        else throw new Error("Не удалось проверить вход в кабинет.");
      } catch (error) {
        if (!controller.signal.aborted) setIssue(error instanceof Error ? error.message : "Кабинет временно недоступен.");
      }
    }
    void checkSession();
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  async function changeSession(method: "POST" | "DELETE", credentials?: FormData) {
    setBusy(true);
    setIssue("");
    try {
      const res = await fetch(orderSessionPath, {
        method,
        redirect: "error",
        ...(credentials && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ login: credentials.get("login"), password: credentials.get("password") }),
        }),
      });
      if (res.status !== 204) throw new Error(await apiIssue(res));
      setAccess(method === "POST" ? "signedIn" : "signedOut");
    } catch (error) {
      setIssue(error instanceof Error ? error.message : "Кабинет временно недоступен.");
    } finally { setBusy(false); }
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy) void changeSession("POST", new FormData(event.currentTarget));
  }

  if (access === "access") return <OrderAdmin endpoint={orderStaffPath} />;
  if (access === "signedIn") return <OrderAdmin endpoint={orderCabinetPath} sessionIssue={issue} headerAction={
    <button className={s.secondary + " " + s.signOut} type="button" disabled={busy} onClick={() => void changeSession("DELETE")}>
      <LogOut size={16} aria-hidden />{busy ? "Выходим…" : "Выйти"}
    </button>
  } />;

  return <main className={s.shell + " " + s.loginShell}>
    <section className={s.panel + " " + s.loginCard} aria-labelledby="cabinet-title">
      <Image src="/logo-ru.png" width={72} height={72} alt="Мишаня в Стране Чудес" loading="eager" />
      <h1 id="cabinet-title">Заказы видеопоздравлений</h1>
      {access === "signedOut" ? <form action={orderSessionPath} method="post" onSubmit={signIn}>
        <div className="dm-field">
          <label htmlFor="staff-login">Логин</label>
          <input id="staff-login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={128} required />
        </div>
        <div className="dm-field">
          <label htmlFor="staff-password">Пароль</label>
          <input id="staff-password" name="password" type="password" autoComplete="current-password" maxLength={128} required />
        </div>
        {issue && <p className={s.loginError} role="alert">{issue}</p>}
        <button className={s.primary} type="submit" disabled={busy}>{busy ? "Входим…" : "Войти"}</button>
      </form> : issue ? <>
        <p className={s.loginError} role="alert">{issue}</p>
        <button className={s.secondary} type="button" onClick={() => window.location.reload()}>Обновить страницу</button>
      </> : <p role="status">Открываем кабинет…</p>}
    </section>
  </main>;
}
