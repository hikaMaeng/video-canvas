import type { ReactNode } from "react";
import { BookOpen, Terminal } from "lucide-react";
import { Link } from "react-router";

import {
  CopyBlock,
  CopyBlockCode,
  CopyBlockHeader,
  CopyBlockTitle,
} from "@/components/admin-ui/copy-block";
import { CopyButton } from "@/components/admin-ui/copy-button";
import { DataPage } from "@/components/admin-ui/data-panel";
import { GLASS_PANEL } from "@/components/admin-ui/glass";
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderHeading,
  PageHeaderTitle,
} from "@/components/admin-ui/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cliApiBase, cliSiteRoot } from "@/utils/cli/api-base";
import {
  CLI_INSTALL_COMMAND,
  CLI_NPM_PACKAGE,
  buildCLIAgentPrompt,
  cliInstallCommands,
} from "@/utils/cli/install";

/**
 * 命令行（CLI）说明页：/cli（用户菜单）与 /admin/cli（后台导航）共用。
 *
 * 刻意不复用 MCP 接入页：两者是平行的两种接入方式，凭据形态、授权动作、
 * 失效方式都不同，混在一页里会让人以为 CLI 要拿 MCP 令牌。
 * 页面里的命令与参数都对着 cli/src/cli.ts 的 USAGE 写，改 CLI 时这里要一起改。
 */
