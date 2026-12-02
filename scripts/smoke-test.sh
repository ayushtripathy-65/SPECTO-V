#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:3001}"

echo "=== DataShadow Demo-Critical Smoke Test ($BASE_URL) ==="

# a. POST raw PII fields -> expect HTTP 422
echo "[1/4] POST /api/benchmark with raw PII..."
RESP_A=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/benchmark" \
  -H "Content-Type: application/json" \
  -d '{"nationalId":"5421 8902 3341","email":"leak@example.com","monthlyIncome":9200}')
CODE_A=$(echo "$RESP_A" | tail -n1)
BODY_A=$(echo "$RESP_A" | sed '$d')
echo "  HTTP $CODE_A -> $BODY_A"
test "$CODE_A" = "422"

# b. Derive HMAC blind index + POST valid minimized payload -> expect HTTP 200
echo "[2/4] POST /api/blind-index + POST /api/benchmark with minimized payload..."
HMAC_RESP=$(curl -s -X POST "$BASE_URL/api/blind-index" \
  -H "Content-Type: application/json" \
  -d '{"identifier":"5421 8902 3341","namespace":"benchmark"}')
BLIND_ID=$(echo "$HMAC_RESP" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.blindIndex || 'ephem_fallback');")
RESP_B=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/benchmark" \
  -H "Content-Type: application/json" \
  -d "{\"clientSaltedHash\":\"$BLIND_ID\",\"ageBucket\":\"26-30\",\"incomeBracket\":\"Tier 3 (\$5k-\$10k)\",\"creditLengthBucket\":\"5-10 yrs\",\"noisedAggregatedHealthIndex\":32.5,\"epsilon\":1.0}")
CODE_B=$(echo "$RESP_B" | tail -n1)
BODY_B=$(echo "$RESP_B" | sed '$d')
echo "  HTTP $CODE_B -> $BODY_B"
test "$CODE_B" = "200"

# c. POST out-of-plausibility-range noisedAggregatedHealthIndex -> expect HTTP 422
echo "[3/4] POST /api/benchmark with tampered out-of-range health index (999)..."
RESP_C=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/benchmark" \
  -H "Content-Type: application/json" \
  -d "{\"clientSaltedHash\":\"$BLIND_ID\",\"ageBucket\":\"26-30\",\"incomeBracket\":\"Tier 3 (\$5k-\$10k)\",\"creditLengthBucket\":\"5-10 yrs\",\"noisedAggregatedHealthIndex\":999,\"epsilon\":1.0}")
CODE_C=$(echo "$RESP_C" | tail -n1)
BODY_C=$(echo "$RESP_C" | sed '$d')
echo "  HTTP $CODE_C -> $BODY_C"
test "$CODE_C" = "422"

# d. GET /api/benchmark -> expect HTTP 404 JSON (not SPA HTML)
echo "[4/4] GET /api/benchmark -> expect 404 JSON..."
RESP_D=$(curl -s -w "\n%{http_code}" "$BASE_URL/api/benchmark")
CODE_D=$(echo "$RESP_D" | tail -n1)
BODY_D=$(echo "$RESP_D" | sed '$d')
echo "  HTTP $CODE_D -> $BODY_D"
test "$CODE_D" = "404"
echo "$BODY_D" | grep -q '"error"'

echo "=== ALL 4 SMOKE TESTS PASSED ==="
