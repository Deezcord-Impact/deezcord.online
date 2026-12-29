#!/usr/bin/env bash
set -euo pipefail

fail() {
  echo "$1"
  exit 1
}

[[ $NAME =~ ^[a-z0-9-]+$ ]] || fail "The subdomain name can have only a-z, 0-9 and -."
[[ $USERNAME =~ ^[A-Za-z0-9-]+$ ]] || fail "The GitHub username is not valid."
[[ $TXT_VALUE =~ ^[A-Za-z0-9]+$ ]] || fail "The TXT value can have only letters and numbers."
grep -qiF "| \`$NAME.deezcord.online\` | \`$USERNAME.github.io\` |" README.md ||
  fail "$NAME.deezcord.online for $USERNAME.github.io is not in the README table."

api=https://api.cloudflare.com/client/v4

call() {
  curl -sS --fail-with-body -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$@"
}

add() {
  echo "Add $1 $2"
  jq -n --arg type "$1" --arg name "$2" --arg content "$3" \
    '{type: $type, name: $name, content: $content, ttl: 1, proxied: false}' |
    call "$api/zones/$zone/dns_records" --json @- | jq '{success, errors}'
}

zone=$(call "$api/zones?name=deezcord.online" | jq -er '.result[0].id') ||
  fail "Cannot find the deezcord.online zone. Check the Cloudflare token."
add CNAME "$NAME.deezcord.online" "$USERNAME.github.io"
add TXT "_github-pages-challenge-$USERNAME.$NAME.deezcord.online" "$TXT_VALUE"
