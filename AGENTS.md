# Codex Project Instructions

This repository is a course website for elementary information classes. Work carefully: classroom pages are used live, so a page that looks correct but breaks auth, progress, visibility, or unlock behavior is not acceptable.

## Required Reading

Before implementing or reviewing course pages, read these files:

- `docs/development/dev-sop.md`
- `docs/development/shared-modules.md`
- `docs/development/page-types.md`
- `docs/development/new-page-checklist.md`
- `docs/development/high-risk-changes.md`
- `docs/development/agent-handoff.md`

For new week pages, also read:

- `docs/development/prompt-template.md`

處理一般題庫或考古題轉化時，先讀 `docs/development/quiz-batch-conversion-rules.md` 及同名 JSON 規則索引（2026-11-21 使用者核定）：已定案同類題走程式批次；逐筆資料檢查，共用行為按規則／分支／程式契約指紋沿用代表收據。不要每批重做小樣、逐題跑完整 UI 或例行找 Claude；只有未解來源／答案疑義或高影響新共用契約才集中最小範圍複核。新資料、正式權限與發布關卡仍須核實；試用接受不等於正式 adapter 已接通。

處理考古題來源、轉錄、審查或發布（含其他學校）時，另讀：

- `docs/development/past-exam-playbook.md`：現行製作流程；政策變更時優先於舊案例報告。
- `docs/development/past-exam-job-template.md`：由執行者填寫的任務及證據範本，不是逐題教師簽核關卡。

考古題製作須同步完成解析、學習重點與書商配題的處理／複核紀錄並固定版本；學生線上只讀固定資料，不即時呼叫 AI。缺可靠配題如實標記，不硬配、不冒稱已可練習。正式能力以現有 schema／adapter 為準，不把本機單題 MVP 當通用已上線功能。

## Core Rules

- 考前練功坊的題庫／考古題／解析／參考圖及課本 WebP，先讀 `docs/development/quiz-media-storage-policy.md`：新圖片統一私有 Google Drive＋Cloudflare Worker，不自行新傳／複製至 Supabase 或其他圖床；未接通就列待完成，不能 fallback。儲存例外須有使用者明確授權。音檔、舊檔依該文件分開處理；此規則不授權遷移或刪除既有資料。

- Do not hand-code navigation HTML. Use the grade `navbar.js` files and shared navbar modules.
- Do not bind navbar login, logout, or reset buttons directly in page code. Use `initNavbarAuth()`.
- Do not store student progress in `localStorage`. Use the shared progress modules, usually `initTypingChallenge()`.
- If a typing challenge is needed, use `levelsData` objects with `{ id, ans }`, not `{ id, answer }`.
- If a page has typing challenge progress, verify the `student_progress` write path, not just the visual UI.
- If requirements conflict with existing shared modules or page type contracts, stop and report the conflict before inventing a separate implementation.
- Prefer the newest same-type page as reference, but inspect its modules, auth flow, progress flow, and unlock behavior before copying structure.

## Project Skills And Workflows

- For ChatGPT browser-based image generation, read `skills/chatgpt-image-workflow/SKILL.md` first. This project has an npm wrapper: `npm run chatgpt:image-batch -- --cdp-url http://127.0.0.1:9333 --prompt-file <prompt.txt> ...`.
- For Chinese prompts on Windows, always use UTF-8 prompt files instead of inline PowerShell text.

## 發布與資料庫規則（2026-11-04 起，優先於任何舊文件或舊對話中的發布方式）

`main` 是正式網站與資料庫函式的唯一來源。完整步驟見 `docs/development/dev-sop.md`「發布規則：只從 main 發布」。

