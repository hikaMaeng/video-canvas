import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { localize } from "../../locales/korean";
import { CAMERA_MOVES, SHOT_SIZES } from "@/constants/storyboard";
import { displayLabel } from "@/utils/korean";
const root = join(import.meta.dir, "..");
function transformed(file: string) {
  return localize(readFileSync(join(root, file), "utf8"), file);
}

test("캔버스와 마케팅의 촬영값은 화면에서만 번역한다", () => {
  for (const key of [...CAMERA_MOVES, ...SHOT_SIZES])
    expect(displayLabel(key, "ko-KR")).not.toMatch(/\p{Script=Han}/u);
  for (const path of [
    "components/canvas-editor/storyboard-node.tsx",
    "components/canvas-editor/shared-node-details.tsx",
    "pages/marketing/detail/inspector.tsx",
  ]) {
    const source = transformed(path);
    expect(source).toContain("displayLabel(shot.camera)");
    expect(source).toContain("displayLabel(shot.shot)");
  }
  const mention = transformed("components/canvas/prompt-mention.tsx");
  expect(mention).not.toContain("preset.prompt.slice(0, 80)");
  expect(mention).toContain("label: entry.source.label");
  expect(transformed("utils/drama/asset-labels.ts")).toContain('locale = "ko-KR"');
  expect(transformed("utils/drama/asset-labels.ts")).toContain('media[1] === "视频"');
});

test("웹 전역의 한국어 변환 후 JSX, 속성, 알림에 한자 문구가 섞이지 않는다", () => {
  const missed: string[] = [];
  for (const path of new Bun.Glob("**/*.{ts,tsx}").scanSync({ cwd: root })) {
    const file = path.replaceAll("\\", "/");
    if (file.startsWith("tests/") || file.endsWith(".d.ts")) continue;
    const code = transformed(file);
    if (!/\p{Script=Han}|\\u/u.test(code)) continue;
    const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
    function visit(n: ts.Node) {
      if (
        (ts.isJsxText(n) || ts.isStringLiteralLike(n) || ts.isTemplateLiteralToken(n)) &&
        /\p{Script=Han}/u.test(n.text)
      ) {
        const p = n.parent;
        const shown =
          ts.isJsxText(n) ||
          ts.isJsxAttribute(p) ||
          ts.isJsxExpression(p) ||
          (ts.isCallExpression(p) &&
            /^(toast(\.\w+)?|alert|confirm|setError)$/.test(p.expression.getText()));
        // The admin help shows literal variables that must be copied verbatim into templates.
        if (
          shown &&
          !(file === "pages/admin/drama-prompt-presets/preset-editor.tsx" && /^\{\{/.test(n.text))
        ) {
          missed.push(
            file +
              ":" +
              (1 + sf.getLineAndCharacterOfPosition(n.getStart()).line) +
              " " +
              n.text.trim().slice(0, 50),
          );
        }
      }
      ts.forEachChild(n, visit);
    }
    visit(sf);
  }
  expect(missed).toEqual([]);
}, 30000);
test("SVG 제목과 CSS로 추가되는 안내 문구를 검사한다", () => {
  const files = [
    "../public/favicon.svg",
    "index.css",
    "pages/drama/workspace/final/final-tour.css",
  ];
  for (const file of files) {
    const code = readFileSync(join(root, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(
      code.match(/(?:<title>|content\s*:\s*["'])[^<;"']*\p{Script=Han}[^<;"']*/gu) ?? [],
    ).toEqual([]);
  }
});
