#!/bin/bash

# InNeed App - Android-Only Deployment Script
# Usage: ./deploy-android.sh [environment]
# Example: ./deploy-android.sh production

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Default environment
ENVIRONMENT="${1:-preview}"

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(development|preview|production)$ ]]; then
    echo -e "${RED}Error: Invalid environment. Use: development, preview, or production${NC}"
    exit 1
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  InNeed Android Deployment${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "Environment: ${GREEN}$ENVIRONMENT${NC}"
echo ""

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

if ! command -v eas &> /dev/null; then
    echo "Installing EAS CLI..."
    npm install -g eas-cli
fi

echo -e "${GREEN}✓ EAS CLI ready${NC}"

# Check environment variables
echo ""
echo -e "${YELLOW}Checking environment...${NC}"

if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_ANON_KEY" ]; then
    echo -e "${RED}Error: SUPABASE_URL and SUPABASE_ANON_KEY must be set${NC}"
    echo -e "${YELLOW}Set them with: export SUPABASE_URL=...${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Environment variables set${NC}"

# TypeScript check
echo ""
echo -e "${YELLOW}Running TypeScript check...${NC}"
npx tsc --noEmit
echo -e "${GREEN}✓ TypeScript check passed${NC}"

# Set EAS secrets if not already set
echo ""
echo -e "${YELLOW}Configuring EAS secrets...${NC}"

eas secret:create --name SUPABASE_URL --value "$SUPABASE_URL" 2>/dev/null || true
eas secret:create --name SUPABASE_ANON_KEY --value "$SUPABASE_ANON_KEY" 2>/dev/null || true

if [ -n "$STRIPE_PUBLISHABLE_KEY" ]; then
    eas secret:create --name STRIPE_PUBLISHABLE_KEY --value "$STRIPE_PUBLISHABLE_KEY" 2>/dev/null || true
fi

echo -e "${GREEN}✓ EAS secrets configured${NC}"

# Deploy edge functions for production
if [ "$ENVIRONMENT" == "production" ]; then
    echo ""
    echo -e "${YELLOW}Deploying Supabase edge functions...${NC}"
    
    if command -v supabase &> /dev/null; then
        supabase functions deploy send-push-notification 2>/dev/null || echo "Skipping send-push-notification"
        supabase functions deploy get-payment-sheet 2>/dev/null || echo "Skipping get-payment-sheet"
        supabase functions deploy process-payment-success 2>/dev/null || echo "Skipping process-payment-success"
        echo -e "${GREEN}✓ Edge functions deployed${NC}"
    else
        echo -e "${YELLOW}⚠ Supabase CLI not found, skipping edge functions${NC}"
    fi
fi

# Build
echo ""
echo -e "${BLUE}Building Android app ($ENVIRONMENT)...${NC}"
echo ""

if [ "$ENVIRONMENT" == "production" ]; then
    # Check for service account key
    if [ ! -f "credentials/google-services-key.json" ]; then
        echo -e "${YELLOW}⚠ Warning: credentials/google-services-key.json not found${NC}"
        echo -e "${YELLOW}  Production builds require this for Play Store submission${NC}"
        echo ""
        read -p "Continue with build only? (y/n) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    # Production build
    eas build --platform android --profile production --non-interactive
    
    echo ""
    read -p "Submit to Play Store? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if [ -f "credentials/google-services-key.json" ]; then
            eas submit --platform android --latest
        else
            echo -e "${RED}Error: Cannot submit without google-services-key.json${NC}"
        fi
    fi
else
    # Development or preview build
    eas build --platform android --profile "$ENVIRONMENT"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Android Build Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "Check build status: ${BLUE}https://expo.dev${NC}"
echo ""

if [ "$ENVIRONMENT" == "preview" ]; then
    echo -e "Install on device: ${BLUE}eas build:run --platform android${NC}"
fi
