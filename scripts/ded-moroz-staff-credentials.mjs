import { newStaffCredential } from "../shared/ded-moroz-staff.js";

const logins = process.argv.slice(2);
if (!logins.length) {
  console.error("Использование: node scripts/ded-moroz-staff-credentials.mjs <логин> [ещё логин]");
  process.exitCode = 1;
} else {
  const accounts = await Promise.all(logins.map(newStaffCredential));
  const verifiers = Object.fromEntries(accounts.map(({ login, verifier }) => [login, verifier]));
  if (Object.keys(verifiers).length !== accounts.length) throw new Error("Логины должны быть разными.");
  for (const { login, password } of accounts) console.log(`${login}  ${password}`);
  console.log("DM_STAFF_ACCOUNTS=" + JSON.stringify(verifiers));
}
