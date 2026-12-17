import { expect, test } from "bun:test";
import { episodePreview } from "@/utils/drama/episode-preview";
import { localize } from "../../../../locales/korean";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("회차 미리보기는 자동 머리글과 제작 지시만 번역하고 대사와 원문을 지킨다", () => {
  const original =
    "第1集\n\n1-1 夜/内 · 서울\n人物：가、나\n道具：시계、우산\n가：人物：第2集\n【闪回】\n【字幕：오늘】\n【空镜】하늘\n【闪回结束】";
  expect(episodePreview(original, "ko-KR")).toBe(
    "1화\n\n1-1 밤/실내 · 서울\n등장인물　가, 나\n소품　시계, 우산\n가：人物：第2集\n【플래시백】\n【자막　오늘】\n【풍경】하늘\n【플래시백 종료】",
  );
  expect(episodePreview(original)).toBe(original);
  expect(episodePreview("작가 메모\n人物：이름", "ko-KR")).toBe("작가 메모\n人物：이름");
  expect(episodePreview("第2集\r\n2-1 15시/外 · 거리\r\n人物：김", "ko-KR")).toBe(
    "2화\r\n2-1 15시/실외 · 거리\r\n등장인물　김",
  );
});
test("캔버스, 목록과 읽기 전용 대본에만 미리보기를 쓴다", () => {
  const built = (file: string) =>
    localize(readFileSync(join(import.meta.dir, "../../..", file), "utf8"), file);
  for (const file of [
    "components/canvas-editor/text-node.tsx",
    "pages/drama/workspace/asset-card.tsx",
    "pages/drama/shared-reader.tsx",
    "pages/drama/workspace/script-area.tsx",
  ])
    expect(built(file).includes("episodePreview(")).toBe(true);
  expect(built("utils/drama/episode-preview.ts").includes('locale = "ko-KR"')).toBe(true);
  expect(built("pages/drama/workspace/assets-overlay.tsx").includes("화에 등장")).toBe(true);
});
