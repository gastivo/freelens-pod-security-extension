import { runInAction } from "mobx";
import { describe, expect, it } from "vitest";
import { DEFAULT_HIDDEN_NAMESPACES, PreferencesStore } from "./preferences-store";

describe("PreferencesStore", () => {
  it("hides the managed namespaces by default", () => {
    expect(new PreferencesStore().toJSON()).toEqual({ hiddenNamespaces: DEFAULT_HIDDEN_NAMESPACES });
  });

  it("returns plain data that IPC can send, not a MobX proxy", () => {
    const store = new PreferencesStore();

    runInAction(() => {
      store.hiddenNamespaces = ["a", "b"];
    });

    expect(structuredClone(store.toJSON())).toEqual({ hiddenNamespaces: ["a", "b"] });
  });

  it("loads the saved list", () => {
    const store = new PreferencesStore();

    store.fromStore({ hiddenNamespaces: ["x"] });

    expect(store.hiddenNamespaces).toEqual(["x"]);
  });
});
