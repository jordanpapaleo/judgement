import { TYPOGRAPHY_KEY } from "@jordanpapaleo/voltron-ui";
import { beforeEach, expect, it } from "vitest";
import { applyJudgementTypography } from "./typography";

const root = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  root.removeAttribute("data-vt-typography");
  root.style.removeProperty("--vt-font-size");
  root.style.removeProperty("--vt-line-height");
});

it("boots with the shared 16px default", () => {
  expect(applyJudgementTypography().fontSize).toBe(16);
  expect(root.hasAttribute("data-vt-typography")).toBe(true);
  expect(root.style.getPropertyValue("--vt-font-size")).toBe("16px");
});

it("carries the old saved font size and line height over once", () => {
  localStorage.setItem("judgement-display", JSON.stringify({ fontSize: 18, lineHeight: 1.9 }));
  const values = applyJudgementTypography();
  expect(values).toMatchObject({ fontSize: 18, lineHeight: 1.9 });
  expect(root.style.getPropertyValue("--vt-font-size")).toBe("18px");
  expect(JSON.parse(localStorage.getItem(TYPOGRAPHY_KEY) ?? "{}")).toEqual({
    fontSize: 18,
    lineHeight: 1.9,
  });
  // The old key changing later is ignored: migration already ran.
  localStorage.setItem("judgement-display", JSON.stringify({ fontSize: 13 }));
  expect(applyJudgementTypography().fontSize).toBe(18);
});

it("ignores a corrupt old value", () => {
  localStorage.setItem("judgement-display", "{nope");
  expect(applyJudgementTypography().fontSize).toBe(16);
});
