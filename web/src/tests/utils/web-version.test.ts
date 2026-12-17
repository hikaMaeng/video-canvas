import { expect, test } from "bun:test";
import { checkWebVersion } from "@/utils/web-version";

test("동일 배포와 로그인 응답은 무시하고 새 웹 배포만 한 번 알린다", async () => {
  let notices = 0,
    html = "";
  const check = checkWebVersion(
    "/assets/index-old.js",
    async () => html,
    () => {
      notices++;
    },
  );
  for (const page of [
    "<html>로그인</html>",
    '<script type="module" src="/assets/index-old.js"></script>',
  ]) {
    html = page;
    await check();
  }
  expect(notices).toBe(0);
  html = '<script type="module" crossorigin src="/assets/index-new.js"></script>';
  await Promise.all([check(), check()]);
  await check();
  expect(notices).toBe(1);
});
test("연결이 끊겼다가 복구되어도 다음 검사에서 새 버전을 찾는다", async () => {
  let attempts = 0,
    notices = 0;
  const check = checkWebVersion(
    "/assets/index-a.js",
    async () => {
      if (!attempts++) throw Error("offline");
      return '<script type="module" src="/assets/index-b.js"></script>';
    },
    () => {
      notices++;
    },
  );
  await check();
  expect(notices).toBe(0);
  await check();
  expect(notices).toBe(1);
});
