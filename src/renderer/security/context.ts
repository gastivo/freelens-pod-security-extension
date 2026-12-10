import { Renderer } from "@freelensapp/extensions";
import { PreferencesStore } from "../../common/store";
import { checkPod, ignoredChecks } from "./checks";

const {
  K8sApi: {
    namespaceStore,
    serviceAccountsStore,
    replicaSetStore,
    deploymentStore,
    statefulSetStore,
    daemonSetStore,
    jobStore,
    cronJobStore,
  },
} = Renderer;

type Pod = Renderer.K8sApi.Pod;
type Annotated = Parameters<typeof ignoredChecks>[0][number];

/** Everything `checkPod` needs besides the Pod: stores that must be loaded for a result to be complete. */
export const contextStores = [
  namespaceStore,
  serviceAccountsStore,
  replicaSetStore,
  deploymentStore,
  statefulSetStore,
  daemonSetStore,
  jobStore,
  cronJobStore,
];

const ownerStores = {
  ReplicaSet: replicaSetStore,
  Deployment: deploymentStore,
  StatefulSet: statefulSetStore,
  DaemonSet: daemonSetStore,
  Job: jobStore,
  CronJob: cronJobStore,
} as const;

/** The Pod and its controller chain (Pod > ReplicaSet > Deployment, Pod > Job > CronJob). */
function ownerChain(pod: Pod): Annotated[] {
  const chain: Annotated[] = [pod];
  let current: { getOwnerRefs(): ReturnType<Pod["getOwnerRefs"]>; getNs(): string | undefined } = pod;
  for (let depth = 0; depth < 3; depth++) {
    const ref = current.getOwnerRefs().find((r) => r.controller) ?? current.getOwnerRefs()[0];
    const store = ref && ownerStores[ref.kind as keyof typeof ownerStores];
    const owner = store?.getByName(ref.name, pod.getNs());
    if (!owner) break;
    chain.push(owner);
    current = owner;
  }
  return chain;
}

export function checkPodInCluster(pod: Pod) {
  const namespace = pod.getNs() ?? "";
  const ns = namespaceStore.getByName(namespace);
  const sa = serviceAccountsStore.getByName(pod.getServiceAccountName() || "default", namespace);
  const ignored = PreferencesStore.getInstance<PreferencesStore>().respectRadarAnnotations
    ? ignoredChecks([...ownerChain(pod), ns])
    : undefined;
  return checkPod(pod, ns?.metadata.labels?.["pod-security.kubernetes.io/enforce"], sa, ignored);
}

/** Loads the stores of one namespace; a failed load leaves defaults, so the result can only be stricter. */
export const loadContext = (namespace: string) =>
  Promise.allSettled(contextStores.map((s) => s.loadAll({ namespaces: [namespace], merge: true })));
