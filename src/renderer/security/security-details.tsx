import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { useEffect } from "react";
import { PsaShield, Shield } from "../icons/shield";
import { type Check, PSA_LABEL, psaOf, psaState } from "./checks";
import { checkPodInCluster, loadContext } from "./context";

const {
  Component: { Badge, DrawerItem, DrawerTitle },
} = Renderer;

const Row = ({ check }: { check: Check }) => (
  <DrawerItem name={check.name}>
    <Badge
      flat
      label={check.ignored ? "ignored" : check.ok ? "✔ OK" : "✖ Missing"}
      className={check.ignored ? undefined : check.ok ? "success" : "error"}
    />
    {!check.ok && !check.ignored && check.detail ? ` ${check.detail}` : ""}
  </DrawerItem>
);

export const SecurityDetails = MobxReact.observer(
  ({ object }: Renderer.Component.KubeObjectDetailsProps<Renderer.K8sApi.Pod>) => {
    const namespace = object.getNs() ?? "";
    useEffect(() => {
      loadContext(namespace);
    }, [namespace]);
    const { pod, containers, passed, total } = checkPodInCluster(object);
    const failed = total - passed;

    return (
      <>
        <DrawerTitle>
          <Shield tone={failed === 0 ? "ok" : "warning"} size={22} /> {`Security (${passed}/${total})`}
        </DrawerTitle>
        {failed > 0 && <DrawerItem name="Missing">{failed} check(s)</DrawerItem>}
        {pod.map((c) => (
          <Row key={c.id} check={c} />
        ))}
        {containers.map((container) => (
          <div key={container.name}>
            <DrawerTitle size="sub-title">{container.name}</DrawerTitle>
            {container.checks.map((c) => (
              <Row key={c.id} check={c} />
            ))}
          </div>
        ))}
      </>
    );
  },
);

export const NamespaceSecurityDetails = ({
  object,
}: Renderer.Component.KubeObjectDetailsProps<Renderer.K8sApi.Namespace>) => {
  const level = psaOf(object);
  return (
    <>
      <DrawerTitle>
        <PsaShield state={psaState(object)} size={22} /> Pod Security Admission
      </DrawerTitle>
      <DrawerItem name={PSA_LABEL}>{level ?? "not set"}</DrawerItem>
    </>
  );
};
