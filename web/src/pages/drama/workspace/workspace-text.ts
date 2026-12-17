import { taskFailureText } from "@/utils/tasks/failure-text";

/** Only the exact service default is a display alias. Never translate a user's title by keyword. */
export function workspaceTitle(title: string, locale = "zh-CN"): string {
  return locale === "ko-KR" && title === "未命名短剧" ? "제목 없는 숏드라마" : title;
}

/** The server supplies the prologue for the first unit and numbered headings for unmarked text. */
export function episodeTitle(no: number, title: string, locale = "zh-CN"): string {
  if (locale !== "ko-KR") return title;
  if (no === 1 && title === "序") return "서막";
  if (title === `第 ${no} 段`) return `${no}단락`;
  if (title === "新的一集") return "새 회차";
  return title;
}

export function episodeHeading(no: number, title: string, locale = "zh-CN"): string {
  return locale === "ko-KR"
    ? `${no}화 · ${episodeTitle(no, title, locale)}`
    : `第 ${no} 集 · ${title}`;
}

export function failureCount(count: number, locale = "zh-CN"): string {
  return locale === "ko-KR" ? `실패 ${count}건` : `${count} 个失败`;
}

/** Keep each sentence intact so the episode number takes its locale's suffix and spacing. */
export function studioGateTitles(no: number, locale = "zh-CN") {
  if (locale === "ko-KR")
    return {
      analyzing: `${no}화의 인물, 장소, 소품을 분석하고 있어요.`,
      prepare: `먼저 ${no}화의 자료를 분석해 주세요.`,
      generating: `${no}화 스토리보드를 만들고 있어요.`,
      empty: `${no}화 스토리보드가 아직 없어요.`,
    };
  return {
    analyzing: `第 ${no} 集的资产还在拆解`,
    prepare: `先拆解第 ${no} 集的资产`,
    generating: `正在生成第 ${no} 集的分镜脚本…`,
    empty: `第 ${no} 集还没有分镜`,
  };
}

