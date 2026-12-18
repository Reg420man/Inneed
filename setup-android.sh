#!/bin/bash

# InNeed App - Android Setup Script
# Run this to set up your Android development environment

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  InNeed Android Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check Node.js
echo -e "${YELLOW}Checking Node.js...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js not found. Install from https://nodejs.org${NC}"
    exit 1
fi
NODE_VERSION=$(node -v | cut -d'v' -f2)
echo -e "${GREEN}✓ Node.js $NODE_VERSION${NC}"

# Check directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: Run this from project root${NC}"
    exit 1
fi

# Install dependencies
echo ""
echo -e "${YELLOW}Installing dependencies...${NC}"
npm install

# Install EAS CLI
echo ""
echo -e "${YELLOW}Installing EAS CLI...${NC}"
if ! command -v eas &> /dev/null; then
    npm install -g eas-cli
fi
echo -e "${GREEN}✓ EAS CLI ready${NC}"

# Create environment file
echo ""
echo -e "${YELLOW}Setting up environment...${NC}"
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env file${NC}"
    echo -e "${YELLOW}⚠ Edit .env with your Supabase and Stripe keys${NC}"
else
    echo -e "${GREEN}✓ .env already exists${NC}"
fi

# Create directories
echo ""
echo -e "${YELLOW}Creating directories...${NC}"
mkdir -p credentials
mkdir -p assets
echo -e "${GREEN}✓ Directories created${NC}"

# EAS login
echo ""
echo -e "${YELLOW}EAS Login${NC}"
read -p "Log in to EAS now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    eas login
fi

# Initialize EAS project
echo ""
echo -e "${YELLOW}EAS Project${NC}"
if [ ! -f "eas.json" ]; then
    echo "Creating EAS project..."
    eas init
else
    echo -e "${GREEN}✓ EAS configured${NC}"
fi

# Summary
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "Next steps:"
echo -e "  1. Edit ${BLUE}.env${NC} with your keys"
echo -e "  2. Add app icon to ${BLUE}assets/icon.png${NC}"
echo -e "  3. Run ${BLUE}npm start${NC} to develop"
echo -e "  4. Run ${BLUE}./scripts/deploy-android.sh preview${NC} to test"
echo ""
echo -e "Full guide: ${BLUE}ANDROID_DEPLOYMENT.md${NC}"
