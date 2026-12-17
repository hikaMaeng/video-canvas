import ko from "./asset-labels.ko.json";
import type { AssetType } from "./assets";

function lookup(table: Record<string, string>, key: string) {
  return Object.hasOwn(table, key) ? table[key] : key;
}

/** Read-only aliases for older breakdown results. Keep unknown names and the underlying graph intact. */
export function dramaLook(value: string, locale = "zh-CN") {
  return locale === "ko-KR" ? lookup(ko.appearances, value) : value;
}

const modifiers = Object.keys(ko.propModifiers).sort((a, b) => b.length - a.length);

/** Require a known object at the end. Never replace isolated colors or parts of unknown names. */
function propName(value: string): string {
  return value.replace(/\p{Script=Han}+(?:[ \t]+\p{Script=Han}+)*$/u, (run) => {
    let rest = run.replace(/[ \t]/g, "");
    const words: string[] = [];
    while (!Object.hasOwn(ko.props, rest)) {
      const term = modifiers.find((key) => rest.startsWith(key));
      if (!term) return run;
      words.push(lookup(ko.propModifiers, term));
      rest = rest.slice(term.length);
    }
    return [...words, lookup(ko.props, rest)].join(" ");
  });
}

/** Some canvas and mention chips carry only the combined name and look. */
function assetName(value: string, type: AssetType | null | undefined, combined: boolean) {
  if (type === "character" || (!type && combined)) {
    const alias = lookup(ko.characters, value);
    if (alias !== value) return alias;
  }
  if (type === "prop" || (!type && combined)) {
    const prop = propName(value);
    if (prop !== value || type === "prop") return prop;
  }
  return location(value, type);
}

const placeTerms = Object.keys(ko.places).sort((a, b) => b.length - a.length);

/** Translate only complete runs of known terms. A position word inside a name is not a match. */
function location(value: string, type?: AssetType | null) {
  if (type && type !== "scene") return value;
  return value.replace(/\p{Script=Han}+/gu, (run, offset: number) => {
    if (run.length === 1 && (!offset || !/\s/.test(value[offset - 1]))) return run;
    const words: string[] = [];
    for (let i = 0; i < run.length;) {
      const term = placeTerms.find((key) => run.startsWith(key, i));
      if (!term || (!i && term.length === 1 && run.length > 1 && offset === 0)) return run;
      words.push(lookup(ko.places, term));
      i += term.length;
    }
    /** Generic canvas labels lack a type. Leave standalone names alone. */
    if (!type && run === value && words.length === 1) return run;
    const left = /[가-힣a-z0-9]/i.test(value[offset - 1] ?? "") ? " " : "";
    const right = /[가-힣a-z0-9]/i.test(value[offset + run.length] ?? "") ? " " : "";
    return left + words.join(" ") + right;
  });
}

export function dramaLabel(value: string, locale = "zh-CN", type?: AssetType | null): string {
  if (locale !== "ko-KR" || !/\p{Script=Han}/u.test(value)) return value;
  const group = /^(.+)（(\d+)）$/.exec(value);
  if (group && Object.hasOwn(ko.groups, group[1]))
    return lookup(ko.groups, group[1]) + " (" + group[2] + ")";
  const media = /^(故事板|视频) · 第 (\d+) 集 · (\d+)$/.exec(value);
  if (media)
    return (
      (media[1] === "视频" ? "영상" : "스토리보드") + " · " + Number(media[2]) + "화 · " + media[3]
    );
  const episode = /^第 (\d+) 集 · (.+)$/.exec(value);
  if (episode) {
    const no = Number(episode[1]),
      title = episode[2];
    const duplicate = /^(片段制作)（(\d+)）$/.exec(title);
    if (duplicate)
      return no + "화 · " + lookup(ko.sections, duplicate[1]) + " (" + duplicate[2] + ")";
    const text =
      no === 1 && title === "序"
        ? "서막"
        : /^第 \d+ 段$/.test(title)
          ? title.slice(2, -2) + "단락"
          : lookup(ko.sections, title);
    return no + "화 · " + text;
  }
  const split = value.lastIndexOf(" · ");
  if (split >= 0)
    return (
      assetName(value.slice(0, split), type, true) +
      " · " +
      dramaLook(value.slice(split + 3), locale)
    );
  return assetName(lookup(ko.groups, value), type, false);
}
