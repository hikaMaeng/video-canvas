import type { HealthTone, ModelStatus } from "@/api/admin/ai/type";

export type { HealthTone, ModelStatus };

/**
 * 健康色调对应到 Tag / StatusLabel 的 tone。
 * 渠道健康只有 ok / warn / off（后端 service.ChannelHealthOf）；bad 保留给“已上架但用不了”的模型状态。
 */
export const HEALTH_UI_TONE = {
  ok: "success",
  bad: "danger",
  warn: "warning",
  off: "neutral",
} as const satisfies Record<HealthTone, string>;

/**
 * 模型状态的中文标签。状态由后端 service.ModelHealthOf 算好，前端只做展示映射，不重算：
 * 在线 / 不可用（已上架但渠道或协议用不了）/ 未上线 / 待配置（没启用，且还没选能力或协议）。
 */
export const MODEL_STATUS_LABEL: Record<ModelStatus, string> = {
  online: "在线",
  broken: "不可用",
  offline: "未上线",
  pending: "待配置",
};

/** 模型状态的色调：待配置用 warning 的语气，提醒运营还要选能力 / 协议 */
export const MODEL_STATUS_TONE: Record<ModelStatus, HealthTone> = {
  online: "ok",
  broken: "bad",
  offline: "off",
  pending: "warn",
};

/** 只翻译服务端模型检查的固定句式。渠道名、插件名和未知诊断保留原文。 */
export function healthReason(reason: string): string {
  if (reason === "还没有选择渠道") return "모델 채널을 선택하세요.";
  if (reason === "还没有选择调用协议") return "호출 프로토콜을 선택하세요.";
  return reason
    .replace(/^渠道「(.+)」还没有设置 Key$/, "‘$1’ 채널에 API 키를 설정하세요.")
    .replace(/^渠道「(.+)」已停用$/, "‘$1’ 채널이 중지됐습니다.")
    .replace(/^渠道 (.+) 不存在$/, "‘$1’ 채널을 찾을 수 없습니다.")
    .replace(/^协议插件「(.+)」已停用$/, "‘$1’ 플러그인이 중지됐습니다.")
    .replace(/^协议插件 (.+) 不存在$/, "‘$1’ 플러그인을 찾을 수 없습니다.")
    .replace(/^固定的插件版本 (.+) 不存在$/, "플러그인 버전 $1을 찾을 수 없습니다.")
    .replace(
      /^协议「(.+)」不支持(.+)类型的模型$/,
      "‘$1’ 프로토콜은 $2 유형의 모델을 지원하지 않습니다.",
    );
}
