import { Renderer } from "@freelensapp/extensions";
import svg from "./shield.svg?raw";

const {
  Component: { Icon },
} = Renderer;

export const ShieldMenuIcon = (props: Renderer.Component.IconProps) => <Icon {...props} svg={svg} />;

/** Green shield with check when `ok`, orange otherwise. */
export const Shield = ({ ok, title, size = 18 }: { ok: boolean; title?: string; size?: number }) => (
  <Icon
    svg={svg}
    size={size}
    tooltip={title}
    style={{ color: ok ? "var(--colorSuccess, #4caf50)" : "var(--colorWarning, #ff9800)" }}
  />
);
