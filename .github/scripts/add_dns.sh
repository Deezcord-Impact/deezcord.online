#!/usr/bin/env bash
set -euo pipefail

fail() {
  echo "$1"
  exit 1
}

[[ $NAME =~ ^[a-z0-9-]+$ ]] || fail "The subdomain name can have only a-z, 0-9 and -."
target=$(grep -F "| \`$NAME.deezcord.online\` |" README.md | cut -d '`' -f 4) ||
  fail "$NAME.deezcord.online is not in the README table."
target=${target%.}

if [[ $target =~ ^([A-Za-z0-9-]+)\.github\.io(/[A-Za-z0-9._-]+)?$ ]]; then
  username=${BASH_REMATCH[1]}
  target=$username.github.io
  txt_name=_github-pages-challenge-$username.$NAME.deezcord.online
  [[ $TXT_VALUE =~ ^[A-Za-z0-9]+$ ]] || fail "GitHub Pages needs a TXT value with only letters and numbers."
elif [[ $target =~ ^[a-z0-9-]+\.vercel-dns(-[0-9]+)?\.com$ ]]; then
  txt_name=_vercel.deezcord.online
  [[ -z $TXT_VALUE || $TXT_VALUE =~ ^vc-domain-verify=$NAME\.deezcord\.online,[A-Za-z0-9]+$ ]] ||
    fail "The Vercel TXT value must look like vc-domain-verify=$NAME.deezcord.online,<code>."
else
  fail "The address in the README table is not a GitHub Pages or Vercel address: $target"
fi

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
add CNAME "$NAME.deezcord.online" "$target"
[[ -z $TXT_VALUE ]] || add TXT "$txt_name" "$TXT_VALUE"
