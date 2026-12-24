#!/bin/bash
# ============================================================
# EC2 Bootstrap Script for Tracker Maintenance App
# Paste this into EC2 → Advanced Details → User Data
# when launching a NEW instance. Runs automatically on boot.
# ============================================================

set -e
exec > /var/log/user-data.log 2>&1

echo "=== Starting EC2 bootstrap ==="

# --- 1. Update system ---
yum update -y

# --- 2. Install Docker ---
yum install -y docker
systemctl start docker
systemctl enable docker
usermod -aG docker ec2-user

# --- 3. Install Docker Compose ---
curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
  -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# --- 4. Login to ECR ---
aws ecr get-login-password --region ap-southeast-2 \
  | docker login --username AWS --password-stdin \
    534120921488.dkr.ecr.ap-southeast-2.amazonaws.com

# --- 5. Create .env and docker-compose.yml ---
# In /home/ec2-user, because that is where the deploy workflow runs docker-compose
cd /home/ec2-user

# The passwords are generated here, so none are stored in this script.
# Afterwards set APP_BASE_URL and the APP_R2_ keys in .env and run: docker-compose up -d
if [ ! -f .env ]; then
  random() { tr -dc 'A-Za-z0-9' < /dev/urandom | head -c "$1"; }
  cat > .env <<EOF
DB_PASSWORD=$(random 32)
JWT_SIGNER_KEY=$(random 64)
APP_BASE_URL=http://localhost:3000
APP_R2_ACCESS_KEY_ID=not-set
APP_R2_SECRET_ACCESS_KEY=not-set
EOF
  chmod 600 .env
fi

cat > docker-compose.yml <<'EOF'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: tracker_maintenance
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 10

  tracker-be:
    image: 534120921488.dkr.ecr.ap-southeast-2.amazonaws.com/tracker-be:latest
    ports:
      - "8081:8081"
    environment:
      DB_URL: jdbc:postgresql://postgres:5432/tracker_maintenance
      DB_USERNAME: postgres
      DB_PASSWORD: ${DB_PASSWORD}
      JWT_SIGNER_KEY: ${JWT_SIGNER_KEY}
      APP_BASE_URL: ${APP_BASE_URL}
      APP_R2_ACCESS_KEY_ID: ${APP_R2_ACCESS_KEY_ID}
      APP_R2_SECRET_ACCESS_KEY: ${APP_R2_SECRET_ACCESS_KEY}
    depends_on:
      postgres:
        condition: service_healthy
    restart: on-failure

  tracker-fe:
    image: 534120921488.dkr.ecr.ap-southeast-2.amazonaws.com/tracker-fe:latest
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
    depends_on:
      - tracker-be
    restart: on-failure

volumes:
  postgres_data:
EOF

# --- 6. Set ownership ---
chown ec2-user:ec2-user .env docker-compose.yml

# --- 7. Pull images and start ---
docker-compose pull
docker-compose up -d

echo "=== Bootstrap complete! App is running ==="
echo "Frontend: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):3000"
echo "Backend:  http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):8081"
