#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting Production Deployment${NC}"
echo "=================================="

# Create main directory structure
mkdir -p ~/naqashthaheem.com
cd ~/naqashthaheem.com

# Clone or update repository
if [ ! -d ".git" ]; then
  echo -e "${GREEN}📥 Cloning repository...${NC}"
  git clone https://github.com/naqash263/NovaWrite.git .
else
  echo -e "${GREEN}🔄 Updating repository...${NC}"
  git fetch --all
  git reset --hard origin/main
fi

# Install Node.js using NVM (no sudo required)
if ! command -v node &> /dev/null; then
  echo -e "${YELLOW}📦 Installing Node.js via NVM...${NC}"
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  nvm install 20
  nvm use 20
  nvm alias default 20
else
  # Ensure NVM is loaded if Node.js exists
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  export PATH="$NVM_DIR/versions/node/$(nvm current)/bin:$PATH"
fi

# Fix npm configuration issues
echo -e "${BLUE}🔧 Fixing npm configuration...${NC}"
if [ -f "$HOME/.npmrc" ]; then
  echo -e "${YELLOW}⚠️ Removing conflicting .npmrc file${NC}"
  rm -f "$HOME/.npmrc"
fi

# Clean npm cache
npm cache clean --force

# Install frontend dependencies
echo -e "${BLUE}📦 Installing frontend dependencies...${NC}"
cd frontend

# deploy.yml builds the frontend on the GitHub runner (type check, Vite build,
# prerender) and uploads dist/ here, so the shared host never runs npm.
PREBUILT_DIR="$HOME/naqashthaheem.com/frontend-prebuilt"
if [ -f "$PREBUILT_DIR/index.html" ]; then
echo -e "${GREEN}📦 Using frontend build uploaded by GitHub Actions${NC}"
rm -rf dist node_modules
mv "$PREBUILT_DIR" dist
else
echo -e "${YELLOW}⚠️ No uploaded build found, building the frontend on the server${NC}"

# Verify Node.js is working
if ! command -v node &> /dev/null; then
  echo -e "${RED}❌ Node.js not found after installation${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Node.js version: $(node --version)${NC}"
echo -e "${GREEN}✅ NPM version: $(npm --version)${NC}"

# Clean install (keep package-lock.json: npm ci installs the exact versions tested in CI)
echo -e "${BLUE}🧹 Cleaning previous installation...${NC}"
rm -rf node_modules

# Clean any generated config files that might conflict
echo -e "${BLUE}🧹 Cleaning generated config files...${NC}"
rm -f vite.config.js
rm -f tsconfig.tsbuildinfo
rm -rf node_modules/.tmp

# Clean any generated JavaScript files from TypeScript compilation
echo -e "${BLUE}🧹 Cleaning generated JavaScript files...${NC}"
find src -name "*.js" -type f -delete
find . -name "*.js.map" -type f -not -path "./node_modules/*" -delete

