import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { localize } from "../../locales/korean";
import { errorText } from "../utils/requests/error-text";

function built(path: string) {
  return localize(readFileSync(join(import.meta.dir, "..", path), "utf8"), path);
}

test("Korean marketing toolbar includes the platform, count, video state and narration language", () => {
  expect(built("utils/marketing/options.ts")).toContain("더우인");
  expect(built("utils/marketing/composer.ts")).toContain("자동 ×${draft.autoCount}");
  expect(built("components/marketing/marketing-composer.tsx")).toContain('kindName="영상"');
  expect(built("components/marketing/marketing-composer.tsx")).toContain("지원 영상 모델 없음");
  expect(built("utils/canvas/node-label.ts")).toContain('locale = "ko-KR"');
  expect(built("components/marketing/composer-menus.tsx")).toContain("중국어");
  expect(built("components/marketing/composer-menus.tsx")).not.toContain('"中"');
  expect(built("components/drama/video-model-menu.tsx")).toContain(
    "사용 가능한 ${kindName} 모델이 없습니다",
  );
});

test("Remote labels keep the original protocol, model names and user content", async () => {
  const { koreanMetadata } = await import("../utils/korean");
  const raw = {
    platforms: [{ name: "抖音", key: "douyin", language: "zh" }],
    angles: [{ key: "pain", name: "痛点-解决" }],
    prompt: "抖音",
    name: "抖音",
  };
  const view = koreanMetadata("/marketing/options", raw);
  expect(view.platforms[0]).toEqual({ name: "더우인", key: "douyin", language: "zh" });
  expect(view.angles[0].name).toBe("문제 해결");
  expect(view.name).toBe("抖音");
  expect(view.prompt).toBe("抖音");
  expect(raw.platforms[0].name).toBe("抖音");
  expect(koreanMetadata("/assets", raw)).toBe(raw);
  const response = {
    list: [{ name: "可用", plugin_name: "OpenAI · 图片", label: "抖音", key: "test" }],
  };
  expect(koreanMetadata("/admin/ai/models", response).list[0]).toEqual({
    ...response.list[0],
    plugin_name: "OpenAI · 이미지",
  });
});

test("Localize preset names and pet messages but retain model prompts and wire values", () => {
  const presets = built("constants/presets.ts");
  expect(presets).not.toContain('name: "古装偶像"');
  expect(presets).toContain("古偶唯美柔光风格");
  expect(built("constants/pet.ts")).not.toContain("存好档");
  expect(built("constants/storyboard.ts")).toContain('"中景"');
  expect(built("utils/drama/placeholders.ts")).toContain('formatPlaceholder("画面")');
  expect(built("utils/admin/steps.ts")).toContain('value === "内置方法"');
  expect(built("utils/drama/board.ts")).toContain('startsWith("【时间轴】")');
  expect(built("api/drama/errors.ts")).not.toContain('"短剧不存在"');
});

test("Korean JSX keeps identifiers, form values, payload and user text intact", () => {
  const source =
    'const obj = {"登录":"登录",value:"登录",label:"登录"}; const field = <button title="登录" value="登录">{user.title}登录</button>';
  const result = localize(source, "pages/login/test.tsx");
  expect(result).toContain('{"登录":"登录",value:"登录",label:"로그인"}');
  expect(result).toContain('title="로그인" value="登录">{user.title}로그인</button>');
  expect(localize('export const msg = "登录"', "api/auth/index.ts")).toBe(
    'export const msg = "登录"',
  );
});

test("Korean errors preserve diagnostics and non-Chinese messages", () => {
  expect(errorText(20003, "用户名或密码错误")).toBe(
    "사용자 이름 또는 비밀번호가 올바르지 않습니다.",
  );
  expect(errorText(40001, "积分不足")).toContain("크레딧");
  expect(errorText(50013, "잘못된 주소")).toBe("잘못된 주소");
  expect(errorText(50013, "invalid URL")).toBe("invalid URL");
  expect(errorText("TIMEOUT", "")).toContain("시간");
});

test("Korean build keeps live expressions and wire values", () => {
  const source =
    'const item={id:"image",label:"图片生成",prompt:"图片生成"}; const view=<div title={`欢迎，${name}`}>{title}登录</div>';
  const result = localize(source, "components/home/example.tsx");
  expect(result).toContain('id:"image",label:"이미지 생성",prompt:"图片生成"');
  expect(result).toContain("${name}");
  expect(result).toContain("{title}로그인");
  expect(localize('const n = title === "画布" ? title : "登录";', "utils/page-title.ts")).toContain(
    '=== "画布"',
  );
});

test("Model status keeps the original channel name", async () => {
  const { healthReason } = await import("../utils/admin/health");
  expect(healthReason("渠道「서울 画布」还没有设置 Key")).toBe(
    "‘서울 画布’ 채널에 API 키를 설정하세요.",
  );
  expect(healthReason("custom error")).toBe("custom error");
});

test("CLI guide and example commands have Korean instructions", () => {
  const guide = readFileSync(join(import.meta.dir, "../content/cli-docs.ko.md"), "utf8");
  expect(guide).toContain("vc canvas graph");
  expect(guide).not.toMatch(/\p{Script=Han}/u);
  expect(built("pages/cli/index.tsx")).not.toContain("<画布编号>");
});
test("Uploaded plugin metadata is left intact", async () => {
  const { koreanMetadata } = await import("../utils/korean");
  const raw = [
    { source: "uploaded", name: "OpenAI · 图片" },
    { source: "builtin", name: "OpenAI · 图片" },
  ];
  const view = koreanMetadata("/admin/ai/plugins/options", raw);
  expect(view[0]).toBe(raw[0]);
  expect(view[1].name).toBe("OpenAI · 이미지");
});

test("Korean copy labels number new copies and accept legacy suffixes", async () => {
  const { copyLabels } = await import("../utils/canvas/node-label");
  expect(copyLabels("한강 副本二", ["한강 복사본"], 1, "ko-KR")).toEqual(["한강 복사본 2"]);
  expect(copyLabels("한강 복사본 2", [], 2, "ko-KR")).toEqual(["한강 복사본 1", "한강 복사본 2"]);
});
test("Only the built-in local storage name is translated", async () => {
  const { storageLabel } = await import("../utils/korean");
  expect(storageLabel({ builtin: true, name: "本地磁盘" })).toBe("로컬 디스크");
  expect(storageLabel({ builtin: false, name: "本地磁盘" })).toBe("本地磁盘");
});

test("Vite selects Korean display labels while keeping the stored option", async () => {
  const { displayLabel } = await import("../utils/korean");
  expect(built("utils/korean.ts")).toContain('locale = "ko-KR"');
  expect(displayLabel("中景", "ko-KR")).toBe("미디엄 숏");
  expect(displayLabel("中景", "zh-CN")).toBe("中景");
  expect(displayLabel("사용자 입력 画布", "ko-KR")).toBe("사용자 입력 画布");
});

test("Korean long generation and model warm-up states", async () => {
  const { taskFailureText } = await import("../utils/tasks/failure-text");
  expect(taskFailureText("model_loading")).toContain("모델");
  expect(taskFailureText("no eligible backend has free capacity")).toContain("서버");
  for (const file of [
    "utils/tasks/node-view.ts",
    "utils/admin/queue.ts",
    "utils/virtual-human/filing-batch.ts",
  ]) {
    expect(built(file)).not.toContain("분할");
  }
  expect(built("utils/tasks/node-view.ts")).toContain("${minutes}분 ");
});
