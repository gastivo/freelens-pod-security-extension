import { Main } from "@freelensapp/extensions";
import { PreferencesStore } from "../common/store";

export default class PodSecurityMain extends Main.LensExtension {
  async onActivate() {
    await PreferencesStore.getInstanceOrCreate().loadExtension(this);
  }
}