if ! npm ci --no-audit --no-fund; then
  echo -e "${RED}❌ npm ci failed${NC}"
  NPM_LOG=$(ls -t "$HOME"/.npm/_logs/*-debug-0.log 2>/dev/null | head -1)
  [ -n "$NPM_LOG" ] && tail -n 60 "$NPM_LOG" | grep -viE "auth|token|password"
  exit 1
fi

# Create production environment file
echo -e "${BLUE}📝 Creating production environment file...${NC}"
echo "VITE_API_URL=https://naqashthaheem.com/api" > .env
echo "VITE_APP_URL=https://naqashthaheem.com" >> .env
echo "VITE_APP_NAME=Naqash Thaheem" >> .env
echo "VITE_APP_ENV=production" >> .env
if [ ! -z "$VITE_VAPID_PUBLIC_KEY" ]; then
  echo "VITE_VAPID_PUBLIC_KEY=$VITE_VAPID_PUBLIC_KEY" >> .env
fi

# Build frontend
echo -e "${BLUE}🔨 Building frontend...${NC}"
export VITE_API_URL=https://naqashthaheem.com/api
export VITE_APP_NAME="Naqash Thaheem"
export VITE_APP_ENV=production
if [ ! -z "$VITE_VAPID_PUBLIC_KEY" ]; then
  export VITE_VAPID_PUBLIC_KEY="$VITE_VAPID_PUBLIC_KEY"
fi

# Debug: Check VAPID key is set
if [ ! -z "$VITE_VAPID_PUBLIC_KEY" ]; then
  echo -e "${BLUE}🔑 VAPID Public Key: ${VITE_VAPID_PUBLIC_KEY:0:20}...${NC}"
fi

# Try to build with detailed output
echo -e "${BLUE}🔨 Running TypeScript type checking...${NC}"
if npx tsc --noEmit; then
  echo -e "${GREEN}✅ TypeScript type checking completed${NC}"
else
  echo -e "${RED}❌ TypeScript type checking failed${NC}"
  exit 1
fi

# Clean up any files that might have been generated during type checking
echo -e "${BLUE}🧹 Cleaning up after type checking...${NC}"
find src -name "*.js" -type f -delete
find . -name "*.js.map" -type f -delete
rm -f tsconfig.tsbuildinfo

echo -e "${BLUE}🔨 Running Vite build...${NC}"
if npx vite build; then
  echo -e "${GREEN}✅ Vite build completed${NC}"
  # Static HTML for crawlers that do not run JavaScript (served via .htaccess below)
  if node scripts/prerender.mjs; then
    echo -e "${GREEN}✅ Prerendered marketing and tool pages${NC}"
  else
    echo -e "${YELLOW}⚠️ Prerender failed - site still works as a client-rendered SPA${NC}"
    rm -rf dist/prerender
  fi
else
  echo -e "${RED}❌ Vite build failed${NC}"
  echo -e "${BLUE}📁 Checking if dist directory exists...${NC}"
  ls -la dist/ 2>/dev/null || echo "dist directory does not exist"
  exit 1
fi
fi

# Verify build was successful
if [ ! -d "dist" ]; then
  echo -e "${RED}❌ Frontend build failed - dist directory not found${NC}"
  echo -e "${BLUE}📁 Current directory contents after build:${NC}"
  ls -la
  exit 1
fi

echo -e "${GREEN}✅ Frontend build completed successfully${NC}"

# Backend setup
echo -e "${BLUE}📦 Setting up backend...${NC}"
cd ../backend

# Install PHP dependencies
if [ ! -f "composer.phar" ]; then
  echo -e "${BLUE}📥 Installing Composer...${NC}"
  php -r "copy('https://getcomposer.org/installer', 'composer-setup.php');"
  php composer-setup.php --quiet
  rm composer-setup.php
fi

echo -e "${BLUE}📦 Installing Composer dependencies...${NC}"
php composer.phar install --no-dev --optimize-autoloader --quiet

# Create .env if it doesn't exist
if [ ! -f ".env" ]; then
  echo -e "${BLUE}📝 Creating .env file...${NC}"
  cp .env.example .env 2>/dev/null || touch .env
fi

# Update .env with production settings
if ! grep -q "^APP_URL=https://naqashthaheem.com" .env; then
  if grep -q "^APP_URL=" .env; then
    sed -i 's|^APP_URL=.*|APP_URL=https://naqashthaheem.com|' .env
  else
    echo "APP_URL=https://naqashthaheem.com" >> .env
  fi
  echo -e "${GREEN}✅ APP_URL updated to https://naqashthaheem.com${NC}"
fi

# Use stable APP_KEY from environment if provided
if [ ! -z "$STABLE_APP_KEY" ]; then
  echo -e "${BLUE}🔑 Setting stable APP_KEY...${NC}"
  if grep -q "^APP_KEY=" .env; then
    sed -i "s|^APP_KEY=.*|APP_KEY=$STABLE_APP_KEY|" .env
  else
    echo "APP_KEY=$STABLE_APP_KEY" >> .env
  fi
  echo -e "${GREEN}✅ APP_KEY restored from environment${NC}"
elif grep -q "^APP_KEY=base64:" .env; then
  echo -e "${YELLOW}⚠️ STABLE_APP_KEY not provided, keeping the existing APP_KEY${NC}"
else
  # Never print the key: deploy output ends up in GitHub Actions logs.
  echo -e "${YELLOW}⚠️ STABLE_APP_KEY not provided and no APP_KEY set, generating a new key${NC}"
  php artisan key:generate --force
  echo -e "${YELLOW}⚠️ Copy APP_KEY from the server .env into the STABLE_APP_KEY repository secret${NC}"
fi

# Generate JWT secret if not set
if ! grep -q "^JWT_SECRET=" .env; then
  echo -e "${BLUE}🔑 Generating JWT secret...${NC}"
  JWT_SECRET=$(openssl rand -base64 32)
  echo "JWT_SECRET=$JWT_SECRET" >> .env
fi

# Claude key for the website assistant and the AI tools. Never printed.
if [[ "$ANTHROPIC_API_KEY" =~ ^sk-ant-[A-Za-z0-9_-]+$ ]]; then
  sed -i '/^ANTHROPIC_API_KEY=/d' .env
  # A file without a last line break would glue the key to the line before it
  [ -z "$(tail -c1 .env)" ] || echo >> .env
  echo "ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY" >> .env
  echo -e "${GREEN}✅ Claude key saved${NC}"
elif [ -n "$ANTHROPIC_API_KEY" ]; then
  echo -e "${YELLOW}⚠️ The repository secret ANTHROPIC_API_KEY does not look like a Claude key, so it was not saved${NC}"
fi

# Add VAPID keys if provided
if [ ! -z "$VAPID_PUBLIC_KEY" ]; then
  if grep -q "^VAPID_PUBLIC_KEY=" .env; then
    sed -i "s|^VAPID_PUBLIC_KEY=.*|VAPID_PUBLIC_KEY=$VAPID_PUBLIC_KEY|" .env
  else
    echo "VAPID_PUBLIC_KEY=$VAPID_PUBLIC_KEY" >> .env
  fi
fi

if [ ! -z "$VAPID_PRIVATE_KEY" ]; then
  if grep -q "^VAPID_PRIVATE_KEY=" .env; then
    sed -i "s|^VAPID_PRIVATE_KEY=.*|VAPID_PRIVATE_KEY=$VAPID_PRIVATE_KEY|" .env
  else
    echo "VAPID_PRIVATE_KEY=$VAPID_PRIVATE_KEY" >> .env
  fi
fi

if [ ! -z "$VAPID_SUBJECT" ]; then
  if grep -q "^VAPID_SUBJECT=" .env; then
    sed -i "s|^VAPID_SUBJECT=.*|VAPID_SUBJECT=$VAPID_SUBJECT|" .env
  else
    echo "VAPID_SUBJECT=$VAPID_SUBJECT" >> .env
  fi
fi

# Laravel commands have been failing on this server without a message, so nothing
# below migrates or caches until the cause is known. Pending migrations are only listed:
# run them with the "Database Management" workflow after a backup.
echo -e "${BLUE}🩺 Checking that Laravel commands run...${NC}"
if bash ../scripts/backend-packages.sh repair; then
  ARTISAN_WORKS=1
else
  ARTISAN_WORKS=0
fi

# Grant database permissions and list pending migrations
echo -e "${BLUE}🗄️ Setting up database permissions...${NC}"

# Grant necessary permissions to database user
bash ~/naqashthaheem.com/scripts/db-psql.sh <<EOF
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO timesovh_naqash_thaheem;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO timesovh_naqash_thaheem;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO timesovh_naqash_thaheem;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO timesovh_naqash_thaheem;
EOF

# List pending migrations, never run them here
if [ "$ARTISAN_WORKS" = 1 ]; then
  echo -e "${BLUE}🔍 Pending database migrations (not run):${NC}"
  php artisan migrate:status --no-ansi 2>/dev/null | grep -i "pending" || echo "   none listed"
fi

# Create storage symlinks
echo -e "${BLUE}🔗 Creating storage symlinks...${NC}"
cd ~/naqashthaheem.com/public_html/api/public
if [ ! -L "storage" ]; then
  ln -sf ../../../backend/storage/app/public storage
  echo -e "${GREEN}✅ Storage symlink created in api/public${NC}"
fi

cd ~/naqashthaheem.com/public_html
if [ ! -L "storage" ]; then
  ln -sf ../backend/storage/app/public storage
  echo -e "${GREEN}✅ Storage symlink created in public_html${NC}"
fi

# Back to backend directory
cd ~/naqashthaheem.com/backend

# Set permissions
echo -e "${BLUE}🔐 Setting permissions...${NC}"
chmod -R 775 storage/
chmod -R 775 bootstrap/cache/

# Deploy frontend to public_html
echo -e "${BLUE}📁 Deploying frontend to public_html...${NC}"
mkdir -p ~/naqashthaheem.com/public_html
# Drop stale prerendered pages so removed routes or a failed prerender never serve old HTML
rm -rf ~/naqashthaheem.com/public_html/prerender
cp -r ../frontend/dist/* ~/naqashthaheem.com/public_html/

# Deploy backend to api directory
echo -e "${BLUE}📁 Deploying backend to api directory...${NC}"
mkdir -p ~/naqashthaheem.com/public_html/api
tar --exclude=./vendor -cf - . | tar -xf - -C ~/naqashthaheem.com/public_html/api
# Never replace working live packages with packages Laravel cannot start from
if [ "$ARTISAN_WORKS" = 1 ]; then
  bash ../scripts/backend-packages.sh swap
fi

# The live site uses a saved copy of its settings; give it the AI settings of this deploy
env -u ANTHROPIC_API_KEY php ../scripts/live-ai-config.php ~/naqashthaheem.com/public_html/api || echo "::warning::The AI settings did not reach the live site"

# A cached route list would hide routes added by this deploy; Laravel reads routes/ without it
rm -f ~/naqashthaheem.com/public_html/api/bootstrap/cache/routes-*.php

# Set up .htaccess for API
echo -e "${BLUE}⚙️ Setting up API routing...${NC}"
cat > ~/naqashthaheem.com/public_html/api/.htaccess << 'EOF'
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteRule ^(.*)$ public/$1 [L]
</IfModule>
EOF

# Set up main .htaccess
cat > ~/naqashthaheem.com/public_html/.htaccess << 'EOF'
<IfModule mod_rewrite.c>
    RewriteEngine On
    
    # One address for every page. Not for /api, where a redirect would turn a POST into a GET
    RewriteCond %{HTTP_HOST} ^www\.naqashthaheem\.com$ [NC]
    RewriteCond %{REQUEST_URI} !^/(api/|\.well-known/)
    RewriteRule ^(.*)$ https://naqashthaheem.com/$1 [R=301,L,NE]

    # Spam addresses of the home page, see the end of this block
    RewriteCond %{QUERY_STRING} ^a=
    RewriteRule ^$ - [R=404,L]

    # An outdated sitemap.xml is still on the server; send anyone who asks for it to the current one
    RewriteRule ^sitemap\.xml$ https://naqashthaheem.com/sitemap-ntw2024.xml [R=301,L]

    # Handle sitemap requests - route to backend API
    RewriteCond %{REQUEST_URI} ^/sitemap-ntw2024\.xml$ [NC]
    RewriteRule ^sitemap-ntw2024\.xml$ /api/sitemap-ntw2024.xml [L]
    
    # Blog posts, workflow templates, projects and community cases come from the database, so the backend writes
    # their HTML (ContentPageController) for crawlers that do not run JavaScript.
    # Their lists too: they carry a link to every page.
    RewriteRule ^(blog|workflows|projects|community/issues)/?$ /api/page/$1 [L]
    RewriteRule ^((?:blog|workflows|projects)/.+?)/?$ /api/page/$1 [L]
    RewriteRule ^(community/issues/(?!create/?$)[^/]+)/?$ /api/page/$1 [L]

    # Handle API requests
    RewriteCond %{REQUEST_URI} ^/api/(.*)$
    RewriteRule ^api/(.*)$ api/public/$1 [L]
    
    # Prerendered HTML for marketing and tool pages (crawlers that do not run JavaScript).
    # Generated by frontend/scripts/prerender.mjs; /about -> /prerender/about.html when it exists.
    RewriteCond %{DOCUMENT_ROOT}/prerender/index.html -f
    RewriteRule ^$ /prerender/index.html [L]
    RewriteCond %{REQUEST_URI} !^/prerender/
    RewriteCond %{DOCUMENT_ROOT}/prerender/$1.html -f
    RewriteRule ^(.+?)/?$ /prerender/$1.html [L]

    # A missing build file must be a real 404, never index.html: HTML served as a .js
    # chunk breaks the page and can be stored by the service worker's caches.
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteRule ^assets/ - [R=404,L]

    # Pages of the app that are not prerendered; the last four only when the rule above for the backend is off. A new route in App.tsx that is not prerendered belongs here too.
    RewriteRule ^(admin|login|register|forgot-password|reset-password|verify-email|auth|unauthorized|search|email|blog|workflows|projects|community)(/|$) /index.html [L]

    # Every other address does not exist. The app still opens and says so, but the answer is a real 404:
    # with 200, search engines kept hundreds of thousands of invented spam addresses (/shop/..., /123.html, /?a=...).
    RewriteCond %{DOCUMENT_ROOT}/prerender/index.html -f
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^ - [R=404,L]
    # Without prerendered pages the app has to answer for all of them
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule . /index.html [L]
</IfModule>

ErrorDocument 404 /index.html

<IfModule mod_headers.c>
    # Revalidate the service worker and app shell on every load so a deploy reaches
    # returning visitors.
    <FilesMatch "^(sw\.js|registerSW\.js|index\.html|manifest\.webmanifest)$">
        Header set Cache-Control "no-cache"
    </FilesMatch>
</IfModule>
EOF

# Hashed build files never change; let browsers keep them for a year.
cat > ~/naqashthaheem.com/public_html/assets/.htaccess << 'EOF'
# A missing build file gets a plain 404, not the app
ErrorDocument 404 "Not found"
<IfModule mod_headers.c>
    Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
EOF

echo -e "${BLUE}🩺 Checking the live API...${NC}"
bash ~/naqashthaheem.com/scripts/backend-packages.sh verify || exit 1

# Article pages are written by the backend. If it cannot do that, go back to serving the app
# shell, which still shows them to visitors, instead of leaving them broken.
ARTICLE_CHECK=$(curl -s -m 20 -w '%{http_code}' "https://naqashthaheem.com/blog/deploy-check-$(date +%s)" || true)
if [[ "$ARTICLE_CHECK" == *'id="root"'* && "$ARTICLE_CHECK" == *404 ]]; then
  echo -e "${GREEN}✅ Article pages are served by the backend${NC}"
else
  echo "::warning::Article pages failed their check (HTTP ${ARTICLE_CHECK: -3}); serving the app shell for them"
  sed -i '\#/api/page/#d' ~/naqashthaheem.com/public_html/.htaccess
fi

echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${BLUE}🌐 Your site is now live at: https://naqashthaheem.com${NC}"

