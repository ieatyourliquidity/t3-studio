# T3 Studio

Private macOS customization for **T3 Code Beta 0.1.18** on Apple Silicon. One frontend combines Studio’s dark theme, thread groups, Review, Quality Loop, Breakthrough and Agent Lanes. The signed T3 app stays intact.

## Using Studio

- **Auto** starts with Quality Loop on Standard. Ordinary requests stay solo. Review offers Quick, Standard, Pro and Deep. Standard aims for 9.3/10 with one optional reviewer and two correction rounds. Scores and worker counts come from agent reports. These instructions cannot enforce a token cap.
- **Review → Breakthrough** starts only on explicit activation in a saved, idle thread. Enter a measurable objective. Focused allows 3 generations, Aggressive 8 and Frontier 12 per renewable batch. Worker guidance is 2, 5 or 8 per generation. Runs can consume substantial provider quota.
- **Background** is preselected in Breakthrough. Install the optional runner or uncheck it for an open-thread run. Background generations use fresh T3 sessions with checkpoint summaries. Keep the Mac awake and signed in. Pause stops future turns. Use T3 Stop for work in progress. An uncertain dispatch waits for inspection to avoid duplicate charges.
- **Agent Lanes** shows reported activity, approvals and results. Quiet means ten minutes without an update. An acknowledged return followed by a new dispatch identifies a lead-mediated sequence. It does not prove two workers directly shared information.

## Rebuild

Use Git, Node 26.15.1, pnpm 12.26.0, Python 3.12 and macOS command line tools. Start at the repository root. The upstream revision and compiled anchors are version-specific. Stop on any failure.

```sh
set -e
git clone --depth 1 --branch v0.1.18 https://github.com/pingdotgg/t3code.git agent-lanes/lanes
test "$(git -C agent-lanes/lanes rev-parse HEAD)" = 54edf6af83e72fefa86c2977afdd762b9075101c
git -C agent-lanes/lanes apply ../integration.patch
cp -R agent-lanes/src/. agent-lanes/lanes/apps/web/src/
cp -n agent-lanes/lanes/.env.example agent-lanes/lanes/.env
(cd agent-lanes/lanes && pnpm --filter @t3tools/web... --filter . install --frozen-lockfile --ignore-scripts)
(cd agent-lanes && sh build-lanes.sh)
python3 studio/patch.py agent-lanes/lanes/apps/web/dist dist
python3 tests/check.py
```

Use a fresh output directory. Tests use T3’s local Chrome headless shell or the executable specified by CHROME_HEADLESS_SHELL. The suite covers the reader, recovery, Quality Loop and simulated provider dispatch. It spends no model quota. Live provider execution, shutdown recovery and a fresh dependency build require separate testing. The optional upstream type check in agent-lanes/check-lanes.sh previously reported TS2871 in routes.ts.

## Install on a clean profile

Launch the matching T3 app once, then quit it. Review install.py first. It saves the previous desktop settings and refuses to replace an existing frontend or worker. Run only the components you want.

```sh
python3 install.py ui
python3 install.py skills
```

The skills component adds desk-check, desk-delta, desk-loop, desk-relay, desk-review and desk-x to Codex. The X helper runs offline by default. Fetching explicitly sends a public status ID to FxTwitter.

For optional background operation, verify the service version before installing the user LaunchAgent.

```sh
~/.t3/bin/t3 service install
~/.t3/bin/t3 service status
python3 install.py background
```

The worker listens only on 127.0.0.1 port 49382, reads local T3 projections, and uses the 0.1.18 T3 CLI for subsequent turns. It stores objectives and checkpoints under ~/.t3/research-desk/background. Keep that folder, browser storage, project memory and exported checkpoints private. Do not put secrets in objectives. Protect access to the local user account.

## Rollback

Pause hunts, stop active turns and quit Studio. To unload the optional worker run the following command, then move its plist out of LaunchAgents to prevent startup on login.

```sh
launchctl bootout "gui/$(id -u)" "$HOME/Library/LaunchAgents/local.t3studio.breakthrough.plist"
```

Restore the previous customFrontend setting from the saved desktop-settings.json, preserving newer unrelated settings. Keep the checkpoint database. The native T3 service is separate and may be used by other workflows.

## Maintenance

The patch checks unique anchors and fails on mismatched assets. Revalidate them before upgrading T3. Older builds, standalone demos and design iterations remain in Git history. Keep artwork private. Third-party rights remain with their owners. See agent-lanes/T3-LICENSE and agent-lanes/src/lib/knowns/icons/LICENSES.md.
