import { Renderer } from "@freelensapp/extensions";
import svg from "./shield.svg?raw";

import type { PsaState } from "../security/checks";

const {
  Component: { Icon },
} = Renderer;

export const ShieldMenuIcon = (props: Renderer.Component.IconProps) => <Icon {...props} svg={svg} />;

export type ShieldTone = "ok" | "warning" | "off";

const colors: Record<ShieldTone, string> = {
  ok: "var(--colorSuccess)",
  warning: "var(--colorWarning)",
  off: "var(--colorVague)",
};

/** Green: all good. Orange: something to look at. Grey: nothing there to check. */
export const Shield = ({ tone, title, size = 18 }: { tone: ShieldTone; title?: string; size?: number }) => (
  <Icon svg={svg} size={size} tooltip={title} style={{ color: colors[tone] }} />
);

const psaShields: Record<PsaState, { tone: ShieldTone; title: string }> = {
  restricted: { tone: "ok", title: "restricted is enforced" },
  baseline: { tone: "ok", title: "baseline is enforced" },
  privileged: { tone: "warning", title: "enforce is privileged: nothing is restricted" },
  observed: { tone: "warning", title: "Only audit or warn is set, nothing is enforced" },
  none: { tone: "off", title: "No Pod Security labels" },
};

export const PsaShield = ({ state, size }: { state: PsaState; size?: number }) => (
  <Shield {...psaShields[state]} size={size} />
);
