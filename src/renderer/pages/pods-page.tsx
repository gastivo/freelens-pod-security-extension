import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { isHidden } from "../../common/hidden-namespaces";
import { PreferencesStore } from "../../common/store";
import { Shield } from "../icons/shield";
import { checkPodInCluster, contextStores } from "../security/context";

const {
  Component: { KubeObjectListLayout, LinkToNamespace, WithTooltip },
  K8sApi: { podsStore },
} = Renderer;

type Pod = Renderer.K8sApi.Pod;

const result = checkPodInCluster;
const failed = (pod: Pod) => {
  const r = result(pod);
  return [...r.pod, ...r.containers.flatMap((c) => c.checks)].filter((c) => !c.ok);
};
const missing = (pod: Pod) =>
  failed(pod)
    .filter((c) => !c.ignored)
    .map((c) => c.name);
// Failed checks skipped via the Radar annotation; only non-empty while the preference is on.
const skipped = (pod: Pod) =>
  failed(pod)
    .filter((c) => c.ignored)
    .map((c) => `${c.name} (skipped)`);

export const PodsPage = MobxReact.observer(() => (
  <KubeObjectListLayout<Pod, Renderer.K8sApi.PodApi>
    tableId="podSecurityTable"
    className="PodSecurity"
    store={podsStore}
    getItems={() => {
      const { hiddenNamespaces } = PreferencesStore.getInstance<PreferencesStore>();
      return podsStore.items.filter((p) => !isHidden(p.getNs(), hiddenNamespaces));
    }}
    dependentStores={contextStores}
    renderHeaderTitle="Pod Security: Pods"
    sortingCallbacks={{
      name: (p: Pod) => p.getName(),
      namespace: (p: Pod) => p.getNs(),
      score: (p: Pod) => result(p).passed / result(p).total,
    }}
    searchFilters={[(p: Pod) => [p.getName(), ...missing(p), ...skipped(p)]]}
    renderTableHeader={[
      { title: "", className: "shield" },
      { title: "Name", sortBy: "name" },
      { title: "Namespace", sortBy: "namespace" },
      { title: "Score", sortBy: "score" },
      { title: "Missing" },
    ]}
    renderTableContents={(p: Pod) => {
      const r = result(p);
      return [
        <Shield
          key="s"
          tone={r.passed === r.total ? "ok" : "warning"}
          title={r.passed === r.total ? "All checks passed" : "Checks missing"}
        />,
        <WithTooltip key="n">{p.getName()}</WithTooltip>,
        <LinkToNamespace key="ns" namespace={p.getNs()} />,
        `${r.passed}/${r.total}`,
        <WithTooltip key="m">{[...missing(p), ...skipped(p)].join(", ")}</WithTooltip>,
      ];
    }}
  />
));
