import { orderError } from "./ded-moroz-cloud.js";
import { phoneHash } from "./gift-core.js";

const cookieName = "__Host-dm-staff";
const sessionSeconds = 30 * 24 * 60 * 60;
const loginWindow = 15 * 60 * 1000;
const loginPattern = /^[a-z0-9][a-z0-9@._-]{0,127}$/;
const passwordPattern = /^[A-Za-z0-9_-]{32}$/;
const hashPattern = /^[0-9a-f]{64}$/;
const verifierPattern = /^[0-9a-f]{32}:[0-9a-f]{64}$/;
const dummyVerifier = ["0".repeat(32), "0".repeat(64)];
const encoder = new TextEncoder();

const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
const unhex = value => Uint8Array.from(value.match(/../g), byte => Number.parseInt(byte, 16));
const randomHex = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const normalizeLogin = value => typeof value === "string" ? value.trim().toLowerCase() : "";
const challenge = (login, salt) => encoder.encode(`ded-moroz:staff:${login}:${salt}`);
const passwordKey = (password, usage) => crypto.subtle.importKey(
  "raw", encoder.encode(password), { name: "HMAC", hash: "SHA-256" }, false, [usage],
);

export async function newStaffCredential(loginValue) {
  const login = normalizeLogin(loginValue);
  if (!loginPattern.test(login)) throw new Error("Укажите логин латиницей, цифрами или рабочий email.");
  // Only generated 192-bit passwords are supported. They can be saved in the browser's password manager.
  const password = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))))
    .replaceAll("+", "-").replaceAll("/", "_");
  const salt = randomHex(16);
  const signature = await crypto.subtle.sign("HMAC", await passwordKey(password, "sign"), challenge(login, salt));
  return { login, password, verifier: salt + ":" + hex(new Uint8Array(signature)) };
}

export function staffAccounts(env) {
  if (!env.DM_STAFF_ACCOUNTS) return null;
  let config;
  try { config = JSON.parse(env.DM_STAFF_ACCOUNTS); } catch { /* Report invalid configuration below. */ }
  if (config && typeof config === "object" && !Array.isArray(config)) {
    const entries = Object.entries(config);
    if (entries.length && entries.every(([login, verifier]) => loginPattern.test(login) &&
        typeof verifier === "string" && verifierPattern.test(verifier))) {
      return new Map(entries.map(([login, verifier]) => [login, verifier.split(":")]));
    }
  }
  throw orderError("Вход в кабинет временно недоступен.", 503);
}

async function tokenHash(token) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(token))));
}

async function cookieHash(request) {
  const cookie = request.headers.get("Cookie")?.split(";")
    .map(part => part.trim()).find(part => part.startsWith(cookieName + "="));
  const token = cookie?.slice(cookieName.length + 1);
  return token && hashPattern.test(token) ? tokenHash(token) : null;
}

export function staffCookie(token = "") {
  const age = token ? sessionSeconds : 0;
  return `${cookieName}=${token}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
}

export async function hasStaffSession(env, accounts, request) {
  const hash = await cookieHash(request);
  if (!hash) return false;
  const session = await env.GIFT_DB.prepare(
    "SELECT login, credential_salt FROM dm_staff_sessions WHERE token_hash = ? AND expires_at > ?",
  ).bind(hash, Date.now()).first();
  return Boolean(session && accounts.get(session.login)?.[0] === session.credential_salt);
}

export async function revokeStaffSession(env, request) {
  const hash = await cookieHash(request);
  if (hash) await env.GIFT_DB.prepare("DELETE FROM dm_staff_sessions WHERE token_hash = ?").bind(hash).run();
}

export async function staffLogin(env, accounts, request, input) {
  const now = Date.now();
  const windowStart = Math.floor(now / loginWindow) * loginWindow;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await phoneHash("ded-moroz:staff-login:" + ip, env.GIFT_DATA_SECRET);
  const allowed = await env.GIFT_DB.prepare(
    "INSERT INTO dm_staff_login_limits (ip_hash, window_start, attempts) VALUES (?, ?, 1) " +
    "ON CONFLICT (ip_hash) DO UPDATE SET window_start = excluded.window_start, " +
    "attempts = CASE WHEN window_start < excluded.window_start THEN 1 ELSE attempts + 1 END " +
    "WHERE window_start < excluded.window_start OR attempts < 8 RETURNING attempts",
  ).bind(ipHash, windowStart).first();
  if (!allowed) throw orderError("Слишком много попыток входа. Попробуйте через 15 минут.", 429);

  const login = normalizeLogin(input?.login);
  const password = input?.password;
  const account = accounts.get(login);
  const [salt, verifier] = account ?? dummyVerifier;
  const valid = typeof password === "string" && passwordPattern.test(password) && await crypto.subtle.verify(
    "HMAC", await passwordKey(password, "verify"), unhex(verifier), challenge(login, salt),
  );
  if (!valid || !account) throw orderError("Неверный логин или пароль.", 401);

  const token = randomHex(32);
  const db = env.GIFT_DB;
  await db.batch([
    db.prepare("DELETE FROM dm_staff_sessions WHERE expires_at <= ? OR token_hash = ?")
      .bind(now, await cookieHash(request) ?? ""),
    db.prepare("DELETE FROM dm_staff_login_limits WHERE window_start < ?").bind(windowStart),
    db.prepare("INSERT INTO dm_staff_sessions (token_hash, login, credential_salt, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await tokenHash(token), login, salt, now + sessionSeconds * 1000),
  ]);
  return token;
}
