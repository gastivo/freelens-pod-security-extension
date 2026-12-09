/**
 * Hidden namespaces are entered one per line or comma separated. An entry with `*` matches any
 * characters, so `*-system` hides every namespace that ends in `-system`.
 */
export const parseHiddenNamespaces = (text: string) =>
  text
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

const matches = (pattern: string, name: string) =>
  new RegExp(`^${pattern.split("*").map(escapeRegExp).join(".*")}$`).test(name);

const escapeRegExp = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

export const isHidden = (namespace: string | undefined, patterns: readonly string[]) =>
  !!namespace && patterns.some((p) => matches(p, namespace));