- **開始工作**：一律先 `git fetch`，從最新 `origin/main` 開新分支／新 worktree。不要在主工作區 `D:\projects\it-class-tcwu` 直接改檔，也不要沿用舊 worktree 或舊分支繼續發布。
- **進 main**：修改經 PR 合併進 `main`；不可直接 push 到 `main`。
- **只能用發布腳本**：正式發布一律在「從 `origin/main` 建立的乾淨 worktree」執行 `node automation/release-from-main.mjs start --agent <名稱> --changed … --added … --removed …` → `deploy --agent <名稱>` → `promote --agent <名稱>`。不要自己執行 `vercel deploy --prod` 或 `vercel promote`。舊的凍結發布包、功能分支、有未 commit 修改的目錄都會被腳本擋下。
- **一次一個發布**：腳本的發布鎖被別人持有時，停止並問使用者；不得刪除別人的鎖。放棄或失敗用 `abort --agent <名稱>` 釋放自己的鎖。
- **Git 不自動部署**：`vercel.json` 的 `git.deploymentEnabled` 保留 `"main": false`，並以 `"**": false` 關閉所有功能分支（含帶斜線的分支）的自動預覽；不得重新開啟或用失敗預覽當發布依據。PR 與 CLI 發布腳本維持原流程。promote 後把腳本輸出的 `handoffRow` 經 PR 記到 `docs/development/agent-handoff.md` 頂部。
- **同批收據回寫**：使用者指定收據與批次同 PR 時，發布前先經原功能 PR 將固定收據評論連結寫入總帳與交接頂部；收據在開始發布時標記「發布中」，promote 後在同一評論回寫完整 `handoffRow`、正式識別、讀回及收尾結果，不另開只有收據的 PR。已進 main 的固定連結與完整回寫收據視為本批發布登記；發布鎖、乾淨 main 與完整檔案樹比對規則不變。
- **核准與復原（2026-11-22 更新）**：在使用者交辦範圍內，能完整復原且已有可驗證回復方式的操作直接執行，包含私有驗收卷、題庫資料寫入、啟用及資料庫函式變更。影響無法完整復原時，先說明影響並取得核准。以發布鎖、版本比對及交易守衛處理多人並行變更。
- **資料庫函式**：改函式要寫成 `supabase/` 下的 SQL 檔，並依上述可復原原則執行；套用後執行 `node automation/db-schema-snapshot.mjs` 與 `node automation/db-snapshot-check.mjs --live`，通過後把 `supabase/production-snapshot/` 一併 commit。不可單獨重跑 `supabase/quiz-order-fix.sql`（會蓋掉 `quiz_action` 的學習包裝層）。
- **公開 repo**：不 commit 課本 PDF、學生資料、權杖、`*.private.json` 或私有輸出。
- **發布後必做收尾**：正式驗證與發布收據 PR 完成、發布鎖釋放後，依 `docs/development/dev-sop.md`「發布後收尾：證據封存與工作目錄清理」封存並驗證必要證據，再正常移除本次已完成且未使用的 worktree；本項為使用者已授權的常態流程，不需每次重新詢問。未完成、有修改、未合併、鎖定或使用中的目錄保留，不停止他人的服務、不使用 `--force`，並回報實際回收空間與保留原因。純文件 PR 合併後也要收尾，不為文件修改另做網站部署。

## Collaboration With Claude Code

Use `docs/development/agent-handoff.md` as the shared handoff file between Codex, Claude Code, and the user.

When you need to hand work to Claude Code:

1. Update the handoff file with the goal, current state, files touched, blockers, and exact next action.
2. Do not ask Claude Code to infer hidden context from chat history.
3. Include file ownership if both agents may work in the repo.
4. After Claude Code works, read the handoff file and verify with `rg` or direct file inspection before accepting claims.

When receiving work from Claude Code:

1. Verify the actual file contents.
2. Prefer `rg` checks for required symbols, imports, activity keys, and forbidden patterns.
3. Do not rely only on natural-language summaries.

## Git Hygiene

- The worktree may contain unrelated untracked textbooks, images, or generated files. Do not stage or modify them unless the user asks.
- Stage only files that belong to the requested change.
- Never revert user changes without explicit permission.
- Do not amend commits unless explicitly requested.

