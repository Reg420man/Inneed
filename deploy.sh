#!/bin/bash

# InNeed App Deployment Script
# Usage: ./deploy.sh [environment] [platform]
# Example: ./deploy.sh production android

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
ENVIRONMENT="${1:-preview}"
PLATFORM="${2:-android}"

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(development|preview|production)$ ]]; then
    echo -e "${RED}Error: Invalid environment. Use: development, preview, or production${NC}"
    exit 1
fi

# Validate platform
if [[ ! "$PLATFORM" =~ ^(android|ios|all)$ ]]; then
    echo -e "${RED}Error: Invalid platform. Use: android, ios, or all${NC}"
    exit 1
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  InNeed App Deployment${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "Environment: ${GREEN}$ENVIRONMENT${NC}"
echo -e "Platform: ${GREEN}$PLATFORM${NC}"
echo ""

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

if ! command_exists eas; then
    echo -e "${RED}Error: EAS CLI not found. Install with: npm install -g eas-cli${NC}"
    exit 1
fi

if ! command_exists supabase; then
    echo -e "${YELLOW}Warning: Supabase CLI not found. Some features may not work.${NC}"
fi

echo -e "${GREEN}✓ Prerequisites check passed${NC}"
echo ""

# Check environment variables
echo -e "${YELLOW}Checking environment variables...${NC}"

required_vars=("SUPABASE_URL" "SUPABASE_ANON_KEY" "STRIPE_PUBLISHABLE_KEY")
missing_vars=()

for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        missing_vars+=("$var")
    fi
done

if [ ${#missing_vars[@]} -ne 0 ]; then
    echo -e "${RED}Error: Missing required environment variables:${NC}"
    printf '%s\n' "${missing_vars[@]}"
    echo -e "${YELLOW}Set them using: export VAR_NAME=value${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Environment variables check passed${NC}"
echo ""

# Run pre-deployment checks
echo -e "${YELLOW}Running pre-deployment checks...${NC}"

# TypeScript check
echo "Checking TypeScript..."
npx tsc --noEmit || {
    echo -e "${RED}Error: TypeScript check failed${NC}"
    exit 1
}

# Lint check
echo "Running ESLint..."
npx eslint . --ext .ts,.tsx || {
    echo -e "${YELLOW}Warning: ESLint found issues${NC}"
}

echo -e "${GREEN}✓ Pre-deployment checks passed${NC}"
echo ""

# Deploy Supabase edge functions if in production
if [ "$ENVIRONMENT" == "production" ]; then
    echo -e "${YELLOW}Deploying Supabase edge functions...${NC}"
    
    if command_exists supabase; then
        supabase functions deploy send-push-notification
        supabase functions deploy get-payment-sheet
        supabase functions deploy get-subscription-sheet
        supabase functions deploy process-payment-success
        supabase functions deploy cancel-subscription
        echo -e "${GREEN}✓ Edge functions deployed${NC}"
    else
        echo -e "${YELLOW}Warning: Skipping edge function deployment${NC}"
    fi
    echo ""
fi

# Build and submit function
build_and_submit() {
    local platform=$1
    local profile=$2
    
    echo -e "${BLUE}Building for $platform ($profile)...${NC}"
    
    # Build
    if [ "$ENVIRONMENT" == "production" ]; then
        echo "Starting production build..."
        eas build --platform "$platform" --profile "$profile" --non-interactive
        
        # Ask for submission confirmation
        read -p "Submit to app store? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo "Submitting to app store..."
            eas submit --platform "$platform" --latest
        fi
    else
        echo "Starting $profile build..."
        eas build --platform "$platform" --profile "$profile"
    fi
}

# Execute build based on platform
if [ "$PLATFORM" == "all" ]; then
    build_and_submit "android" "$ENVIRONMENT"
    build_and_submit "ios" "$ENVIRONMENT"
elif [ "$PLATFORM" == "android" ]; then
    build_and_submit "android" "$ENVIRONMENT"
elif [ "$PLATFORM" == "ios" ]; then
    build_and_submit "ios" "$ENVIRONMENT"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "Check build status at: ${BLUE}https://expo.dev${NC}"
