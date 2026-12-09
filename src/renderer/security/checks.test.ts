import { describe, expect, it } from "vitest";
import { checkPod, ignoredChecks, psaModes, psaState } from "./checks";

const hardened = {
  spec: {
    automountServiceAccountToken: false,
    securityContext: { runAsNonRoot: true, seccompProfile: { type: "RuntimeDefault" } },
    containers: [
      {
        name: "app",
        image: "nginx:1.27",
        securityContext: {
          allowPrivilegeEscalation: false,
          readOnlyRootFilesystem: true,
          capabilities: { drop: ["ALL"] },
        },
        resources: { requests: { cpu: "1m", memory: "1Mi" }, limits: { memory: "1Mi" } },
      },
    ],
  },
} as never;

describe("checkPod", () => {
  it("passes a hardened pod", () => {
    const r = checkPod(hardened, "restricted");
    expect(r.passed).toBe(r.total);
  });

  it("fails an empty pod", () => {
    const r = checkPod({ spec: { containers: [{ name: "a", image: "nginx" }] } } as never);
    expect(r.passed).toBe(5); // 3x host namespaces, hostPath, not privileged
    expect(r.pod.filter((c) => !c.ok).map((c) => c.name)).toContain("Namespace enforces Pod Security Admission");
  });
});

describe("service account token", () => {
  const token = (spec: object, sa?: { automountServiceAccountToken?: boolean }) =>
    checkPod({ spec: { containers: [], ...spec } } as never, undefined, sa).pod.find((c) =>
      c.name.startsWith("Service account"),
    )?.ok;

  it("follows pod, then service account, then default", () => {
    expect(token({})).toBe(false);
    expect(token({}, { automountServiceAccountToken: false })).toBe(true);
    expect(token({ automountServiceAccountToken: true }, { automountServiceAccountToken: false })).toBe(false);
    expect(token({ automountServiceAccountToken: false }, { automountServiceAccountToken: true })).toBe(true);
  });
});

describe("radarhq.io/ignore-checks", () => {
  const annotated = (value: string) => ({ metadata: { annotations: { "radarhq.io/ignore-checks": value } } });
  const bare = { spec: { containers: [{ name: "a", image: "nginx" }] } } as never;

  it("unions IDs of all objects, trimmed", () => {
    expect([...ignoredChecks([annotated("a, b"), undefined, annotated("b,c")])].sort()).toEqual(["a", "b", "c"]);
  });

  it("takes ignored checks out of failed count and score", () => {
    const plain = checkPod(bare);
    const r = checkPod(bare, undefined, undefined, new Set(["readOnlyRootFs", "hostPID", "unknownId"]));
    expect(r.total).toBe(plain.total - 2);
    expect(r.passed).toBe(plain.passed - 1); // hostPID passed, readOnlyRootFs failed
    expect(r.containers[0].checks.find((c) => c.id === "readOnlyRootFs")?.ignored).toBe(true);
  });
});

describe("psaModes", () => {
  it("reads level and version per mode", () => {
    const ns = {
      metadata: {
        labels: {
          "pod-security.kubernetes.io/enforce": "restricted",
          "pod-security.kubernetes.io/enforce-version": "v1.30",
        },
      },
    };
    expect(psaModes(ns)).toEqual({ enforce: "restricted (v1.30)", audit: undefined, warn: undefined });
  });
});

describe("psaState", () => {
  const ns = (labels: Record<string, string>) => ({
    metadata: {
      labels: Object.fromEntries(Object.entries(labels).map(([k, v]) => [`pod-security.kubernetes.io/${k}`, v])),
    },
  });

  it("enforced levels", () => {
    expect(psaState(ns({ enforce: "restricted" }))).toBe("restricted");
    expect(psaState(ns({ enforce: "baseline", "enforce-version": "v1.30" }))).toBe("baseline");
  });

  it("enforce=privileged is orange even if warn is strict", () => {
    expect(psaState(ns({ enforce: "privileged", warn: "restricted" }))).toBe("privileged");
  });

  it("audit or warn alone is observed, privileged there is nothing", () => {
    expect(psaState(ns({ warn: "restricted" }))).toBe("observed");
    expect(psaState(ns({ audit: "baseline" }))).toBe("observed");
    expect(psaState(ns({ warn: "privileged" }))).toBe("none");
  });

  it("no labels, or no namespace", () => {
    expect(psaState(ns({}))).toBe("none");
    expect(psaState(undefined)).toBe("none");
  });
});