export default function CLIPage() {
  // 站点与接口地址都在运行时算：换域名、换端口、把 API 挂在别的域上都自动跟着变，
  // 不写死任何一个域名，也不假设页面地址就是接口地址。
  const apiBase = cliApiBase(import.meta.env.VITE_API_BASE_URL);
  const siteRoot = cliSiteRoot(import.meta.env.VITE_API_BASE_URL);

  // 一键脚本由后端下发，和登录一样按接口地址拼
  const oneKey = cliInstallCommands(apiBase);
  const agentPrompt = buildCLIAgentPrompt(apiBase);

  // 不跑脚本时：npm 直接装 GitHub Release 上的最新包（升级是同一条），再装技能
  const manual = `${CLI_INSTALL_COMMAND}
vc skill install`;
  const uninstall = `npm uninstall -g ${CLI_NPM_PACKAGE}`;

  const login = `# 브라우저가 열리면 터미널에 표시된 코드를 확인하고 허용하세요.
vc login --base ${apiBase}

# 사이트 주소를 저장하므로 다음부터는 --base를 생략할 수 있습니다.
vc whoami`;

  const basics = `# 캔버스 조회와 생성. 새로 만들려면 터미널에 yes를 입력하세요.
vc canvas list
vc canvas get <캔버스번호>
vc canvas graph <캔버스번호> -o canvas.json
vc canvas create --title "새 프로젝트"

# 모델과 잔액을 확인한 뒤 생성을 요청하고 결과를 기다립니다.
vc model list --kind image
vc credits
vc generate image --model <모델키> --prompt "…" --canvas <캔버스번호> --node <노드ID> --wait

# 노드를 추가하거나 전체 그래프를 저장합니다.
vc canvas node add <캔버스번호> --kind script --label "내레이션" --text "첫 문장"
vc canvas save <캔버스번호> --payload canvas.json --revision 3

# 에이전트가 모델과 참조 이미지를 선택합니다. 비용이 들거나 되돌릴 수 없는 작업은 승인 후 진행합니다.
vc agent run <캔버스번호> --message "S03 장면을 10초 영상으로 다시 만들어 줘" --watch
vc agent approve <승인번호> --items 0,1`;

  const tasks = `vc task get <작업ID>                  # 생성 상태를 한 번 확인합니다.
vc task wait <작업ID> --timeout 600   # 최대 600초 기다립니다. 종료 코드가 3이면 서버에서 작업을 계속합니다.`;

  const scripting = `vc canvas list --json    # 한 줄 JSON 출력 {ok,data} / {ok:false,error}
# 종료 코드 0 성공 · 1 요청 또는 네트워크 오류 · 2 사용법 오류 · 3 시간 초과 · 4 승인 취소`;

  // 技能随 npm 包一起装下来；一键脚本最后一步就是 vc skill install，手动装 npm 包时自己执行一次
  const skill = `# Claude Code와 설치된 Codex에 스킬을 추가합니다. CLI 업데이트 후 다시 실행하세요.
vc skill install

# 다른 도구를 쓸 때는 스킬 폴더를 지정하세요.
vc skill install --to <스킬폴더>`;

  return (
    <DataPage>
      <PageHeader>
        <PageHeaderHeading>
          <PageHeaderTitle>
            命令行（CLI）
            <Badge variant="outline" className="ml-2 align-middle font-normal">
              beta
            </Badge>
          </PageHeaderTitle>
          <p className="text-muted-foreground mt-1 max-w-3xl text-sm">
            在终端或脚本里读写你名下的画布：登录、生成、导出。凭据是你自己的登录态，不涉及 MCP
            令牌。
          </p>
          <p className="text-muted-foreground mt-1 max-w-3xl text-xs">
            当前是 <strong>beta</strong>{" "}
            渠道：命令名与参数会尽量稳定，但相当一段时间内仍属测试状态，
            输出格式和提示语可能调整；有变化会写在升级提示旁边。
          </p>
        </PageHeaderHeading>
        <PageHeaderActions>
          {/* 完整参考单独一页：安装步骤保持短，契约与排障放到文档里 */}
          <Link to="/cli/docs" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <BookOpen />
            查看 CLI 文档
          </Link>
        </PageHeaderActions>
      </PageHeader>

      <Panel title="安装" className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">
            一键脚本从 GitHub Release 下载安装包，校验后装好 CLI 和配套技能，需要 Node 22.18
            及以上。
          </p>
          <CopyButton text={agentPrompt} label="复制命令给 Agent" variant="outline" />
        </div>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>macOS / Linux</CopyBlockTitle>
            <CopyButton text={oneKey.unix} />
          </CopyBlockHeader>
          <CopyBlockCode>{oneKey.unix}</CopyBlockCode>
        </CopyBlock>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>Windows PowerShell</CopyBlockTitle>
            <CopyButton text={oneKey.powershell} />
          </CopyBlockHeader>
          <CopyBlockCode>{oneKey.powershell}</CopyBlockCode>
        </CopyBlock>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>Windows CMD</CopyBlockTitle>
            <CopyButton text={oneKey.cmd} />
          </CopyBlockHeader>
          <CopyBlockCode>{oneKey.cmd}</CopyBlockCode>
        </CopyBlock>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>手动安装 / 升级</CopyBlockTitle>
            <CopyButton text={manual} />
          </CopyBlockHeader>
          <CopyBlockCode>{manual}</CopyBlockCode>
        </CopyBlock>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>卸载</CopyBlockTitle>
            <CopyButton text={uninstall} />
          </CopyBlockHeader>
          <CopyBlockCode>{uninstall}</CopyBlockCode>
        </CopyBlock>
        <p className="text-muted-foreground text-xs">
          装好后有两个等价的命令名：<code>vc</code> 和 <code>video-canvas-cli</code>。
        </p>
      </Panel>

      <Panel title="配套技能" className="mb-4">
        <p className="text-muted-foreground text-xs">
          npm 包附带一份技能文档，供终端里的 AI 助手（Claude Code、Codex、WorkBuddy
          等）查阅：适用场景、模型与参数的查询方式、节点 id 的选取方法、需要人工确认的操作。
        </p>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>把技能交给你的助手</CopyBlockTitle>
            <CopyButton text={skill} />
          </CopyBlockHeader>
          <CopyBlockCode>{skill}</CopyBlockCode>
        </CopyBlock>
      </Panel>

      <Panel title="登录" className="mb-4">
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>登录（当前站点 {siteRoot}）</CopyBlockTitle>
            <CopyButton text={login} />
          </CopyBlockHeader>
          <CopyBlockCode>{login}</CopyBlockCode>
        </CopyBlock>
        <p className="text-muted-foreground text-xs">
          上面的地址是按当前页面的接口配置实时算出来的，换域名或走内网地址访问，这里会自动跟着变，
          不用手改。 用户码 10
          分钟内有效；网页上要输入终端里显示的用户码才能同意，点「拒绝」命令会立刻退出，
          什么都不做则等超时。不想自动开浏览器就加 <code>--no-open</code>，手动打开打印出来的地址。
        </p>
      </Panel>

      <Panel title="常用命令" className="mb-4">
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>画布</CopyBlockTitle>
            <CopyButton text={basics} />
          </CopyBlockHeader>
          <CopyBlockCode>{basics}</CopyBlockCode>
        </CopyBlock>
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>生成任务</CopyBlockTitle>
            <CopyButton text={tasks} />
          </CopyBlockHeader>
          <CopyBlockCode>{tasks}</CopyBlockCode>
        </CopyBlock>
        <p className="text-muted-foreground text-xs">
          <code>canvas save</code> 带 <code>--revision</code> 时按乐观锁提交：
          画布在别处被改过会直接失败，不会覆盖别人的修改。 完整命令见 <code>vc --help</code>。
        </p>
      </Panel>

      <Panel title="脚本与 Agent 调用" className="mb-4">
        <CopyBlock>
          <CopyBlockHeader>
            <CopyBlockTitle>结构化输出与退出码</CopyBlockTitle>
            <CopyButton text={scripting} />
          </CopyBlockHeader>
          <CopyBlockCode>{scripting}</CopyBlockCode>
        </CopyBlock>
        <p className="text-muted-foreground text-xs">
          <code>--json</code> 下 stdout 只有一行 JSON，进度与提示都走 stderr，管道里可以直接解析。
        </p>
      </Panel>

      <Panel title="凭据与安全">
        <p className="text-muted-foreground text-xs">
          登录态保存在 <code>~/.config/video-canvas/credentials.json</code>
          （目录 0700、文件 0600，内有站点地址与令牌）。 它等同你的登录态，能做的事和网页里一样，
          不要提交进仓库、不要共享给他人。
        </p>
        <p className="text-muted-foreground text-xs">
          <code>vc logout</code>{" "}
          只删除本机凭据，服务端那枚令牌要等登录态到期或用网页改密码后才失效。
          令牌绑定登录时的站点：<code>--base</code> 指向别的站点会被拒绝，换站点就重新{" "}
          <code>vc login --base 新地址</code>，会覆盖旧凭据；非 https 且不是本机的地址会给出警告。
        </p>
      </Panel>
    </DataPage>
  );
}

/** 页面里的白板区块：标题 + 内容，间距与其他后台页一致。 */
function Panel({
  title,
  className,
  children,
}: {
  title: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${GLASS_PANEL} mb-4 grid gap-3 p-4 ${className ?? ""}`}>
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Terminal className="size-4" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}
