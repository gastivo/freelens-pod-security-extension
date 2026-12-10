import { runInAction } from "mobx";
import { describe, expect, it } from "vitest";
import { DEFAULT_HIDDEN_NAMESPACES, PreferencesStore } from "./preferences-store";

describe("PreferencesStore", () => {
  it("hides the managed namespaces by default", () => {
    expect(new PreferencesStore().toJSON()).toEqual({
      hiddenNamespaces: DEFAULT_HIDDEN_NAMESPACES,
      respectRadarAnnotations: true,
    });
  });

  it("returns plain data that IPC can send, not a MobX proxy", () => {
    const store = new PreferencesStore();

    runInAction(() => {
      store.hiddenNamespaces = ["a", "b"];
    });

    expect(structuredClone(store.toJSON())).toEqual({
      hiddenNamespaces: ["a", "b"],
      respectRadarAnnotations: true,
    });
  });

  it("loads the saved list", () => {
    const store = new PreferencesStore();

    store.fromStore({ hiddenNamespaces: ["x"], respectRadarAnnotations: false });

    expect(store.hiddenNamespaces).toEqual(["x"]);
    expect(store.respectRadarAnnotations).toBe(false);
  });

  it("keeps the default for a store saved without the setting", () => {
    const store = new PreferencesStore();

    store.fromStore({ hiddenNamespaces: [] } as never);

    expect(store.respectRadarAnnotations).toBe(true);
  });
});
