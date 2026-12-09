import type { Renderer } from "@freelensapp/extensions";

type Pod = Renderer.K8sApi.Pod;
type PodSpec = NonNullable<Pod["spec"]>;
type Container = NonNullable<PodSpec["containers"]>[number];

export interface Check {
  /** Radar check ID where Radar has one, so `radarhq.io/ignore-checks` works for both tools. */
  id: string;
  name: string;
  ignored?: boolean;
  ok: boolean;
  detail?: string;
}

export const PSA_PREFIX = "pod-security.kubernetes.io/";
export const PSA_LABEL = `${PSA_PREFIX}enforce`;

type Labelled = { metadata: { labels?: Partial<Record<string, string>> } };

/** Level per PSA mode, with the pinned version when set, e.g. "restricted (v1.30)". */
export const psaModes = (ns?: Labelled) =>
  Object.fromEntries(
    ["enforce", "audit", "warn"].map((mode) => {
      const level = ns?.metadata.labels?.[`${PSA_PREFIX}${mode}`];
      const version = ns?.metadata.labels?.[`${PSA_PREFIX}${mode}-version`];
      return [mode, level && (version ? `${level} (${version})` : level)];
    }),
  ) as Record<"enforce" | "audit" | "warn", string | undefined>;

export const psaOf = (ns?: Labelled) => ns?.metadata.labels?.[PSA_LABEL];

export type PsaState = "restricted" | "baseline" | "privileged" | "observed" | "none";

const level = (value?: string) => value?.match(/^[a-z]+/)?.[0];

/**
 * How well a namespace is protected by Pod Security Admission.
 * - restricted / baseline: that level is enforced (the stricter one if the label is unknown)
 * - privileged: enforce is explicitly set to the unrestricted level
 * - observed: not enforced, but warn or audit checks a level
 * - none: no PSA labels at all
 */
export function psaState(ns?: Labelled): PsaState {
  const { enforce, audit, warn } = Object.fromEntries(
    Object.entries(psaModes(ns)).map(([mode, value]) => [mode, level(value)]),
  );
  if (enforce === "restricted" || enforce === "baseline") return enforce;
  if (enforce === "privileged") return "privileged";
  return [audit, warn].some((l) => l === "restricted" || l === "baseline") ? "observed" : "none";
}

const isLatest = (image = "") => !image.includes("@") && (!/:[^/]+$/.test(image) || image.endsWith(":latest"));

type ServiceAccount = { automountServiceAccountToken?: boolean };

/** Pod field wins, then the ServiceAccount, else the token is mounted (same order as the kubelet). */
const tokenMounted = (spec: PodSpec, sa?: ServiceAccount) =>
  spec.automountServiceAccountToken ?? sa?.automountServiceAccountToken ?? true;

const podChecks = (spec: PodSpec, sa?: ServiceAccount): Check[] => [
  { id: "hostNetwork", name: "No host network", ok: !spec.hostNetwork },
  { id: "hostPID", name: "No host PID namespace", ok: !spec.hostPID },
  { id: "hostIPC", name: "No host IPC namespace", ok: !spec.hostIPC },
  { id: "sensitiveHostPath", name: "No hostPath volumes", ok: !spec.volumes?.some((v) => "hostPath" in v) },
  { id: "automountServiceAccountToken", name: "Service account token not mounted", ok: !tokenMounted(spec, sa) },
];

const containerChecks = (spec: PodSpec, c: Container): Check[] => {
  const sc = c.securityContext;
  const psc = spec.securityContext;
  const nonRoot = (sc?.runAsNonRoot ?? psc?.runAsNonRoot) === true || (sc?.runAsUser ?? psc?.runAsUser ?? 0) > 0;
  const seccomp = sc?.seccompProfile?.type ?? psc?.seccompProfile?.type;
  const res = c.resources;
  return [
    { id: "runAsRoot", name: "Runs as non-root", ok: nonRoot },
    { id: "privilegeEscalation", name: "No privilege escalation", ok: sc?.allowPrivilegeEscalation === false },
    { id: "privileged", name: "Not privileged", ok: !sc?.privileged },
    { id: "dropAllCapabilities", name: "Drops ALL capabilities", ok: !!sc?.capabilities?.drop?.includes("ALL") },
    { id: "seccompProfile", name: "Seccomp profile set", ok: seccomp === "RuntimeDefault" || seccomp === "Localhost" },
    { id: "readOnlyRootFs", name: "Read-only root filesystem", ok: sc?.readOnlyRootFilesystem === true },
    { id: "cpuRequestMissing", name: "CPU request set", ok: !!res?.requests?.cpu },
    { id: "memoryRequestMissing", name: "Memory request set", ok: !!res?.requests?.memory },
    { id: "memoryLimitMissing", name: "Memory limit set", ok: !!res?.limits?.memory },
    { id: "imageTagLatest", name: "Pinned image tag", ok: !isLatest(c.image), detail: c.image },
  ];
};

export const IGNORE_ANNOTATION = "radarhq.io/ignore-checks";

/** Union of the check IDs listed in the `radarhq.io/ignore-checks` annotation of every given object. */
export const ignoredChecks = (
  objects: ({ metadata: { annotations?: Partial<Record<string, string>> } } | undefined)[],
) =>
  new Set(
    objects
      .flatMap((o) => o?.metadata.annotations?.[IGNORE_ANNOTATION]?.split(",") ?? [])
      .map((id) => id.trim())
      .filter(Boolean),
  );

/** Ignored checks stay visible but count neither as failed nor in the score, as in Radar. */
export function checkPod(pod: Pod, psaEnforce?: string, sa?: ServiceAccount, ignored = new Set<string>()) {
  const spec = pod.spec ?? {};
  const mark = (checks: Check[]) => checks.map((c) => ({ ...c, ignored: ignored.has(c.id) }));
  const containers = [...(spec.initContainers ?? []), ...(spec.containers ?? [])].map((c) => ({
    name: c.name,
    checks: mark(containerChecks(spec, c)),
  }));
  const namespace: Check = {
    id: "psaEnforce",
    name: "Namespace enforces Pod Security Admission",
    ok: psaEnforce === "restricted" || psaEnforce === "baseline",
    detail: psaEnforce ? `enforce=${psaEnforce}` : "no enforce label",
  };
  const pod_ = mark([namespace, ...podChecks(spec, sa)]);
  const counted = [...pod_, ...containers.flatMap((c) => c.checks)].filter((c) => !c.ignored);
  return { pod: pod_, containers, passed: counted.filter((c) => c.ok).length, total: counted.length };
}
