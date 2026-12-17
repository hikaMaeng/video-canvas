import type { PromptSetting, SourceIssue } from "@/api/drama/type";

/** 저장 당시의 프롬프트 이름이 바뀌지 않도록 서버가 붙인 출처만 바꾼다. */
export function savedPromptLabel({ source, label }: PromptSetting, locale = "zh-CN"): string {
  if (locale !== "ko-KR") return label;
  if (source === "mine") return label.replace(/^我的 · /, "내 프롬프트 · ");
  if (source === "skill") return label.replace(/^技能 · /, "스킬 · ");
  if (source === "builtin" && label === "内置") return "기본 제공";
  return label;
}

/** 서버의 고정 문장만 번역하고 원본 판별 결과는 그대로 둔다. */
export function sourceSignals(signals: string, locale = "zh-CN"): string {
  if (locale !== "ko-KR") return `依据：${signals}`;
  const ai = /^AI 判断为(剧本|小说)(?:（(.*?)）)?；规则统计：/s.exec(signals);
  const stats = signals
    .slice(ai?.[0].length ?? 0)
    .replace(
      /^找到 (\d+) 个分集标记、(\d+) 个章节标题、(\d+) 个场次头；对白行占 (\d+)%$/,
      "회차 표시 $1개, 장 제목 $2개, 장면 제목 $3개, 대사 비율 $4%",
    );
  if (!ai) return stats;
  const kind = ai[1] === "剧本" ? "대본" : "소설";
  const reason = ai[2]?.trim();
  const detail =
    reason && /[가-힣]/.test(reason) && !/\p{Script=Han}/u.test(reason) ? reason + " " : "";
  return `AI 판별 결과는 ${kind}입니다. ${detail}${stats}`;
}

/** 처리 내역에 포함된 원문 제목은 번역하지 않는다. */
export function sourceIssue({ kind, count, message }: SourceIssue, locale = "zh-CN"): string {
  if (locale !== "ko-KR") return message;
  switch (kind) {
    case "noise_removed":
      return `삽입 문구 ${count.toLocaleString("ko-KR")}줄을 제거했습니다.`;
    case "empty":
      return "빈 구간을 제외했습니다.";
    case "duplicate":
      return message.replace(/^连续重复标题：(.+)$/, "연속으로 반복된 제목 ‘$1’");
    case "split_long":
      return message.replace(
        /^超长章节已按段落拆分：(.+)$/,
        "‘$1’의 분량이 길어 문단별로 나눴습니다.",
      );
    case "episode_too_long":
      return message.replace(/^(.+)超过 4 万字$/, "‘$1’의 분량이 4만 자를 넘습니다.");
    default:
      return message;
  }
}
