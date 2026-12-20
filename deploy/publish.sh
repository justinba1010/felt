#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export AWS_PAGER=
domain=blackjack.jbaum.dev
stack=blackjack-jbaum-dev
region=us-east-1

# CloudFront requires its ACM certificate to be in us-east-1.
aws sts get-caller-identity --region "$region" --cli-connect-timeout 5 --cli-read-timeout 8 >/dev/null
zone=${1:-}
if [[ -z "$zone" ]]; then
  zones=$(aws route53 list-hosted-zones-by-name --dns-name jbaum.dev \
    --query 'HostedZones[?Name==`jbaum.dev.` && Config.PrivateZone==`false`].Id' --output text)
  read -r -a matches <<< "$zones"
  if (( ${#matches[@]} != 1 )) || [[ ${matches[0]} == None ]]; then
    printf '%s\n' 'Pass the ID of the authoritative public jbaum.dev Route 53 hosted zone.' >&2
    exit 1
  fi
  zone=${matches[0]}
fi
zone=${zone##*/}
if [[ ! "$zone" =~ ^Z[A-Z0-9]+$ ]]; then
  printf '%s\n' 'Expected a Route 53 hosted-zone ID.' >&2
  exit 1
fi

build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
npm run build -- --outDir "$build_dir"

aws cloudformation deploy --region "$region" --stack-name "$stack" \
  --template-file deploy/blackjack.yml --parameter-overrides "HostedZoneId=$zone" \
  --no-fail-on-empty-changeset
distribution=$(aws cloudformation describe-stacks --region "$region" --stack-name "$stack" \
  --query 'Stacks[0].Outputs[?OutputKey==`DistributionId`].OutputValue | [0]' --output text)
account=$(aws sts get-caller-identity --region "$region" --query Account --output text)

# Upload hashed assets first so every published HTML version has its dependencies.
aws s3 cp "$build_dir/assets/" "s3://$domain/assets/" --recursive --region "$region" \
  --cache-control 'public,max-age=31536000,immutable' --only-show-errors
aws s3api put-object --region "$region" --bucket "$domain" --expected-bucket-owner "$account" \
  --key index.html --body "$build_dir/index.html" --content-type 'text/html; charset=utf-8' \
  --cache-control 'no-cache' >/dev/null
aws s3api put-object --region "$region" --bucket "$domain" --expected-bucket-owner "$account" \
  --key privacy.html --body "$build_dir/privacy.html" --content-type 'text/html; charset=utf-8' \
  --cache-control 'no-cache' >/dev/null
invalidation=$(aws cloudfront create-invalidation --distribution-id "$distribution" \
  --paths / /index.html /privacy.html --query 'Invalidation.Id' --output text)
aws cloudfront wait invalidation-completed --distribution-id "$distribution" --id "$invalidation"

# Check the public response against the exact files uploaded.
curl_options=(--fail --silent --show-error --retry 3 --max-time 20)
if curl "${curl_options[@]}" "https://$domain/" -o "$build_dir/served.html"; then
  :
else
  status=$?
  if (( status != 6 )) || ! command -v dig >/dev/null; then
    exit "$status"
  fi
  # A local resolver can remember NXDOMAIN from before the alias existed.
  nameserver=$(aws route53 get-hosted-zone --id "$zone" --query 'DelegationSet.NameServers[0]' --output text)
  edge_ip=$(dig +short +time=4 +tries=2 "@$nameserver" "$domain" A | awk '/^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/ && !seen++ { print }')
  if [[ -z "$edge_ip" ]]; then
    exit "$status"
  fi
  curl_options+=(--resolve "$domain:443:$edge_ip")
  curl "${curl_options[@]}" "https://$domain/" -o "$build_dir/served.html"
fi
cmp "$build_dir/index.html" "$build_dir/served.html"
curl "${curl_options[@]}" "https://$domain/privacy.html" -o "$build_dir/served-privacy.html"
cmp "$build_dir/privacy.html" "$build_dir/served-privacy.html"
for asset in "$build_dir"/assets/*; do
  curl "${curl_options[@]}" \
    "https://$domain/assets/${asset##*/}" -o "$build_dir/served-asset"
  cmp "$asset" "$build_dir/served-asset"
done
printf 'Public HTTPS verified at https://%s/\n' "$domain"
