#!/usr/bin/env bash
set -euo pipefail

ai='claude|anthropic|copilot|codex|openai|chatgpt|gemini|cursor|devin'
pattern="co-authored-by:.*($ai)|generated (with|by).*($ai)|claude-session:|claude\.ai/code|🤖"

if grep -niE "$pattern"; then
  echo "AI watermark found. See AGENTS.md."
  exit 1
fi
echo "No AI watermark."
