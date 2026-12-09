import { Renderer } from "@freelensapp/extensions";
import * as MobxReact from "mobx-react";
import { parseHiddenNamespaces } from "../../common/hidden-namespaces";
import { PreferencesStore } from "../../common/store";

const {
  Component: { Input },
} = Renderer;

export const HiddenNamespacesInput = MobxReact.observer(() => {
  const store = PreferencesStore.getInstance<PreferencesStore>();

  return (
    <Input
      multiLine
      maxRows={8}
      placeholder="kube-system"
      // Uncontrolled: parsing drops blank lines, which would make a new line impossible to start.
      defaultValue={store.hiddenNamespaces.join("\n")}
      onChange={(value) => {
        store.hiddenNamespaces = parseHiddenNamespaces(value);
      }}
    />
  );
});

export const HiddenNamespacesHint = () => (
  <span>
    Namespaces to leave out of the Pod Security lists (Pods, Namespaces), one per line. <code>*</code> matches any
    characters, e.g. <code>*-system</code>.
  </span>
);
