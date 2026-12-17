import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { dramaLabel, dramaLook } from "../src/utils/drama/asset-labels";

type Entry = {
  type: "group" | "scene" | "character" | "prop" | "other";
  name?: string;
  look?: string;
  label: string;
};

/** Count nodes once across their different display contexts. Never log names or prompt data. */
export function auditLabels(entries: Entry[]) {
  const byType: Partial<Record<Entry["type"], number>> = {};
  let unresolved = 0;
  for (const entry of entries) {
    const { type, label, look, name } = entry;
    const kind = type === "group" || type === "other" ? undefined : type;
    const values = [
      dramaLabel(label, "ko-KR"),
      dramaLabel(label, "ko-KR", kind),
      dramaLabel(name?.trim() || label, "ko-KR", kind),
      dramaLook(look?.trim() ?? "", "ko-KR"),
    ];
    if (!values.some((value) => /\p{Script=Han}/u.test(value))) continue;
    byType[type] = (byType[type] ?? 0) + 1;
    unresolved++;
  }
  return { checked: entries.length, unresolved, byType };
}

/** Run explicitly using bun web/scripts/check-drama-labels.ts. Only read labels in active projects. */
if (import.meta.main) {
  const sql = `
 BEGIN READ ONLY;
 WITH nodes AS (
 SELECT node->'data' AS d, node->>'type' AS kind
 FROM canvas_projects c JOIN drama_projects p ON p.canvas_project_id=c.id
 CROSS JOIN LATERAL jsonb_array_elements(c.payload_json::jsonb->'nodes') AS node
 WHERE c.deleted_at IS NULL AND p.deleted_at IS NULL
 )
 SELECT json_build_object(
 'type', CASE WHEN kind='group' THEN 'group' WHEN d->'drama'->>'type' IN ('scene','character','prop') THEN d->'drama'->>'type' ELSE 'other' END,
 'label',coalesce(d->>'label',''), 'name',d->'drama'->>'name','look',d->'drama'->>'look')
 FROM nodes;
 ROLLBACK;`;
  const result = spawnSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "postgres",
      "sh",
      "-c",
      'psql -U "$POSTGRES_USER" "$POSTGRES_DB" -qAt -v ON_ERROR_STOP=1',
    ],
    {
      cwd: resolve(import.meta.dir, "../.."),
      input: sql,
      encoding: "utf8",
      maxBuffer: 32 * 1024 * 1024,
    },
  );
  if (result.status !== 0)
    throw new Error("실행 중인 Docker Compose의 PostgreSQL 연결과 읽기 권한을 확인하세요.");
  const rows = result.stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Entry);
  const report = auditLabels(rows);
  process.stdout.write(JSON.stringify(report) + "\n");
  if (!report.checked) process.exitCode = 2;
  else if (report.unresolved) process.exitCode = 1;
}
