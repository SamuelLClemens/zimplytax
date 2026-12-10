// A plain-words hint under a new passcode. It never blocks: the only rule that blocks is the
// minimum length in vault.js (owner decision E4, 2026-12-04). Pure: no DOM, storage or network.

import { t } from "./i18n.js";

const COMMON = ["password", "passcode", "12345678", "123456789", "1234567890", "qwertyui", "qwerty123", "iloveyou", "letmein1", "zimplytax", "11111111", "00000000", "abcdefgh", "abc12345"];

function easy(p) {
  const lower = p.toLowerCase();
  if (COMMON.some((c) => lower.includes(c))) return true;
  if (/^(.)\1+$/.test(p)) return true;
  if (/^\d+$/.test(p) && p.length < 16) return true;
  return false;
}

// Returns { level: "short" | "easy" | "ok" | "good", text }.
export function passcodeHint(pass) {
  const p = String(pass || "");
  if (p.length === 0) return { level: "short", text: "" };
  if (p.length < 12) return { level: "short", text: t("pass.short") };
  if (easy(p)) return { level: "easy", text: t("pass.easy") };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  if (p.length >= 16 || kinds >= 3) return { level: "good", text: t("pass.good") };
  return { level: "ok", text: t("pass.ok") };
}
