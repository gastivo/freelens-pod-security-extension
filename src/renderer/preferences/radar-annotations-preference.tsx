import { Renderer } from "@freelensapp/extensions";
import { observer } from "mobx-react";
import { PreferencesStore } from "../../common/store";

const {
  Component: { Switch },
} = Renderer;

export const RadarAnnotationsSwitch = observer(() => {
  const store = PreferencesStore.getInstance<PreferencesStore>();

  return (
    <Switch checked={store.respectRadarAnnotations} onChange={(checked) => (store.respectRadarAnnotations = checked)}>
      Respect Radar annotations
    </Switch>
  );
});

export const RadarAnnotationsHint = () => (
  <span>
    Treat checks listed in <code>radarhq.io/ignore-checks</code> as ignored. Turn off to always evaluate every check.
  </span>
);
