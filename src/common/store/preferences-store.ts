import { Common } from "@freelensapp/extensions";
import { observable } from "mobx";

/** Namespaces of managed components, which the extension hides by default. */
export const DEFAULT_HIDDEN_NAMESPACES = ["kube-system", "calico-system", "tigera-operator"];

export interface PreferencesModel {
  hiddenNamespaces: string[];
}

export class PreferencesStore extends Common.Store.ExtensionStore<PreferencesModel> {
  @observable accessor hiddenNamespaces: string[] = DEFAULT_HIDDEN_NAMESPACES;

  constructor() {
    super({
      configName: "pod-security-preferences-store",
      defaults: { hiddenNamespaces: DEFAULT_HIDDEN_NAMESPACES },
    });
  }

  fromStore({ hiddenNamespaces }: PreferencesModel): void {
    this.hiddenNamespaces = hiddenNamespaces;
  }

  // Plain data: the store is sent over IPC, which rejects a MobX proxy.
  toJSON(): PreferencesModel {
    return { hiddenNamespaces: [...this.hiddenNamespaces] };
  }
}