/** Keys are literal server diagnostics, including those sent in successful polling responses. */
const messages: Readonly<Record<string, string>> = {
  服务内部错误: "서버에서 오류가 발생했습니다.",
  文本模型调用失败: "텍스트 모델 호출에 실패했습니다.",
  "文本模型长时间没有响应，请稍后重试":
    "텍스트 모델이 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
  "文本模型响应超时，请稍后重试":
    "텍스트 모델 응답 시간이 초과됐습니다. 잠시 후 다시 시도해 주세요.",
  "模型长时间没有产出正文，上游连接可能已断，请重试":
    "모델이 본문을 생성하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.",
  "模型单次输出超过最大输出被截断，请在后台调大该模型的最大输出，或换用输出更长的模型":
    "모델의 최대 출력 길이를 초과했습니다. 관리자 설정에서 출력 한도를 늘리거나 다른 모델을 선택해 주세요.",
  "没有可用的 Agent 模型": "사용 가능한 에이전트 모델이 없습니다.",
  模型渠道暂不可用: "현재 모델 채널을 사용할 수 없습니다.",
  模型输出无法解析: "모델의 응답을 해석할 수 없습니다.",
  模型上下文不足: "모델의 입력 한도를 초과했습니다.",
  内容触发了模型的安全过滤: "모델의 안전 필터가 응답을 차단했습니다.",
  自定义提示词或技能导致输出不合格:
    "사용자 프롬프트 또는 스킬로 생성한 결과가 요구 형식에 맞지 않습니다.",
  "提示词已移除或更新，请刷新后重新选择":
    "프롬프트가 삭제되거나 변경됐습니다. 새로고침한 뒤 다시 선택해 주세요.",
  原文格式不支持或内容为空: "지원하지 않는 원문 형식이거나 내용이 비어 있습니다.",
  前置步骤未完成: "이전 단계를 먼저 완료해 주세요.",
  没有待生成提示词的新资产: "프롬프트를 만들 새 자료가 없습니다.",
  请先完成原文研读: "원문 분석을 먼저 완료해 주세요.",
  请先生成分集大纲: "회차별 개요를 먼저 생성해 주세요.",
  项目缺少画面比例: "프로젝트 화면 비율을 설정해 주세요.",
  "转码失败：合成服务未配置": "영상 합성 서비스가 설정되지 않았습니다.",
  "转码失败：合成输入不可用": "합성에 필요한 원본을 사용할 수 없습니다.",
  "转码失败：无法创建临时目录": "영상 변환용 임시 폴더를 만들 수 없습니다.",
  "下载失败：无法读取采用视频": "선택한 영상을 불러오지 못했습니다.",
  "下载失败：无法读取附属轨素材": "추가 트랙의 자료를 불러오지 못했습니다.",
  "转码失败：无法合成视频": "영상을 합성하지 못했습니다.",
  "转码失败：成片存储失败": "완성한 영상을 저장하지 못했습니다.",
  "方舟暂时无法接收请求，稍后自动重试":
    "현재 Ark에서 요청을 받을 수 없습니다. 잠시 후 자동으로 다시 시도합니다.",
  "提交方舟失败，请核对配置或联系管理员":
    "Ark에 제출하지 못했습니다. 설정을 확인하거나 관리자에게 문의해 주세요.",
  "方舟可能已收到图片，正在查询结果": "Ark에서 이미지를 받았는지 확인하고 있습니다.",
  "等待管理员确认方舟是否已收到图片，可再次查询":
    "관리자가 Ark의 이미지 수신 여부를 확인하고 있습니다. 다시 조회할 수 있습니다.",
  "方舟处理结果尚未返回，可再次查询": "Ark의 처리 결과가 아직 없습니다. 다시 조회해 주세요.",
  "无法查询原素材组，请联系管理员检查渠道凭证":
    "원본 자료 그룹을 조회할 수 없습니다. 관리자에게 채널 인증 정보 확인을 요청해 주세요.",
  等待方舟确认提交结果: "Ark의 접수 확인을 기다리고 있습니다.",
  "暂时无法查询方舟状态，稍后自动刷新":
    "현재 Ark 상태를 조회할 수 없습니다. 잠시 후 자동으로 새로고침합니다.",
  "方舟处理素材失败，请检查图片或联系管理员":
    "Ark에서 자료를 처리하지 못했습니다. 이미지를 확인하거나 관리자에게 문의해 주세요.",
  "请检查火山引擎 IAM 密钥、方舟操作权限及素材组所属账号":
    "Volcengine IAM 키, Ark 권한과 자료 그룹 소유 계정을 확인해 주세요.",
  "方舟请求达到限流，请稍后再试": "Ark 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
  "请核对方舟站点、素材组 ID 和项目名，项目名需与素材组一致":
    "Ark 사이트와 자료 그룹 ID를 확인해 주세요. 프로젝트 이름은 자료 그룹의 설정과 일치해야 합니다.",
  "请在渠道里选择 AIGC 虚拟人像或活体真人私域素材组":
    "채널에서 AIGC 가상 인물 또는 본인 인증을 마친 실사 인물의 비공개 자료 그룹을 선택해 주세요.",
  "请确认图片仍可访问，并请管理员测试当前素材组配置":
    "이미지에 접근할 수 있는지 확인하고 관리자에게 자료 그룹 설정 점검을 요청해 주세요.",
  "方舟无法下载图片，请检查素材链接的公网访问和签名有效期":
    "Ark에서 이미지를 받지 못했습니다. 자료 링크의 외부 접근 권한과 서명 만료일을 확인해 주세요.",
  请换用与该素材组认证真人一致的授权图片:
    "자료 그룹에서 인증한 인물의 사용 허가를 받은 이미지로 교체해 주세요.",
  "请换用可正常打开的 JPEG、PNG 或其他方舟支持的图片":
    "정상적으로 열리는 JPEG, PNG 등 Ark 지원 이미지로 교체해 주세요.",
  "请调整图片：宽高须大于 300 且小于 6000 像素，宽高比须大于 0.4 且小于 2.5，文件小于 30 MB":
    "이미지의 가로와 세로는 각각 300픽셀 초과 6,000픽셀 미만, 가로세로 비율은 0.4 초과 2.5 미만, 용량은 30MB 미만이어야 합니다.",
  "方舟处理素材时发生内部异常，请稍后重试":
    "Ark에서 자료를 처리하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
  "图片未通过方舟内容审核，请换用符合要求的素材":
    "이미지가 Ark 검토를 통과하지 못했습니다. 기준에 맞는 자료로 교체해 주세요.",
};

export function workspaceMessage(message: string, locale = "zh-CN"): string {
  if (locale !== "ko-KR" || !message) return message;
  return Object.hasOwn(messages, message) ? messages[message] : taskFailureText(message);
}
