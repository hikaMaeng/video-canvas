import ko from "./asset-labels.ko.json";

function lookup(table: Record<string, string>, key: string) {
  return Object.hasOwn(table, key) ? table[key] : key;
}

/** Read-only aliases for older breakdown results. Keep unknown names and the underlying graph intact. */
export function dramaLook(value: string, locale = "zh-CN") {
  return locale === "ko-KR" ? lookup(ko.appearances, value) : value;
}

function location(value: string) {
  const space = value.lastIndexOf(" ");
  if (space < 0 || !/[가-힣]/.test(value)) return value;
  return value.slice(0, space + 1) + lookup(ko.places, value.slice(space + 1));
}

export function dramaLabel(value: string, locale = "zh-CN"): string {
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
    return location(value.slice(0, split)) + " · " + dramaLook(value.slice(split + 3), locale);
  return location(lookup(ko.groups, value));
}
