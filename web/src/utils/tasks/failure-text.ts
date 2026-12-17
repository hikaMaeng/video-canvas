// Match only the fixed service/worker messages. Never rewrite stored tasks or provider diagnostics.
const failures: Readonly<Record<string, string>> = {
  model_loading: "모델을 준비하는 동안 대기 시간이 초과됐습니다. 잠시 후 다시 시도해 주세요.",
  model_load_failed: "모델을 불러오지 못했습니다. 서버의 모델 파일과 메모리를 확인해 주세요.",
  "no eligible backend has free capacity":
    "현재 요청을 처리할 수 있는 서버가 없습니다. 잠시 후 다시 시도해 주세요.",
  "Selecting the image model took too long to answer inside this request. It is still being prepared; retry shortly.":
    "이미지 모델을 준비하고 있습니다. 잠시 후 다시 시도해 주세요.",
  提交结果未知: "생성 요청이 접수됐는지 확인할 수 없습니다.",
  生成超时: "생성 제한 시간이 지났습니다.",
  排队超时: "대기 시간이 초과되어 생성이 시작되지 않았습니다.",
  生成结果保存失败: "생성 결과를 저장하지 못했습니다.",
  已取消: "생성 요청을 취소했습니다.",
  "已取消，已进入生成的积分不退回":
    "요청을 취소했습니다. 이미 시작된 생성 작업의 크레딧은 환불되지 않습니다.",
  "结果已生成，正在保存，无法取消": "결과를 저장하는 중에는 취소할 수 없습니다.",
  "平台繁忙，请稍后重试": "요청이 많습니다. 잠시 후 다시 시도해 주세요.",
  "服务繁忙，请稍后再试": "현재 서비스를 이용하기 어렵습니다. 잠시 후 다시 시도해 주세요.",
  内容未通过审核: "콘텐츠 검토를 통과하지 못했습니다.",
  "参数不合法，请调整后重试": "생성 설정을 확인한 뒤 다시 시도해 주세요.",
  "渠道限制使用这张人像参考图，请检查本镜头的参考图":
    "이 채널에서는 선택한 인물 사진을 사용할 수 없습니다. 장면의 참조 이미지를 확인해 주세요.",
  "参考图的备案引用不可用，请检查本镜头的参考图":
    "등록된 참조 이미지를 사용할 수 없습니다. 장면의 참조 이미지를 확인해 주세요.",
  "图片提交结果未知，请核对上游计费":
    "이미지 요청이 접수됐는지 확인할 수 없습니다. 공급자 측 요금 내역을 확인해 주세요.",
  "提交失败，请稍后重试": "요청을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.",
  生成失败: "생성에 실패했습니다.",
  没有生成出结果: "생성된 결과가 없습니다.",
};
const refundSuffix = "，积分已退回";

export function taskFailureText(
  message: string,
  { refundShown = false }: { refundShown?: boolean } = {},
): string {
  const raw = message.trim();
  const refunded = raw.endsWith(refundSuffix);
  const reason = refunded ? raw.slice(0, -refundSuffix.length) : raw;
  if (!Object.hasOwn(failures, reason)) return message;
  return refunded && !refundShown
    ? failures[reason] + " 크레딧이 환불되었습니다."
    : failures[reason];
}
