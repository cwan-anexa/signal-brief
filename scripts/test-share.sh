#!/bin/bash
# Helper script for testing share functionality locally
# Usage: ./scripts/test-share.sh [digest-id]

set -e

DIGEST_ID="${1}"
API_URL="http://localhost:3000/api/share"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Share Link Testing Tool ===${NC}\n"

# Check if digest ID provided
if [ -z "$DIGEST_ID" ]; then
  echo -e "${YELLOW}Usage: $0 <digest-id>${NC}"
  echo -e "${YELLOW}Example: $0 d1111111-1111-4111-8111-111111111111${NC}\n"

  echo -e "${BLUE}To get a digest ID:${NC}"
  echo "  1. Start dev server: pnpm dev"
  echo "  2. Complete onboarding and go to feed"
  echo "  3. Check browser DevTools > Network for digest ID"
  echo "  4. Or query your database: SELECT id FROM digests LIMIT 1;"
  exit 1
fi

# Validate UUID format
if ! [[ $DIGEST_ID =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ ]]; then
  echo -e "${RED}Error: Invalid UUID format${NC}"
  echo "Expected format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
  exit 1
fi

echo -e "${BLUE}Creating share for digest: ${DIGEST_ID}${NC}\n"

# Create share
RESPONSE=$(curl -s -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "{\"digestId\": \"$DIGEST_ID\"}")

# Check if request succeeded
if [ $? -ne 0 ]; then
  echo -e "${RED}Error: Failed to connect to API${NC}"
  echo "Make sure dev server is running: pnpm dev"
  exit 1
fi

# Parse response
SUCCESS=$(echo "$RESPONSE" | jq -r '.success // false')

if [ "$SUCCESS" = "true" ]; then
  SHARE_URL=$(echo "$RESPONSE" | jq -r '.data.url')
  TOKEN=$(echo "$RESPONSE" | jq -r '.data.token')
  EXPIRES_AT=$(echo "$RESPONSE" | jq -r '.data.expiresAt')
  RATE_USED=$(echo "$RESPONSE" | jq -r '.data.rateLimit.used')
  RATE_LIMIT=$(echo "$RESPONSE" | jq -r '.data.rateLimit.limit')
  RATE_REMAINING=$(echo "$RESPONSE" | jq -r '.data.rateLimit.remaining')

  echo -e "${GREEN}✓ Share created successfully!${NC}\n"
  echo -e "${BLUE}Share URL:${NC}"
  echo "  $SHARE_URL"
  echo ""
  echo -e "${BLUE}Token:${NC}"
  echo "  $TOKEN"
  echo ""
  echo -e "${BLUE}Expires:${NC}"
  echo "  $EXPIRES_AT"
  echo ""
  echo -e "${BLUE}Rate Limit:${NC}"
  echo "  Used: $RATE_USED / $RATE_LIMIT (Remaining: $RATE_REMAINING)"
  echo ""

  # Try to open in browser
  if command -v open &> /dev/null; then
    echo -e "${BLUE}Opening in browser...${NC}"
    open "$SHARE_URL"
  elif command -v xdg-open &> /dev/null; then
    echo -e "${BLUE}Opening in browser...${NC}"
    xdg-open "$SHARE_URL"
  else
    echo -e "${YELLOW}Copy the URL above and paste in your browser${NC}"
  fi
else
  ERROR_CODE=$(echo "$RESPONSE" | jq -r '.code // "UNKNOWN"')
  ERROR_MESSAGE=$(echo "$RESPONSE" | jq -r '.message // "Unknown error"')

  echo -e "${RED}✗ Failed to create share${NC}\n"
  echo -e "${RED}Error Code:${NC} $ERROR_CODE"
  echo -e "${RED}Message:${NC} $ERROR_MESSAGE"
  echo ""
  echo -e "${YELLOW}Full response:${NC}"
  echo "$RESPONSE" | jq '.'
  exit 1
fi
