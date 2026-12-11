#!/bin/bash
# Installs the third-party design and testing skills Henry chose for Claude Code
# cloud sessions, pinned to reviewed commits. Vetted 2026-12-11: no hidden text,
# no instructions to bypass the user, no credential handling. Impeccable's own CLI
# (it downloads a binary and can write settings hooks) is not run by this script.
# To update a pin: review the new commit's SKILL.md and scripts, then change the SHA.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

dest="$HOME/.claude/skills"
mkdir -p "$dest"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# name | repo | commit | path inside the repo (a skill folder, or a folder of skill folders)
skills=(
  "taste-skill|Leonxlnx/taste-skill|952435f|skills/taste-skill"
  "tastemaker|codeswithroh/tastemaker|e94338d|skills/tastemaker"
  "ui-ux-pro-max|nextlevelbuilder/ui-ux-pro-max-skill|95b29e8|.claude/skills/ui-ux-pro-max"
  "impeccable|pbakaus/impeccable|bc91dce|.claude/skills/impeccable"
  "playwright-skill|lackeyjb/playwright-skill|dd47a6a|skills/playwright-skill"
  "webapp-testing|anthropics/skills|c82f95b|skills/webapp-testing"
  "@motion-graphics|charlie947/motion-graphics-skills|229022e|skills"
)

for entry in "${skills[@]}"; do
  IFS='|' read -r name repo sha path <<<"$entry"
  marker="$dest/.pin-$(echo "$repo" | tr '/' '_')-$sha"
  [ -e "$marker" ] && continue
  dir="$tmp/$(echo "$repo" | tr '/' '_')"
  if [ ! -d "$dir" ]; then
    git clone -q --filter=blob:none --no-checkout "https://github.com/$repo" "$dir"
    git -C "$dir" sparse-checkout set --no-cone "/$path/"
    git -C "$dir" checkout -q "$sha"
  fi
  if [[ "$name" == @* ]]; then
    for s in "$dir/$path"/*/; do
      [ -f "$s/SKILL.md" ] || continue
      rm -rf "$dest/$(basename "$s")"
      cp -R "$s" "$dest/"
    done
  else
    rm -rf "${dest:?}/$name"
    cp -R "$dir/$path" "$dest/$name"
  fi
  touch "$marker"
done
