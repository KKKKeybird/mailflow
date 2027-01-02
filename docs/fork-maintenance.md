# MailFlow fork maintenance

## Ownership and baseline

Repository: `KKKKeybird/mailflow`; maintained branch: `main`; upstream: `maathimself/mailflow`.
Current upstream baseline: `v4.8.4`. Sender grouping comes from `feat/sender-grouping-performance` at `84be8b0` (including indexed live-query optimizations), not the older grouping branch or design experiments. Other feature branches are not part of this fork's maintained scope.

## Sync policy

Follow ani-rss-openlist's current manual policy. Sync only when the owner requests it, against a selected stable upstream release. Do not schedule polling, automatic sync PRs or automatic merges. Never use GitHub's reset/sync-fork action to overwrite `main`, and never force-push the maintained branch.

Fetch upstream without pushing its tags, create a maintenance branch from the latest fork main, then merge the selected upstream tag using a merge commit. Resolve conflicts by preserving both sender grouping and the upstream feature. Inspect automatically merged code as well as explicit conflicts. Update this baseline, README, benchmark default ref and the CI baseline tag after validation. Open a PR to this fork and merge only after checks pass; retain merge ancestry so later upstream merges can reuse it.

```sh
git remote add upstream https://github.com/maathimself/mailflow.git # once
git fetch origin main
git fetch upstream
git switch -c sync/upstream-vX.Y.Z origin/main
git merge --no-ff vX.Y.Z
```

## Required verification

Use Node 22 and run the CI commands in `.github/workflows/ci.yml`: backend lint, plugin boundary, syntax, tests and production dependency audit; frontend lint, build, tests and production dependency audit. The frontend checks must include sender preferences, sender row-tree navigation, expand/collapse, deletion/undo and conversation controls, alongside upstream list regressions.

Run the actual endpoint validation in `docs/sender-grouping.md` against a dedicated disposable PostgreSQL database. Set `BENCH_BASE_REF` to the selected upstream release, never fork `origin/main`: the baseline must have grouping disabled. Verify full pagination, counts, expanded members, unread/category filters and conversation mode. Preserve SQL account/user isolation and existing request-generation guards.

Run all migrations on an empty database and again on the same database. Both sender indexes use `CREATE INDEX CONCURRENTLY` and require the `-- no-transaction` marker. Migration identity is the complete filename without `.sql`, not the numeric prefix: existing `0063_normalized_sender_index` and `0064_sender_thread_source_index` remain unchanged even when upstream adds different files with the same numeric prefixes. Renaming applied migrations would rerun them. Audit future collisions by full filename and SQL dependencies.

## Publishing

Publishing is separate from syncing and starts only when the owner requests a chosen version. Use **Actions → Release → Run workflow**, select `main`, and enter a fork version such as `v3.9.0-r4`. Alternatively, `./scripts/release.sh v3.9.0-r4` dispatches the same workflow from a clean checkout matching remote main and returns immediately. It does not bump upstream package versions or manually upload files. Pushing an explicitly chosen fork tag also triggers the pipeline.

The Release workflow validates the version and main ancestry, runs the reusable CI workflow, creates the exact tag and a draft release with GitHub-generated notes, then builds versioned backend/frontend images and calls the native app workflow. Tags created with `GITHUB_TOKEN` do not recursively trigger another run. Both images support amd64/arm64. Before publication, Actions verifies both architecture indexes and all six desktop assets, promotes both image `latest` tags, verifies their manifests against the version tags, and publishes the GitHub Release as latest. Releases run serially; version checks reject older versions and published-tag reuse.

A failed build keeps the release as a draft and prevents the publication job from running. Use **Re-run failed jobs** on the same run to resume at its pinned commit; do not create a replacement tag or overwrite a published release. Android is included when the fork's signing secrets exist; when they are absent, the six desktop installers remain required. `Publish Apps` manual dispatch remains available to repair assets for an existing release, but normal releases use the single Release workflow.

