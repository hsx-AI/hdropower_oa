# 水电OA通知单开发

- 当前正式实现范围为backend通知单API、MySQL同步、src/views/Notices.vue和NoticeDetail.vue，其余业务仍是演示。
- X5源查询实现在 backend/x5/，不依赖旁边的 X5_get 目录；真实源请求只能由小时worker或用户在内网显式运行，测试不得调用源系统。
- 凭据和请求模板只从 X5_CONFIG_PATH、X5_REQUEST_PATH 指向的私密文件读取，不提交、不打印。只用随机临时数据库做自动测试，不清空现有数据库。
- 同步必须保留源权限/派发部门条件，按月、唯一主键、事务批量更新，不能用一次缺失删除已有记录。平台跟踪数据不可被源同步覆盖。
- X5时间样本带Z但表示网页墙上时间，禁止擅自加8小时；系统操作日志使用UTC。
- 用户已确认测试阶段结束，授权正式爬虫、FastAPI、MySQL、小时同步、搜索与基础跟踪。旧X5测试阶段限制不阻止本次正式开发。
- 验证：npm run build；独立MySQL上设置TEST_MYSQL_URL，python -m pytest backend/tests -q。实际三年数据数量完整性仍需内网验收。

<!-- ASTRYX:START -->
Astryx v0.7.13 · 174 components
CLI: run every command as `pnpm exec astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx template <Block>` for parts it lacks; `astryx component <Name>` to read props before using one.
Changing an existing page? Keep it: skip step 2 and add blocks/components inside its sections.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- Palettes and custom colors go through the theme, never :root overrides. Run `astryx theme add <slug>` to import; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
<!-- ASTRYX:END -->
