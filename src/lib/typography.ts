// Typography comes from Voltron UI, like Compass and Helm. Judgement keeps the
// 16px base the other apps use, and the font size and line height saved by
// older builds ("judgement-display") are carried over once.
import { applyTypography, type TypographyOptions } from "@jordanpapaleo/voltron-ui";

export const OLD_DISPLAY_KEY = "judgement-display";

export const TYPOGRAPHY_DEFAULTS: TypographyOptions["defaults"] = {
  font: "system",
  fontSize: 16,
  lineHeight: 1.6,
};

/** The font size (px) and line height older builds saved, if any. */
export function migrateDisplay() {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_DISPLAY_KEY) ?? "null");
    if (!old || typeof old !== "object") return null;
    const out: { fontSize?: number; lineHeight?: number } = {};
    if (typeof old.fontSize === "number") out.fontSize = old.fontSize;
    if (typeof old.lineHeight === "number") out.lineHeight = old.lineHeight;
    return out;
  } catch {
    return null;
  }
}

/** Call at boot, before the first render. */
export function applyJudgementTypography() {
  return applyTypography({ defaults: TYPOGRAPHY_DEFAULTS, migrateFrom: migrateDisplay });
}
