import labels from "./ko-labels.json";

const dictionary: Readonly<Record<string, string>> = labels;

export function koLabel(value: string): string {
  return Object.hasOwn(dictionary, value) ? dictionary[value] : value;
}

// Only read-only metadata is localized. Keep keys, prompts, user fields and editable settings unchanged.
const pluginFields = [
  "name",
  "versions.*.meta.name",
  "versions.*.meta.description",
  "versions.*.meta.channelSettings.*.label",
  "versions.*.meta.channelSettings.*.description",
];
const fields: Readonly<Record<string, readonly string[]>> = {
  "/marketing/options": ["platforms.*.name", "platforms.*.style", "angles.*.name", "angles.*.desc"],
  "/admin/ai/plugins": pluginFields.map((path) => "list.*." + path),
  "/admin/ai/plugins/options": pluginFields.map((path) => "*." + path),
  "/admin/ai/models": ["list.*.plugin_name"],
  "/admin/steps": ["*.title"],
  "/admin/formatters": ["*.name", "*.description"],
  "/admin/payment/channels": ["*.name", "*.fields.*.label", "*.fields.*.placeholder"],
  "/admin/storages/presets": ["*.name", "*.regions.*.name"],
  "/admin/image-processors/presets": ["*.name"],
  "/admin/system/upgrade": ["unavailable_reason"],
};

function translate(data: unknown, paths: string[], plugins: boolean): unknown {
  if (typeof data === "string") return paths.includes("") ? koLabel(data) : data;
  if (!data || typeof data !== "object") return data;
  if (plugins && "source" in data && data.source !== "builtin") return data;
  const visit = (key: string, value: unknown) => {
    const children: string[] = [];
    for (const path of paths) {
      const [field, ...rest] = path.split(".");
      if (field === key || field === "*") children.push(rest.join("."));
    }
    return children.length ? translate(value, children, plugins) : value;
  };
  if (Array.isArray(data)) return data.map((value, i) => visit(String(i), value));
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, visit(key, value)]));
}

export function koreanMetadata<T>(url: string | undefined, data: T): T {
  const path = url?.split("?")[0] ?? "";
  if (!Object.hasOwn(fields, path)) return data;
  return translate(data, [...fields[path]], path.startsWith("/admin/ai/plugins")) as T;
}

export function storageLabel(storage: { builtin: boolean; name: string }): string {
  return storage.builtin && storage.name === "本地磁盘" ? koLabel(storage.name) : storage.name;
}

/** Match the locale selected by the Vite transform without changing stored option values. */
export function displayLabel(value: string, locale = "zh-CN"): string {
  return locale === "ko-KR" ? koLabel(value) : value;
}