The assistant's normal publishing role is to dispatch the requested version and report the workflow link. Actions handles builds, uploads, notes, verification and latest updates; the assistant does not watch or manually manage each release. Investigate failures only when requested. Never push all fetched upstream tags.

Compose, server update checks, Electron/Android update URLs and issue links must continue pointing at this fork after upstream merges. Upstream sponsorship automation is guarded to run only in the upstream repository.

## First integration: v3.9.0

Resolved preferences SQL parameter conflicts while retaining both `autoOpenReplyDrafts` and `groupedSenders`; retained both sets of list-render regressions. Added missing nontransactional markers to sender index migrations. Updated benchmark baseline to `v3.9.0`, release/deployment namespaces and native updater URLs for independent fork maintenance.


## Validation record (2026-10-10)

Node 22.23.3 and PostgreSQL 16: backend lint, plugin boundary and syntax checks passed; 2,396 backend tests passed (the upstream suite's 15 optional tests skipped). The preference-conflict regression passed separately with all 16 preferences tests. Frontend lint and production build passed; all 2,775 frontend tests passed, including sender expansion, list navigation, delete/undo, upstream move-picker and reply-draft regressions. Production dependency audits passed the repository's high-severity threshold; existing moderate advisories remain upstream dependencies.

All 67 migrations applied successfully on an empty database, and a second migration run reported the schema up to date. The real mail-list endpoint validation passed with 84,000 fixture messages: flat/threaded views, unread/category combinations, complete paging and sender expansion, NULL-date heads, absent selected senders and the grouping-off baseline. Benchmark fixtures now include upstream's thread references and last-seen columns.

If a release fails because its workflow needs a fix, merge the workflow fix on main and dispatch the same unpublished version again. Release resolves an existing draft to its original tag commit and validates/builds that exact commit with the repaired workflow. It does not move the tag. Without a draft, a tag pointing to another commit is rejected; published releases are never overwritten. The draft discovery and desktop setup jobs need contents: write because GitHub hides drafts from read-only tokens.

Manual Publish Apps repairs preserve whether the existing release is a draft; attaching assets must not publish an unfinished draft.

## Integration: v4.0.1 (2026-10-16)

Merged the selected upstream tag with ancestry preserved. Preference updates retain both sender grouping fields and upstream's `afterRemove` / `darkEmailBodies`; account updates retain both the new icon and mailbox proxy settings. List selection and removal use upstream's deep-link cleanup and after-remove preference while retaining sender row identities. The app-language date formatter keeps the fork's zero-hour midnight display. Android retains the fork's browser chooser and updater URL alongside upstream's local setup page and host-switch fixes.

The live endpoint baseline and CI now use `v4.0.1`. Baseline modules resolve their relative imports against the backend source tree; the disposable fixture includes the flags, folder-role metadata and account mappings required by upstream's draft-aware conversation counts. All 72 migrations applied on an empty PostgreSQL 16 database and a second run made no changes. Production dependency audits meet the high-severity threshold; existing moderate upstream dependency advisories remain.

## Integration: v4.0.2 (2026-10-19)

Merged the stable upstream tag with ancestry preserved. Android OIDC login/logout uses upstream's embedded provider window while ordinary external web links retain the fork's complete browser picker, including Edge. The merged mail paths retain proxy-side target DNS, certificate-verified Gmail proxy recovery, sender identities and account isolation, and scoped read-only-by-default MCP tokens. Upstream's CardDAV merge fixes, conversation attachments, reading-pane refitting, Gmail Sent deduplication and OAuth relinking are included.

The live endpoint benchmark and CI baseline now use `v4.0.2`. No migration was renamed or added by this integration. All 72 migrations applied on a fresh PostgreSQL 16 database and the second run reported the schema up to date. Proxy documentation now matches the existing implementation: mailbox domains are passed to the proxy for resolution. Production dependency audits pass `--audit-level=high`; moderate upstream dependency advisories remain.


## Integration: v4.0.4 (2026-10-22)

Merged stable v4.0.4 with ancestry preserved, including v4.0.3. Retained sender identity grouping, its separate list and shared 160px swipe limit, the borderless mark-all-read toolbar button, pending spam-move guards, model-first spam decisions, complete proxy account context and scoped MCP access. Upstream image repair and per-user AI access are integrated alongside these features.

Upstream migrations `0067_users_ai_enabled` and `0068_split_same_sender_subject_threads` keep their full filenames; existing fork migrations with the same number prefixes are unchanged. Conversation splitting changes thread membership for unrelated same-subject receipts/alerts, independently of the opt-in sender grouping preference. Existing cached image bodies may be fetched once again when opened. The endpoint benchmark and CI baseline use v4.0.4. Database-backed regression tests also cover the upstream split and AI-access migrations. Android validation now also runs when frontend package metadata changes.

Validation for this integration used Node 22 and an isolated PostgreSQL 16 instance: all 74 migrations applied to an empty database and reran without changes; an existing 72-migration fork schema applied only the two new upstream migrations and reran without changes. All 610 selected backend and real-database regression tests passed, as did the 84,000-message endpoint comparison against v4.0.4 with the additional identity, alias and account-isolation fixtures. Backend lint, plugin boundary, syntax, frontend lint and production build passed. The complete frontend suite passed all 3,427 tests locally; the backend CI suite passed 3,027 tests, with database-only cases also exercised in the PostgreSQL job. Production dependency audits passed the high-severity threshold; existing moderate upstream advisories remain.


## Integration: v4.0.5 (2026-10-24)

Merged the stable upstream tag with ancestry preserved. Account creation retains proxy fields alongside upstream's OAuth-owned server/token restrictions; reconnect passes the full account to the engine. The new provider chooser and admin Email providers settings coexist with the MCP Apps settings, proxy connection tests and Android browser chooser. GTD move-picker sections and inbox indicators coexist with sender grouping, shared swipe limits and the borderless mark-all-read control. The model-first spam policy and pending move guards remain intact.

Keep the complete names of new `0069_email_accounts_oauth_client` and `0070_email_accounts_sync_error_code` migrations, alongside the existing `0069_mcp_tokens`. The upstream baseline for live endpoint checks is v4.0.5. Database regressions include route, service and utility PostgreSQL tests. Dependency updates retain the MCP SDK and the IMAP proxy postinstall patch. For a custom reverse proxy, allow at least 60 seconds for `/oauth/` requests as documented upstream.

Local validation: all 76 migrations applied on an empty PostgreSQL 16 database and repeated without changes; 64 database-backed regression tests and the 84,000-message endpoint comparison against v4.0.5 passed. The complete backend suite passed 3,300 tests before the final dependency refresh. Selected frontend interaction and locale tests passed 2,005 tests; an additional signed-in account proxy render regression also passed. Fix the MCP SDK's compatible transitive `body-parser` and `fast-uri` resolutions beyond upstream's dependency updates: the backend production audit then reports no vulnerabilities. The frontend audit passes the high-severity threshold with moderate React Router advisories; avoid a forced major router upgrade in this integration.


## Integration: v4.1.0 (2026-10-28)

Merged the stable v4.1.0 tag with ancestry preserved. Scheduled send and the Scheduled view use upstream's encrypted queue, edit holds, shutdown handling and at-most-once delivery safeguards. Ordinary and MCP sends share the extracted outgoing-mail pipeline; SMTP continues to use the account proxy with remote target DNS, while retaining upstream's MAIL FROM retry boundary and permanent policy-refusal classification.

Account edits use the shared ownership lookup with the full account for proxy validation. MCP account/message lookups also use the shared helpers while independently enforcing each token's mailbox scope, enabled accounts, live messages and send permission. Sender grouping retains identity, aliases, account isolation, row navigation, complete action snapshots and shared swipe limits/animations. The mark-all-read toolbar control remains borderless and icon only. Upstream's ordered read-state guards compose with the pending spam-move guard, and the store keeps sender-thread aggregate updates alongside upstream's unread-count updates. Retain the model-first spam policy, browser picker, brand avatars and midnight formatting.

The benchmark and CI baseline are v4.1.0. Migration `0071_scheduled_messages` keeps its full filename; no existing migration is renamed. Compose includes upstream's OAuth environment forwarding and 30-second shutdown grace period, with the fork image addresses retained. Before downgrading to 4.0.x, handle all queued scheduled messages and follow upstream's scheduled-table downgrade instructions; the old version cannot deliver the queue.


## Integration: v4.1.1 (2026-10-31)

Merged stable v4.1.1 with ancestry preserved. Reply with AI uses upstream's writing-and-summary permission gate, conversation context bounds and explicit draft application. Replies to sent mail keep the original recipients and Cc, including the physical reply sender fields in threaded list results; grouping hydrates through that same list query. Hidden-folder counts and rename/delete handling follow upstream.

The unread-count window now follows the most recent mutation and includes the undo delay where applicable. Conflict resolution retains the pending spam-move guard and sender row removal metadata while adding upstream's undoable count options. Whole-group actions already adjust counts only after server-confirmed batches, so they keep their existing timing. Proxy-side DNS, full account context, model-first anti-spam, MCP scope checks, shared swipe limits/animations, the icon-only borderless mark-all-read control and Android browser selection remain intact.

README, benchmark and CI baseline use v4.1.1. No migration was added or renamed; the existing 77 migrations still apply on an empty PostgreSQL 16 database and repeat without changes. Both production audits pass the high-severity threshold; moderate archiver/glob/minimatch and React Router advisories remain and are not force-upgraded across major versions in this integration.


## Integration: v4.1.2 and spam notifications (2026-11-02)

Merged stable v4.1.2 with ancestry preserved. Retain upstream's targeted folder-count refresh, scheduled-send Message-ID recovery, sent-attachment healing, composer file drops, common-word search and newest-message conversation behavior. The pane combines `rowOwnMessage` with the fork's sender row navigation and explicit per-message action metadata. Keep migration `0072_messages_has_attachments_heal` under its original filename; earlier fork migrations are unchanged. Baseline README, benchmark and CI use v4.1.2.

Fix spam alerts racing asynchronous classification: live inbox alert selection waits for the durable verdict callback before rules and notification filtering, while IMAP moves stay asynchronous. A final scoped database check filters verdicts, manual intent, junk flags and spam folders; Notify rules cannot bypass this suppression. Both WebSocket alert fields and Web Push share the filtered candidates, with list refreshes preserved. Existing proxy account context, model-first scoring, MCP account/token scope, sender identities/aliases/paging/swipe behavior, borderless icon-only mark-all-read and Android browser selection remain intact. The fixed-clock date test from PR28 remains in place.


## Integration: v4.2.0 (2026-11-04)

Merged stable v4.2.0 with ancestry preserved: per-folder orders and starred-on-top, List first layout, category totals, drafts counts, transactional account ordering and SSO ownership/audit fixes. Account INSERT retains all proxy columns and appends the computed next account position without shifting proxy bindings; preferences retain grouped senders, aliases/labels, after-remove and dark bodies alongside listSort at parameter 51.

Grouping participates in the new folder orders before pagination. The default newest-first path keeps its existing indexed candidate queries. Other orders sort the complete scoped candidate-key set, then hydrate only the page. A group keeps its latest preview; sender sorting uses its alias or canonical name/address, subject sorting uses the preview's normalized subject, and starred-on-top includes a group when a matching member is starred. These non-default orders can scan/sort the folder and are more expensive than the default optimized path. Group member lists inherit the folder's order; account/category/unread scope and manual mappings still apply.

Undo records the originating folder, search, sort and sender-list context, then restores sender caches/counts only in that context and the folder order. Single-view browser history covers mobile and desktop List first while retaining the sender-list layer. The spam notification verdict gate from v4.1.2, proxy DNS/TLS, model-first policy, MCP permissions, avatars, icon-only borderless mark-all-read and shared swipe limits/animations remain intact.

Keep new migration `0073_email_accounts_sort_order_renumber` under its full filename; no earlier fork migration is renamed. Empty PostgreSQL 16 startup applies all 79 migrations and repeats without changes. README, endpoint benchmark and CI use v4.2.0. Production audits meet the high threshold with existing moderate dependency advisories.


## Integration: v4.3.0 (2026-11-05)

Merged stable v4.3.0 with ancestry preserved: personal API tokens, fresh authentication for token creation and SSO linking, Gmail provider message IDs, draft attachments and desktop printing. Keep migrations `0074_api_tokens.sql` and `0075_gmail_provider_msgid.sql` under their complete filenames. The baseline for README, CI and the real endpoint benchmark is v4.3.0. An empty PostgreSQL 16 database applies all 81 migrations and repeats without changes.

The upstream REST API authentication chain coexists with the separately authenticated fork MCP endpoint, mounted first and parsing its bounded JSON body only after bearer validation. REST API tokens receive upstream's restricted account projection; browser account settings retain proxy fields. Sender grouping and sorting, aliases, account isolation, shared swipe behavior, icon-only mark-all-read, proxy DNS/TLS, model-first spam and the spam notification verdict gate remain in place.

Bounded idle-expiring caches address retained spam vocabularies, image URL slices retaining complete HTML strings, and avatar buffers. Concurrent cold model loads are deduplicated with invalidation protection. See [memory investigation](memory-investigation.md) for the isolated backend-image reproduction, measured results and production limits. Production audits pass the high threshold; moderate upstream advisories remain.


## Integration: v4.3.1 (2026-11-07)

Merged stable v4.3.1 with ancestry preserved. Includes complete older-message flag scans and unread repair, Gmail label-copy read propagation, bounded sync teardown, live account refresh, carried state for moves without destination UIDs, draft/scheduled-send/snooze fixes and notification read/archive actions. No new migrations: all 81 existing files keep their names and apply to an empty PostgreSQL 16 database, then rerun unchanged. README, benchmark and CI use v4.3.1.

Retain the fork's common sender/ordinary swipe component and limits instead of reintroducing upstream's inline swipe implementation. The toolbar keeps its borderless icon-only mark-all-read control. Spam undo combines upstream's held-action flush/cancellation with pending spam-move guards; delayed spam verdicts still gate every notification channel before the new notification action payload is built. Sender identities, aliases, account-scoped pagination/sorting, proxy target DNS/TLS, MCP permissions and bounded large caches remain in place.

This release also includes PR33: proxied Gmail staleness probes atomically borrow only usable idle pooled sessions. Empty/busy pools skip the probe without growth or queueing; failed refreshes/probes evict their session without a replacement login. Direct Gmail fresh probes and Yahoo's existing secondary-pool behavior are retained. This mitigates extra handshakes during the owner's observed post-CONNECT TLS failures; it does not repair or certify the external proxy exit path. No production NAS or proxy configuration is changed by this integration. Production audits meet the high threshold, with moderate upstream advisories remaining.


## Integration: v4.4.0 (2026-11-13)

Merged stable v4.4.0 with ancestry preserved, including strict second-factor enforcement, SSO MFA and recovery-email confirmation. Sessions and ephemeral keys move to PostgreSQL, with migrations `0076_sessions_and_kv_store` and `0077_oidc_idp_enforces_mfa` retaining their complete filenames. Empty PostgreSQL 16 startup applies all 83 migrations and reruns unchanged; a previous 81-migration fork schema applies only the two new files and reruns unchanged.

The Docker frontend now runs Caddy. Keep upstream's TLS modes, legacy `NGINX_TLS`/certificate compatibility, proxy forwarding and backend security-header precedence. The old nginx config is removed, rather than mounted into a server that does not read it. Compose images and actionable README download/clone links point to this fork. See [upgrade notes](upgrading-v4.4.0.md) before replacing a deployment: existing logins end once, old standalone HTTPS/Redis containers become obsolete, and TLS/proxy settings must match the new Compose layout. Caddy does not impose the old short API response wait; external proxies still need at least 120 seconds.

Retain scoped MCP bearer authentication before the ordinary session chain, sender grouping/alias/navigation/sort/page isolation, common swipe limits/animation, icon-only borderless all-read, proxy-side target DNS and Gmail idle-only staleness probes, model-first spam decisions and the durable notification verdict gate. Mobile selection's spam menu acts through the fork's row/guard helpers and upstream's per-account unread deltas. Responsive toolbar/menu sizing also preserves the additional all-read control and sender actions. Large-cache memory fixes remain intact.

The proxy route test now allows PostgreSQL limiter-key access while asserting no mailbox state access or reconnect. Two settings render-test translation stubs retain a stable translator identity, matching react-i18next, so the new recovery-status effect does not loop in tests. Production dependency audits meet the high threshold; low/moderate advisories remain. README, endpoint benchmark and CI baseline use v4.4.0.

## Integration: v4.5.0 (2026-11-20)

Merged stable v4.5.0 with ancestry preserved. Inbox refresh and page fallback carry sender grouping through each request. Tags appear on ordinary mail and conversation rows, including rows inside a sender group. Sender cards continue to represent the group as a whole. The existing action resolver keeps those cards out of message-level selection.

Gmail full-text search uses the existing account connection pool, proxy routing and TLS policy. MCP searches continue to use the local index with token-scoped mailbox access. Web Push and outgoing webhooks share the candidates that remain after spam verdicts, move intent and notification rules are applied. The browser session lifetime setting uses PostgreSQL-backed sessions and leaves independent MCP bearer authorization in place.

Keep migrations `0078_notification_webhooks`, `0079_tags`, `0080_message_search` and `0081_inbox_rule_label_failures` under their full names. The fork's concurrent sender indexes retain their existing identities and transaction markers. The endpoint benchmark and CI use v4.5.0. The fork retains Caddy and its image and app update endpoints.

## Integration: v4.5.1 (2026-11-21)

Merged v4.5.1 with ancestry preserved. Direct Gmail uses a pool of two and Zoho uses a pool of one. The upstream one-off login for nested work holding a full pool coexists with the fork's foreground queue priority. Proxied Gmail staleness probes still lease an idle connection atomically and skip a busy or empty pool. Proxy folder-status work still releases its lease between folders.

Web Push prompts open tabs to check the WebSocket, and folder drops restrict moves to the target account. No migrations were added or renamed. The endpoint benchmark and CI use v4.5.1.

## Integration: v4.5.2 (2026-12-01)

Merged v4.5.2 with ancestry preserved. Draft autosave preferences coexist with the fork's sender grouping, aliases and labels. Conversation rows deduplicate within their list and retain the original listed representative on Undo. Sender groups keep their own row identity, scoped caches and Undo location. Both inbox and sender detail follow the shared Undo bar placement.

Includes the upstream mailbox count and draft fixes. No migration files changed. The real list benchmark and CI use v4.5.2.

## Integration: v4.5.3 (2026-12-07)

Merged v4.5.3 with ancestry preserved. IMAP pool acquisition prunes dead idle clients before an idle-only Gmail probe can borrow one. The probe still skips pool growth and queueing. The upstream namespace repair and provider limits coexist with proxy target DNS and TLS validation.

The Undo Send preference has its own SQL parameter alongside the fork's grouping preferences. Ordinary moves use upstream's folder-scoped removal guards. Spam moves retain the fork's account-and-folder-scoped guard until the server answers, and sender members keep their action metadata. Includes upstream unread-search, unsubscribe and account settings changes. No migration files changed. The real list benchmark and CI use v4.5.3.

## Integration: v4.6.0 (2026-12-15)

Merged v4.6.0 with ancestry preserved. The fork's sender grouping and proxy settings coexist with unified Sent, Drafts and Archive, per-account notification settings and the new move and spam shortcuts. Account notification preferences also pass through the fork's spam alert gate. The mobile Snooze action uses the shared swipe renderer.

Upstream migrations `0082_notification_webhook_link` and `0083_email_accounts_notifications_enabled` retain their complete filenames. The sender-grouping benchmark and CI use v4.6.0.

## Integration: v4.6.1 (2026-12-15)

Merged v4.6.1 with upstream ancestry. This patch caps oversized mail headers, keeps mail moved by dragging hidden during Undo, removes discarded drafts immediately, and avoids reissuing partially cleared iOS notifications. No migrations changed. The sender-grouping benchmark and CI use v4.6.1.

## Integration: v4.7.0

Merged the stable tag with both histories preserved. Upstream pools folder-count sessions and replaces connections nearing token expiry. The fork retains short per-folder proxy leases, early INBOX count updates and idle-only Gmail probes. Purelymail uses a fresh connection for folder counts. Slow image retries retain the bounded cache for image references.

The sender row tree continues to drive the list, including the new touch gestures and conversation star actions. Keep migration `0084_email_accounts_sieve` under its full filename. The sender-grouping benchmark and CI use v4.7.0.

## Integration: v4.8.0

Keep the sender row tree and pass the row context when removing a snoozed conversation. Thread avatars support desktop selection. First-sync UID filtering runs after spam and rule filtering so push and webhook notifications share the same eligible messages. Gmail IMAP direct fallback remains opt-in.

The v4.8.0 benchmark and CI use the upstream tag. Migrations `0085_folders_notify_from_uid` and `0086_snoozed_messages_group` bring the total from 90 to 92. Android CI compiles and tests both distribution flavors. The signed GitHub APK keeps the fork updater. Both GitHub and Play bundles use the existing release signing configuration.

## Integration: v4.8.1

This security release restricts first-time SSO matching to confirmed usernames. Keep migration `0087_users_username_confirmed` under its full name (92 to 93 migrations). Review the [upstream SSO upgrade guidance](https://github.com/maathimself/mailflow/releases/tag/v4.8.1) before enabling username-based matching. The list benchmark and CI use v4.8.1.

Android and Electron notification opens now retain the selected message in the same deep-link cache used by the web app. Folder navigation clears the old cache first. A refreshed page may omit the selected message due to sender grouping, threading or filters. The reader must remain open without inserting an extra row into that page.

## Integration: v4.8.2

Keep migration `0088_inbox_rule_forwards_identity` under its full filename (93 to 94 migrations). It backfills forwarding history for messages still stored at upgrade time. After restoring a pre-4.8.2 backup, review automatic forwards before running rules again. Previously scheduled forwards may still contain Bcc headers in attached messages. Cancel and recreate those sends if needed.

Web and authorized MCP sends share the same handler and retain the idempotency key after an unconfirmed delivery. Known contacts now contribute to rule scoring, with the fork's model-first decision and move safeguards unchanged. An empty IMAP fetch retries the structure on the same connection. The benchmark and CI use the v4.8.2 upstream tag.

## Integration: v4.8.4

Includes the v4.8.3 mail display and folder-emptying fixes. Keep migration `0089_message_search_fts_index` under its original filename (94 to 95 migrations). The list benchmark and CI use v4.8.4. Both lockfile root versions follow the package manifests.

Password reset links use System Email exclusively. Account edits retain the proxy settings and require re-entering credentials when switching mail servers. The account list exposes separate SMTP and proxy password presence flags. Image reference lookups use the upstream stored-HTML cleanup and the fork's bounded cache.

A missing non-INBOX folder on a usable connection does not delay other checks. Shared connections back off on other failures. Proxy accounts leasing a connection per folder keep the normal interval after a successful INBOX observation. Undoable moves retain the selected sender row context, and native notification opens continue to use the independent reading cache.
