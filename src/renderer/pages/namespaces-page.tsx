import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { isHidden } from "../../common/hidden-namespaces";
import { PreferencesStore } from "../../common/store";
import { Shield } from "../icons/shield";
import { psaModes } from "../security/checks";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, WithTooltip },
  K8sApi: { namespaceStore },
} = Renderer;

type Namespace = Renderer.K8sApi.Namespace;

const isEnforced = (ns: Namespace) => ["restricted", "baseline"].some((l) => psaModes(ns).enforce?.startsWith(l));

export const NamespacesPage = MobxReact.observer(() => (
  <KubeObjectListLayout<Namespace, Renderer.K8sApi.NamespaceApi>
    tableId="podSecurityNamespacesTable"
    className="PodSecurityNamespaces"
    store={namespaceStore}
    getItems={() => {
      const { hiddenNamespaces } = PreferencesStore.getInstance<PreferencesStore>();
      return namespaceStore.items.filter((ns) => !isHidden(ns.getName(), hiddenNamespaces));
    }}
    renderHeaderTitle="Pod Security: Namespaces"
    sortingCallbacks={{
      name: (ns: Namespace) => ns.getName(),
      enforce: (ns: Namespace) => psaModes(ns).enforce ?? "",
      audit: (ns: Namespace) => psaModes(ns).audit ?? "",
      warn: (ns: Namespace) => psaModes(ns).warn ?? "",
      age: (ns: Namespace) => ns.getCreationTimestamp(),
    }}
    searchFilters={[(ns: Namespace) => [ns.getName(), ...Object.values(psaModes(ns)).filter((v) => v !== undefined)]]}
    renderTableHeader={[
      { title: "", className: "shield" },
      { title: "Name", sortBy: "name" },
      { title: "Enforce", sortBy: "enforce" },
      { title: "Audit", sortBy: "audit" },
      { title: "Warn", sortBy: "warn" },
      { title: "Age", sortBy: "age" },
    ]}
    renderTableContents={(ns: Namespace) => {
      const m = psaModes(ns);
      return [
        <Shield key="s" ok={isEnforced(ns)} title={isEnforced(ns) ? "PSA enforced" : "PSA not enforced"} />,
        <WithTooltip key="n">{ns.getName()}</WithTooltip>,
        m.enforce ?? "-",
        m.audit ?? "-",
        m.warn ?? "-",
        <KubeObjectAge key="a" object={ns} />,
      ];
    }}
  />
));
