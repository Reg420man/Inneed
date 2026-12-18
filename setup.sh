#!/bin/bash

# InNeed App Setup Script
# Run this script to set up your development environment

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  InNeed App Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check Node.js version
echo -e "${YELLOW}Checking Node.js version...${NC}"
NODE_VERSION=$(node -v | cut -d'v' -f2)
REQUIRED_VERSION="18.0.0"

if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_VERSION" ]; then
    echo -e "${RED}Error: Node.js $REQUIRED_VERSION or higher required. Current: $NODE_VERSION${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $NODE_VERSION${NC}"

# Check if running in correct directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: package.json not found. Please run this script from the project root.${NC}"
    exit 1
fi

# Install dependencies
echo ""
echo -e "${YELLOW}Installing dependencies...${NC}"
npm install

# Install global tools
echo ""
echo -e "${YELLOW}Installing global tools...${NC}"

# EAS CLI
if ! command -v eas &> /dev/null; then
    echo "Installing EAS CLI..."
    npm install -g eas-cli
else
    echo -e "${GREEN}✓ EAS CLI already installed${NC}"
fi

# Supabase CLI (optional)
if ! command -v supabase &> /dev/null; then
    echo "Installing Supabase CLI..."
    npm install -g supabase
else
    echo -e "${GREEN}✓ Supabase CLI already installed${NC}"
fi

# Create environment file
echo ""
echo -e "${YELLOW}Setting up environment...${NC}"
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env file from template${NC}"
    echo -e "${YELLOW}⚠ Please edit .env with your configuration values${NC}"
else
    echo -e "${GREEN}✓ .env file already exists${NC}"
fi

# Create necessary directories
echo ""
echo -e "${YELLOW}Creating directories...${NC}"
mkdir -p credentials
mkdir -p assets
mkdir -p scripts
echo -e "${GREEN}✓ Directories created${NC}"

# Set up pre-commit hooks
echo ""
echo -e "${YELLOW}Setting up git hooks...${NC}"
if [ -d ".git" ]; then
    cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
# Pre-commit hook

echo "Running pre-commit checks..."

# TypeScript check
npx tsc --noEmit || exit 1

# Lint staged files
npx lint-staged || exit 1

echo "✓ Pre-commit checks passed"
EOF
    chmod +x .git/hooks/pre-commit
    echo -e "${GREEN}✓ Pre-commit hook installed${NC}"
fi

# Login to EAS
echo ""
echo -e "${YELLOW}EAS Login${NC}"
read -p "Do you want to log in to EAS now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    eas login
fi

# Configure EAS project
echo ""
echo -e "${YELLOW}EAS Configuration${NC}"
if [ ! -f "eas.json" ]; then
    echo "Initializing EAS..."
    eas init
else
    echo -e "${GREEN}✓ EAS already configured${NC}"
fi

# Summary
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "Next steps:"
echo -e "  1. Edit ${BLUE}.env${NC} with your configuration"
echo -e "  2. Add your app icons to ${BLUE}assets/${NC}"
echo -e "  3. Run ${BLUE}npm start${NC} to start development"
echo -e "  4. Run ${BLUE}./scripts/deploy.sh preview android${NC} for preview build"
echo ""
echo -e "Documentation: ${BLUE}DEPLOYMENT_GUIDE.md${NC}"
