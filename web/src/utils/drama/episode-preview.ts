import { koLabel } from "@/utils/korean";

/** Read-only counterpart to backend/internal/drama/script/render.go. Never serialize the result. */
export function episodePreview(source: string, locale = "zh-CN"): string {
  if (locale !== "ko-KR" || !/^第\d+集(?:\r?\n|$)/.test(source)) return source;
  return source
    .replace(/^第(\d+)集/, "$1화")
    .replace(
      /^(\d+-\d+ )([^\r\n·]*?)(?= · |$)/gm,
      (_, number: string, parts: string) =>
        number +
        parts
          .split("/")
          .map((part) => {
            if (/^内外$/.test(part)) return "실내외";
            if (/^内$/.test(part)) return "실내";
            if (/^外$/.test(part)) return "실외";
            return /^(日|夜|清晨|黄昏|傍晚|深夜)$/.test(part) ? koLabel(part) : part;
          })
          .join("/"),
    )
    .replace(
      /^(人物|道具)：([^\r\n]*)/gm,
      (_, key: string, names: string) =>
        (/^人物$/.test(key) ? "등장인물　" : "소품　") + names.replaceAll("、", ", "),
    )
    .replace(/^【字幕：/gm, "【자막　")
    .replace(/^【空镜】/gm, "【풍경】")
    .replace(/^【闪回】$/gm, "【플래시백】")
    .replace(/^【闪回结束】$/gm, "【플래시백 종료】")
    .replace(/^未知(?=：|（)/gm, "알 수 없는 인물");
}
