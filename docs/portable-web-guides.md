# Verify portable website skills

Use this operator procedure when a personal client supports Markdown instructions. The tool runs offline from the agent-skills Git checkout on Node 24.22 or later. It reads one file from standard input. An installation, authorization and a successful tool call require separate evidence.

## Source inventory

| Selector | Pinned repository | Path |
| --- | --- | --- |
| `theme-tools` | [heymegabyte/theme.tools](https://github.com/heymegabyte/theme.tools/tree/8b9e024fca644e32d469b671a3abbc0fa535efb9) | `apps/web/public/skills/theme-tools/SKILL.md` |
| `json-render-core` | [vercel-labs/json-render 0.24.0](https://github.com/vercel-labs/json-render/tree/35cd3fc05c471f9e1afdc343571fd506dbf1d77c) | `skills/core/SKILL.md` |
| `json-render-react` | [same revision](https://github.com/vercel-labs/json-render/tree/35cd3fc05c471f9e1afdc343571fd506dbf1d77c) | `skills/react/SKILL.md` |

The tool preserves the website guide. It scopes the two renderer names, adds the local validation and consent requirements and omits the core example that calls a separate decision model. Retain upstream attribution and [the Apache 2.0 license](https://github.com/vercel-labs/json-render/blob/35cd3fc05c471f9e1afdc343571fd506dbf1d77c/LICENSE) with the source. These instructions cover private use. Never publish personal uploads as a team plugin.

## Reproduce a guide

Start in this repository with reviewed local clones. Set `THEME_REPO` and `RENDER_REPO` to their paths. Supply the original Git blobs to prevent line-ending conversion. A failure stops the batch. Use a fresh directory for each attempt.

```bash
set -euo pipefail
umask 077
STAGE=$(mktemp -d)
THEME_REV=8b9e024fca644e32d469b671a3abbc0fa535efb9
RENDER_REV=35cd3fc05c471f9e1afdc343571fd506dbf1d77c
stageWebsiteGuide() {
  local NAME=$1 REPOSITORY=$2 BLOB=$3
  mkdir "$STAGE/$NAME"
  git -C "$REPOSITORY" show "$BLOB" |
    node bin/verified-web-skill.ts project "$NAME" >"$STAGE/$NAME/input.part"
  node bin/verified-web-skill.ts verify "$NAME" <"$STAGE/$NAME/input.part"
  mv "$STAGE/$NAME/input.part" "$STAGE/$NAME/SKILL.md"
}
stageWebsiteGuide theme-tools "$THEME_REPO" "$THEME_REV:apps/web/public/skills/theme-tools/SKILL.md"
for KIND in core react
do
  stageWebsiteGuide "json-render-$KIND" "$RENDER_REPO" "$RENDER_REV:skills/$KIND/SKILL.md"
done
```

Both input and output checks use SHA-256. The maximum input size is 32 KiB. A changed revision needs review of the source, modified text and permission consequences before changing either digest. Reject an unexpected match between a generic renderer source and its intended edition.

## Verify the destination

- Inspect the account, existing installations and ownership first. Leave another owner's files and organization controls untouched.
- For [ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) and [Gemini](https://support.google.com/gemini/answer/17094296), use the personal Skills upload with one reviewed Markdown file.
- For [Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude), use Plugins and its upload control. For an archive include just the selected folder and its SKILL.md. Check the extracted file with `verify` before upload.
- Stop at safety rejection, consent, an administrator gate or unclear ownership. Keep each platform's decision. When a save result is unclear, check the refreshed library before doing anything else.
- Reload. Check the installed and authored views, availability and the saved instructions. Verify the exact Markdown when exposed. If the UI splits metadata and instructions, compare each field separately and state any normalization.
- For host clients use approved native locations and the owning provisioner. Run discovery from a fresh process. Confirm a single selection for each name. Verify any workspace overrides in the actual worker separately.

Keep private receipts outside Git. On a mismatch stop expansion, preserve the prior installation and disable only this release if authorized and supported. Do not remove user content, accept a permission change or start a paid run as part of verification.
