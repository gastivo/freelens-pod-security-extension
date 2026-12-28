# freelens-pod-security-extension

A [Freelens](https://freelens.app) extension that adds a **Security** section to the Pod details drawer. It shows at a glance whether a Pod follows common security best practices, and whether its namespace enforces Pod Security Admission (PSA).

All checks run in the UI against the Pod and Namespace objects Freelens already loaded. No extra API calls, no cluster-side components.

## Install

Requires Freelens >= 2.0.0. Open Freelens and go to Extensions (`ctrl`+`shift`+`E` or `cmd`+`shift`+`E`).

### From the marketplace

Freelens >= 2.2.0 has a Marketplace tab on the Extensions page. Search for **Pod Security** and press Install. Freelens checks the tarball against the checksum of the marketplace list, and marks the version as built from this repository.

### Manually

The field at the top of the Extensions page takes the URL of a tarball, or the path to a tarball or a directory.

### From a release tarball

Each [release](https://github.com/gastivo/freelens-pod-security-extension/releases) has the extension as `gastivo-freelens-pod-security-extension-<version>.tgz`, with its checksum in `gastivo-freelens-pod-security-extension-<version>.tgz.sha256`.

- Enter the URL of the `.tgz` asset and press Install. Freelens downloads the `.tgz.sha256` next to it and checks the tarball against it. For v0.3.0:

  ```text
  https://github.com/gastivo/freelens-pod-security-extension/releases/download/v0.3.0/gastivo-freelens-pod-security-extension-0.3.0.tgz
  ```

  Use the asset URL, not the URL of the repository or of the release page: Freelens expects a tarball and fails with `invalid extension bundle, package.json not found` on a web page.
- Or download both files into one directory and enter the path to the `.tgz`, or drop the `.tgz` on the Freelens window.

### From a directory

Build the extension (see below), then enter the path to your checkout, the directory with `package.json`, and press Install. Freelens runs the extension from `dist/` and lists it as unverified.

## Build from the source

Needs the Node.js version in `.nvmrc` and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm build
pnpm pack    # optional: creates the .tgz
```

## Views

- **Pod details drawer**: shield and score, every check with its result.
- **Namespace details drawer**: PSA label status.
- **Sidebar > Pod Security > Pods**: all Pods with shield, score and missing checks. Sortable and searchable.
- **Sidebar > Pod Security > Namespaces**: PSA `enforce`, `audit` and `warn` level (and pinned version) per namespace.

Shield colors in the Namespaces view and the Namespace drawer:

| Color  | Meaning                                                                                  |
| ------ | ---------------------------------------------------------------------------------------- |
| green  | `enforce` is `baseline` or `restricted`                                                  |
| orange | `enforce=privileged` (nothing restricted), or only `audit`/`warn` set (nothing enforced) |
| grey   | no Pod Security labels, or only `privileged` levels in `audit`/`warn`                    |

In the Pods view and the Pod drawer: green when every check passes, orange otherwise.

## Checks

Per Pod / namespace:

- Namespace has a `pod-security.kubernetes.io/enforce` label (`baseline` or `restricted`)
- No `hostNetwork`, `hostPID`, `hostIPC`
- No `hostPath` volumes
- `automountServiceAccountToken: false`

Per container (init containers included):

- Runs as non-root (`runAsNonRoot` or `runAsUser` > 0, Pod- or container-level)
- `allowPrivilegeEscalation: false`
- Not `privileged`
- `capabilities.drop` contains `ALL`
- `seccompProfile` is `RuntimeDefault` or `Localhost`
- `readOnlyRootFilesystem: true`
- CPU request, memory request and memory limit are set
- Image is pinned (not `:latest`, not untagged)

The checks are a pragmatic baseline for most applications, not a full compliance scanner. Adjust them in [`src/renderer/security/checks.ts`](src/renderer/security/checks.ts).

## Settings

_Preferences > Pod Security: hidden namespaces_ lists namespaces to leave out of the Pods and Namespaces views, one per line. `*` matches any characters, e.g. `*-system`. Default: `kube-system`, `calico-system`, `tigera-operator`. The Pod and Namespace details drawers still work for hidden namespaces.

_Preferences > Pod Security: Radar annotations_ switches `radarhq.io/ignore-checks` (see below) on or off. Default: on.

## Ignoring checks

Same annotation as [Radar](https://github.com/skyhook-io/radar): `radarhq.io/ignore-checks` with comma-separated check IDs, on the Pod, its owners (ReplicaSet, Deployment, StatefulSet, DaemonSet, Job, CronJob) or the Namespace.

```sh
kubectl annotate namespace batch-jobs radarhq.io/ignore-checks=readOnlyRootFs,seccompProfile
```

Ignored checks show as `ignored` and count neither as failed nor in the score. IDs equal Radar's where Radar has the check: `hostNetwork`, `hostPID`, `hostIPC`, `sensitiveHostPath`, `automountServiceAccountToken`, `runAsRoot`, `privilegeEscalation`, `privileged`, `readOnlyRootFs`, `cpuRequestMissing`, `memoryRequestMissing`, `memoryLimitMissing`, `imageTagLatest`. Extension-only: `psaEnforce`, `dropAllCapabilities`, `seccompProfile`.

## Development

```sh
pnpm dev          # watch build
pnpm test         # unit tests
pnpm type:check
pnpm lint
```

Based on the [Freelens example extension](https://github.com/freelensapp/freelens-example-extension).

## License

[MIT](LICENSE)
