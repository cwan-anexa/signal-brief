#!/bin/bash
# Verify security headers are properly configured
# Usage: ./scripts/verify-security-headers.sh [url]
# Default: http://localhost:3000

set -e

URL="${1:-http://localhost:3000}"
REQUIRED_HEADERS=(
  "x-frame-options"
  "content-security-policy"
  "x-content-type-options"
  "referrer-policy"
  "permissions-policy"
)

echo "🔍 Checking security headers for: $URL"
echo ""

# Fetch headers
RESPONSE=$(curl -sI "$URL" 2>&1)

# Check each required header
MISSING=0
for header in "${REQUIRED_HEADERS[@]}"; do
  if echo "$RESPONSE" | grep -qi "^${header}:"; then
    VALUE=$(echo "$RESPONSE" | grep -i "^${header}:" | cut -d: -f2- | xargs)
    echo "✅ $header"
    echo "   → $VALUE"
  else
    echo "❌ $header (MISSING)"
    MISSING=$((MISSING + 1))
  fi
  echo ""
done

# Check HSTS (should only be present in production)
if echo "$RESPONSE" | grep -qi "^strict-transport-security:"; then
  VALUE=$(echo "$RESPONSE" | grep -i "^strict-transport-security:" | cut -d: -f2- | xargs)
  echo "✅ strict-transport-security (Production only)"
  echo "   → $VALUE"
else
  echo "⚠️  strict-transport-security (Not present - OK for dev, REQUIRED for production)"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Summary
if [ $MISSING -eq 0 ]; then
  echo "✅ All required security headers are present!"
  exit 0
else
  echo "❌ $MISSING required header(s) missing!"
  exit 1
fi
