import { describe, expect, it } from "vitest";

import bn from "@/locales/bn";
import en from "@/locales/en";

describe("landing locale dictionaries", () => {
  it("keeps English and Bengali keys in sync", () => {
    expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort());
  });

  it("has no empty translations", () => {
    for (const dictionary of [en, bn]) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(value.trim(), key).not.toBe("");
      }
    }
  });
});
