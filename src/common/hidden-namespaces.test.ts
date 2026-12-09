import { describe, expect, it } from "vitest";
import { isHidden, parseHiddenNamespaces } from "./hidden-namespaces";

describe("hidden namespaces", () => {
  it("parses lines and commas, ignoring blanks", () => {
    expect(parseHiddenNamespaces("kube-system, calico-system\n\n  tigera-operator ,")).toEqual([
      "kube-system",
      "calico-system",
      "tigera-operator",
    ]);
  });

  it("matches exact names, and * as wildcard", () => {
    expect(isHidden("kube-system", ["kube-system"])).toBe(true);
    expect(isHidden("kube-system-2", ["kube-system"])).toBe(false);
    expect(isHidden("calico-system", ["*-system"])).toBe(true);
    expect(isHidden("system", ["*-system"])).toBe(false);
  });

  it("treats other regex characters literally", () => {
    expect(isHidden("a.b", ["a.b"])).toBe(true);
    expect(isHidden("axb", ["a.b"])).toBe(false);
  });

  it("never hides a missing namespace", () => {
    expect(isHidden(undefined, ["*"])).toBe(false);
  });
});
