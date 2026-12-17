import ts from "typescript";
import words from "./ko.json" with { type: "json" };
import reviewed from "./ko-extra.json" with { type: "json" };

const catalog: Readonly<Record<string, string>> = words;
/** 额外校对过的提示、状态表与枚举显示名只在原文件生效。 */
const perFile: Readonly<Record<string, Readonly<Record<string, string>>>> = reviewed;
const visible =
  /^(?:aria-label|aria-description|empty|count|what|title|subtitle|label|alt|placeholder|tooltip|hint|description|message|detail|caption|emptyText|emptyTitle|helperText|text|confirmText|cancelText|children|unit|reason|disabledReason|summary|header|error|warning|heading|tip|desc|help|actionLabel|buttonText|badge|.*(?:Label|Hint|Title|Placeholder|Tooltip|Message|Text))$/;

/** 状态、菜单和选项等映射表：保留机器用的键，只翻译展示值。 */
const labelMap =
  /^(COPY|MODE_NAME|OP_REFS|REF_USED|KIND_DESC|KIND|.*_LABELS?|.*_NAMES?|.*_TITLES?|.*_TEXT|.*_MESSAGES?)$/;

/** 只翻译界面中的静态字面量。跳过属性名、判断条件、协议值、提示词和用户输入。 */
function isDisplay(node: ts.Node, file: string): boolean {
  if (ts.isJsxText(node)) return true;
  if (file === "components/profile/heatmap.ts" || file === "components/profile/period-heatmap.ts")
    return true;
  /** 快捷键提示按同一份标签过滤只读模式，比较处也要一起替换。 */
  if (file === "components/canvas-workbench/shortcuts-dialog.tsx") return true;
  let child = node;
  for (let p = node.parent; p; child = p, p = p.parent) {
    if (
      ts.isPropertyAccessExpression(p) ||
      ts.isComputedPropertyName(p) ||
      ts.isTypeNode(p) ||
      ts.isSwitchStatement(p)
    )
      return false;
    if (ts.isJsxAttribute(p)) return visible.test(p.name.getText());
    if (ts.isJsxExpression(p))
      return !ts.isJsxAttribute(p.parent) || visible.test(p.parent.name.getText());
    if (
      ts.isBinaryExpression(p) &&
      p.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      p.right === child &&
      /^errors?\./.test(p.left.getText())
    )
      return true;
    if (
      ts.isArrayLiteralExpression(p) &&
      /^(?:pages|components)\//.test(file) &&
      p.elements.indexOf(child as ts.Expression) > 0 &&
      ts.isStringLiteral(p.elements[0]) &&
      /^[a-z0-9_-]*$/i.test(p.elements[0].text)
    )
      return true;
    if (ts.isPropertyAssignment(p)) {
      if (p.initializer !== child) return false;
      const name = ts.isStringLiteral(p.name) ? p.name.text : p.name.getText();
      if (visible.test(name) || file === "utils/page-title.ts") return true;
      const object = p.parent.parent;
      const owner = ts.isAsExpression(object) ? object.parent : object;
      return ts.isVariableDeclaration(owner) && labelMap.test(owner.name.getText());
    }
    if (ts.isConditionalExpression(p) && p.condition === child) return false;
    if (
      ts.isBinaryExpression(p) &&
      ![
        ts.SyntaxKind.BarBarToken,
        ts.SyntaxKind.QuestionQuestionToken,
        ts.SyntaxKind.PlusToken,
        ts.SyntaxKind.AmpersandAmpersandToken,
      ].includes(p.operatorToken.kind)
    )
      return false;
    if (ts.isCallExpression(p) || ts.isNewExpression(p)) {
      return /^(toast(\..+)?|validateName|fail|warn|blocked|applyError|errorMessage|set(Partial|TopError|Error|Welcome|Notice|Message|LoginError)|Error|formatPageTitle|usePageTitle|alert|confirm|window.confirm|Intl\..+)$/.test(
        p.expression.getText(),
      );
    }
    if (ts.isVariableDeclaration(p))
      return (
        visible.test(p.name.getText()) ||
        ([
          "utils/assets/format.ts",
          "utils/conversation/day.ts",
          "utils/admin/user-rules.ts",
        ].includes(file) &&
          ["day", "base", "md"].includes(p.name.getText())) ||
        /^(LEAD|WORDS|weekdays|WEEKDAYS|BRAND_SLOGAN|ASSISTANT_NAME|APP_NAME|.*_LABELS?|.*_OPTIONS|NO_DIMENSION|saveFirst|testDeny|PENDING_DENY|.*_TITLE|.*_HINT|.*_PLACEHOLDER)$/.test(
          p.name.getText(),
        )
      );
    if (ts.isReturnStatement(p) || ts.isArrowFunction(p))
      return (
        /^(utils\/(?:admin|profile|assets)\/.*(?:rules|ledger|time-range|channel-form|model-channel|model-protocol|overview-stats)|utils\/home\/)/.test(
          file,
        ) ||
        file === "utils/login/word-swap.ts" ||
        file === "utils/conversation/day.ts" ||
        file === "utils/conversation/submission.ts" ||
        file.startsWith("utils/auth/") ||
        file.endsWith(".tsx") ||
        /format|display|label|title|time|message/.test(file)
      );
    if (ts.isCaseClause(p) || ts.isElementAccessExpression(p)) return false;
  }
  return false;
}

/** 在 Vite 编译 JSX 之前替换文案。保留空白、模板表达式和原文件的行号。 */
export function localize(code: string, file: string): string {
  const scoped = perFile[file];
  const internal = /^(api|tests|types|store)\//.test(file);
  if ((internal && !scoped) || !/[一-龥]|zh-CN|>Close</.test(code)) return code;
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  let result = "",
    cursor = 0;
  function visit(node: ts.Node) {
    if (ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateLiteralToken(node)) {
      const key = node.text.trim();
      if (
        !key ||
        (ts.isPropertyAssignment(node.parent) && node.parent.name === node) ||
        ts.isLiteralTypeNode(node.parent) ||
        ts.isCaseClause(node.parent) ||
        (ts.isElementAccessExpression(node.parent) && node.parent.argumentExpression === node) ||
        (file === "utils/admin/steps.ts" &&
          ts.isBinaryExpression(node.parent) &&
          node.parent.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken) ||
        (ts.isPropertyAssignment(node.parent) &&
          /^(key|id|prompt|role)$/.test(node.parent.name.getText()))
      )
        return;
      const extra = scoped?.[key];
      const locale = key === "zh-CN";
      const value = locale
        ? "ko-KR"
        : key === "Close" && ts.isJsxText(node)
          ? "닫기"
          : (extra ?? catalog[key]);
      if (typeof value !== "string" || (!locale && !extra && (internal || !isDisplay(node, file))))
        return;
      const start = ts.isJsxText(node) ? node.pos : node.getStart(source);
      const raw = code.slice(start, node.end);
      const offset = raw.indexOf(key);
      if (offset < 0 || /[\r\n`$\\]/.test(value) || (ts.isJsxText(node) && /[<>{}]/.test(value)))
        return;
      const quote = raw[0];
      const replacement = ts.isJsxText(node)
        ? value
        : ts.isJsxAttribute(node.parent)
          ? value.replaceAll('"', "&quot;")
          : quote === '"' || quote === "'"
            ? value.replaceAll(quote, "\\" + quote)
            : value;
      result += code.slice(cursor, start + offset) + replacement;
      cursor = start + offset + key.length;
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return result + code.slice(cursor);
}
