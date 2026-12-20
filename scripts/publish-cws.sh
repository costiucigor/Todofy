#!/usr/bin/env bash
# Uploads a zip to the Chrome Web Store and submits it for review (Chrome Web Store API v2).
# Usage: scripts/publish-cws.sh todofy.zip
# Env: CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN, CWS_PUBLISHER_ID, CWS_EXTENSION_ID
set -euo pipefail

ZIP="$1"
API="https://chromewebstore.googleapis.com"
ITEM="publishers/${CWS_PUBLISHER_ID}/items/${CWS_EXTENSION_ID}"

TOKEN=$(curl -sS --fail-with-body "https://oauth2.googleapis.com/token" \
  -d "client_id=${CWS_CLIENT_ID}" \
  -d "client_secret=${CWS_CLIENT_SECRET}" \
  -d "refresh_token=${CWS_REFRESH_TOKEN}" \
  -d "grant_type=refresh_token" | jq -r .access_token)

if [[ -z "$TOKEN" || "$TOKEN" == "null" ]]; then
  echo "Could not get an access token: check the client id, secret and refresh token" >&2
  exit 1
fi

echo "Uploading ${ZIP}"
STATUS=$(curl -sS --fail-with-body -X POST \
  -H "Authorization: Bearer ${TOKEN}" \
  -T "$ZIP" \
  "${API}/upload/v2/${ITEM}:upload")
echo "$STATUS"

# Bigger packages are processed asynchronously: wait up to 5 minutes
for _ in $(seq 1 30); do
  grep -q "IN_PROGRESS" <<<"$STATUS" || break
  sleep 10
  STATUS=$(curl -sS --fail-with-body -H "Authorization: Bearer ${TOKEN}" "${API}/v2/${ITEM}:fetchStatus")
  echo "$STATUS"
done

if grep -qE "FAILED|IN_PROGRESS" <<<"$STATUS"; then
  echo "Upload did not succeed" >&2
  exit 1
fi

echo "Submitting for review"
curl -sS --fail-with-body -X POST \
  -H "Authorization: Bearer ${TOKEN}" \
  --data "" \
  "${API}/v2/${ITEM}:publish"
echo
