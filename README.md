# t3-studio
A personalized T3 Code workspace featuring automatic agent delegation, shared project memory, visual agent tracking, organized conversations, simplified code reviews, and a custom dark interface. Built to reduce cognitive load and accelerate development across Codex, Claude, and Antigravity.

Private source backup for macOS. Choose the folder matching your app version. These are separate builds. Applying the Studio patch to the Agent Lanes release will fail.

## Agent Lanes · T3 Code Beta 0.1.18

The right-hand details panel includes Knowns UI Agent Lanes below Environment/Servers. The patch connects the panel and stylesheet. The src folder supplies the components, styles and supporting libraries. Upstream source is pinned to avoid storing installed binaries or personal data.

From a fresh copy on Apple Silicon with Git, Node 26.15.1, pnpm 12.26.0, Python 3 and macOS command line tools, run the following in order. Stop on any error.

```sh
cd agent-lanes
git clone --depth 1 --branch v0.1.18 https://github.com/pingdotgg/t3code.git lanes
test "$(git -C lanes rev-parse HEAD)" = 54edf6af83e72fefa86c2977afdd762b9075101c
git -C lanes apply ../integration.patch
cp -R src/. lanes/apps/web/src/
cp -n lanes/.env.example lanes/.env
(cd lanes && pnpm --filter @t3tools/web... --filter . install --frozen-lockfile --ignore-scripts)
sh build-lanes.sh
python3 stage-lanes.py
python3 verify-package.py 'staged/T3 Code (Beta).app'
```

Staging requires the matching app in /Applications. It signs a local copy. macOS may request permissions again. Quit T3 and keep a separate backup of the original app before replacing it in Finder with the verified staged copy. Restore the original to roll back. Vendor updates can overwrite this customization. The optional check-lanes.sh runs the web type check. A previous build reported TS2871 in routes.ts.

## Studio · T3 Code Beta 0.1.17

Matte dark theme, violet eye artwork, thread grouping, activity and review controls. Auto adds instructions for delegation and project memory to eligible prompts. Actual execution depends on provider capabilities and permissions. Review auto.js before use. Memory may include project information and should stay private.

With the matching Beta installed in /Applications and no existing ~/Applications/T3 Studio.app, run from a clean copy.

```sh
cd studio
python3 extract.py
python3 build.py
python3 install.py
```

Keep the matching Beta installed for the launcher. The upstream revision is 7d83e0cad934e53da313b1e4e410695d9706669d.

## Other files

- standalone contains the original Agent Lanes prototype. Run npm install and npm run dev inside standalone.
- archive holds design iterations, including a texture from [t3-code-grain-green](https://github.com/GauravBainz/t3-code-grain-green). Keep the artwork private. Third-party rights remain with their owners.
- T3 and Knowns notices are included alongside the integration. Test harnesses may require local browser tooling.
- Chats, project memories, credentials, installed apps and local runtime backups are excluded.
