import { Renderer } from "@freelensapp/extensions";
import { useState } from "react";
import { parseHiddenNamespaces } from "../../common/hidden-namespaces";
import { PreferencesStore } from "../../common/store";

const {
  Component: { Input },
} = Renderer;

export const HiddenNamespacesInput = () => {
  const store = PreferencesStore.getInstance<PreferencesStore>();
  // The text is kept as typed: parsing drops blank lines, which would make a new line impossible to start.
  // The input must be controlled (a string `value`): on Enter an uncontrolled Freelens Input clears itself.
  const [text, setText] = useState(() => store.hiddenNamespaces.join("\n"));

  return (
    <Input
      multiLine
      maxRows={8}
      placeholder="kube-system"
      value={text}
      onChange={(value) => {
        setText(value);
        store.hiddenNamespaces = parseHiddenNamespaces(value);
      }}
    />
  );
};

export const HiddenNamespacesHint = () => (
  <span>
    Namespaces to leave out of the Pod Security lists (Pods, Namespaces), one per line. <code>*</code> matches any
    characters, e.g. <code>*-system</code>.
  </span>
);
