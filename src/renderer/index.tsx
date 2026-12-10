/**
 * Copyright (c) Gastivo contributors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Renderer } from "@freelensapp/extensions";
import { PreferencesStore } from "../common/store";
import {
  withDetailsErrorBoundary,
  withPageErrorBoundary,
  withPreferenceErrorBoundary,
} from "./components/error-boundary";
import { ShieldMenuIcon } from "./icons/shield";
import { NamespacesPage } from "./pages/namespaces-page";
import { PodsPage } from "./pages/pods-page";
import { HiddenNamespacesHint, HiddenNamespacesInput } from "./preferences/hidden-namespaces-preference";
import { RadarAnnotationsHint, RadarAnnotationsSwitch } from "./preferences/radar-annotations-preference";
import { NamespaceSecurityDetails, SecurityDetails } from "./security/security-details";

export default class PodSecurityRenderer extends Renderer.LensExtension {
  async onActivate() {
    PreferencesStore.getInstanceOrCreate().loadExtension(this);
  }

  appPreferences: Renderer.LensExtension["appPreferences"] = [
    {
      title: "Pod Security: hidden namespaces",
      components: { Input: () => <HiddenNamespacesInput />, Hint: () => <HiddenNamespacesHint /> },
    },
    {
      title: "Pod Security: Radar annotations",
      components: { Input: () => <RadarAnnotationsSwitch />, Hint: () => <RadarAnnotationsHint /> },
    },
  ].map((registration) => withPreferenceErrorBoundary(this, registration));

  kubeObjectDetailItems: Renderer.LensExtension["kubeObjectDetailItems"] = [
    Renderer.K8sApi.detailsFor(Renderer.K8sApi.Pod, { priority: 100, Details: SecurityDetails }),
    Renderer.K8sApi.detailsFor(Renderer.K8sApi.Namespace, { priority: 100, Details: NamespaceSecurityDetails }),
  ].map((registration) => withDetailsErrorBoundary(this, registration));

  clusterPages: Renderer.LensExtension["clusterPages"] = [
    { id: "pod-security-pods", components: { Page: () => <PodsPage /> } },
    { id: "pod-security-namespaces", components: { Page: () => <NamespacesPage /> } },
  ].map((registration) => withPageErrorBoundary(this, registration));

  clusterPageMenus = [
    { id: "pod-security", title: "Pod Security", components: { Icon: ShieldMenuIcon } },
    {
      id: "pod-security-pods",
      parentId: "pod-security",
      title: "Pods",
      target: { pageId: "pod-security-pods" },
      components: {},
    },
    {
      id: "pod-security-namespaces",
      parentId: "pod-security",
      title: "Namespaces",
      target: { pageId: "pod-security-namespaces" },
      components: {},
    },
  ];
}
