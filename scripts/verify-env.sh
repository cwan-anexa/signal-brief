#!/bin/bash
# Verify environment variables are properly configured
# Usage: ./scripts/verify-env.sh

set -e

echo "🔍 Environment Variable Verification"
echo "===================================="
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
  echo "❌ .env.local file not found!"
  echo "   → Copy .env.local.example to .env.local and fill in values"
  exit 1
fi

echo "✅ .env.local file exists"
echo ""

# Check if dev server is running
if ! curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
  echo "❌ Dev server not running on port 3000"
  echo "   → Run: pnpm dev"
  exit 1
fi

echo "✅ Dev server is running"
echo ""

# Hit health endpoint and parse response
echo "📡 Checking environment variables..."
echo ""

RESPONSE=$(curl -s http://localhost:3000/api/health)

# Pretty print the env status
echo "$RESPONSE" | jq -r '
  .data.env | to_entries[] |
  "[\(.key | ascii_upcase)]" + "\n" +
  (
    .value | to_entries[] |
    "  " + .key + ": " + (if .value then "✅ Present" else "❌ Missing" end)
  )
' || {
  echo "Failed to parse health check response"
  echo "$RESPONSE"
  exit 1
}

echo ""
echo "🏥 Health Check Response:"
echo "$RESPONSE" | jq '.data'

echo ""
echo "✨ Verification complete!"
