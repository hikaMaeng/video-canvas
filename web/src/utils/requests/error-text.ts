import messages from "./ko-errors.json";

/** 只转换展示文案。ApiError、服务端响应和诊断日志保留原文。 */
export function errorText(code: number | string, message: string): string {
  if (code === "TIMEOUT") return "요청 시간이 초과됐습니다. 잠시 후 다시 시도해 주세요.";
  if (code === "NETWORK_ERROR") return "서버에 연결할 수 없습니다. 네트워크를 확인해 주세요.";
  if (message && !/[一-龥]/.test(message)) return message;
  const known: Readonly<Record<string, string>> = messages;
  return known[code] ?? `요청을 처리하지 못했습니다. (오류 ${code})`;
}
