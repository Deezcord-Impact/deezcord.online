#!/usr/bin/env bash
set -euo pipefail

mode=${1:-}
api=https://api.cloudflare.com/client/v4
rows=0
failed=0

error() {
  echo "ERROR $1"
  failed=1
}

call() {
  curl -sS --fail-with-body -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$@"
}

add() {
  if jq -e --arg type "$1" --arg name "$2" --arg content "$3" \
    'any(.result[]; .type == $type and (.name | ascii_downcase) == $name and
      (if $type == "CNAME" then .content | ascii_downcase else .content | gsub("\""; "") end) == $content)' \
    <<<"$records" >/dev/null; then
    echo "OK    $1 $2 is already there"
    return
  fi
  echo "ADD   $1 $2 -> $3"
  jq -n --arg type "$1" --arg name "$2" --arg content "$3" \
    '{type: $type, name: $name, content: $content, ttl: 1, proxied: false}' |
    call "$api/zones/$zone/dns_records" --json @- | jq -c '{success, errors}' ||
    {
      error "Cloudflare refused $1 $2"
      return 1
    }
}

if [[ $mode != --check ]]; then
  zone=$(call "$api/zones?name=deezcord.online" | jq -er '.result[0].id') ||
    { echo "Cannot find the deezcord.online zone. Check the Cloudflare token."; exit 1; }
  records=$(call "$api/zones/$zone/dns_records?per_page=1000")
fi

while IFS='|' read -r _ subdomain address txt _; do
  rows=$((rows + 1))
  subdomain=${subdomain//[\` ]/}
  address=${address//[\` ]/}
  address=${address,,}
  address=${address%.}
  txt=${txt//[\` ]/}

  if [[ ! $subdomain =~ ^[a-z0-9-]+\.deezcord\.online$ ]]; then
    error "$subdomain: the subdomain must be <name>.deezcord.online, with only a-z, 0-9 and - in the name."
    continue
  fi

  if [[ $address =~ ^([a-z0-9-]+)\.github\.io(/[a-z0-9._-]+)?$ ]]; then
    address=${BASH_REMATCH[1]}.github.io
    txt_name=_github-pages-challenge-${BASH_REMATCH[1]}.$subdomain
    if [[ -z $txt ]]; then
      echo "WAIT  $subdomain has no TXT value yet"
      continue
    fi
    if [[ ! $txt =~ ^[A-Za-z0-9]+$ ]]; then
      error "$subdomain: the GitHub TXT value can have only letters and numbers."
      continue
    fi
  elif [[ $address =~ ^[a-z0-9-]+\.vercel-dns(-[0-9]+)?\.com$ ]]; then
    txt_name=_vercel.deezcord.online
    if [[ -n $txt && ! $txt =~ ^vc-domain-verify=${subdomain//./\\.},[A-Za-z0-9]+$ ]]; then
      error "$subdomain: the Vercel TXT value must look like vc-domain-verify=$subdomain,<code>."
      continue
    fi
  else
    error "$subdomain: $address is not a github.io address or a Vercel CNAME value such as d1d4fc829fe7bc7c.vercel-dns-017.com."
    continue
  fi

  if [[ $mode == --check ]]; then
    echo "OK    $subdomain"
    continue
  fi
  add CNAME "$subdomain" "$address" || continue
  [[ -z $txt ]] || add TXT "$txt_name" "$txt" || continue
done < <(awk '/^\| Subdomain \|/ {table = 1; getline; next} !/^\|/ {table = 0} table' README.md)

((rows > 0)) || error "Cannot find the friend site table in README.md."
exit "$failed"
