import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { FailedPlaceholder } from "@/components/generation-placeholder";

test("A saved failed video shows a Korean reason, one refund label and its task reference", () => {
  const html = renderToStaticMarkup(
    <FailedPlaceholder
      message="提交结果未知，积分已退回"
      refunded
      taskRef="demo-ref"
      onRetry={() => {}}
    />,
  );
  expect(html).toContain("생성 요청이 접수됐는지 확인할 수 없습니다.");
  expect(html).not.toContain("提交结果未知");
  expect(html.match(/积分已退回|크레딧.*?환불/g)).toHaveLength(1);
  expect(html).toContain("demo-ref");
  expect(html).toContain("<button");
});
test("Known server text can also appear without a separate refund row", async () => {
  const { taskFailureText } = await import("@/utils/tasks/failure-text");
  for (const raw of [
    "生成超时，积分已退回",
    "排队超时，积分已退回",
    "生成结果保存失败，积分已退回",
    "提交结果未知，积分已退回",
    "已取消，积分已退回",
  ]) {
    expect(taskFailureText(raw)).toContain("크레딧");
    expect(taskFailureText(raw, { refundShown: true })).not.toContain("환불");
    expect(taskFailureText(raw)).not.toMatch(/\p{Script=Han}/u);
  }
  expect(taskFailureText("已取消，已进入生成的积分不退回")).toContain("환불되지 않습니다");
  expect(taskFailureText("内容未通过审核")).toContain("검토");
  expect(taskFailureText("平台繁忙，请稍后重试")).not.toMatch(/\p{Script=Han}/u);
  for (const raw of ["unknown upstream error", "모델 画布", "  ", "__proto__"])
    expect(taskFailureText(raw)).toBe(raw);
});
