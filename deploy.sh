#!/bin/bash
# Деплой Spendy: образы backend и frontend собираются локально под linux/amd64, передаются по ssh
# (docker save | docker load) и запускаются через docker compose — Maven и Vite на сервере не нужны.
# Продовые настройки — spendy-backend/src/main/resources/application-prod.yml (вне git) попадают в образ;
# на сервере уже существует docker-сеть npm_net.
set -euo pipefail

REMOTE=sandra
REMOTE_DIR=/opt/spendy
BACKEND_IMAGE=spendy-backend
FRONTEND_IMAGE=spendy-frontend
PLATFORM=linux/amd64
PROD_CONFIG=spendy-backend/src/main/resources/application-prod.yml

cd "$(dirname "$0")"

if [ ! -f "$PROD_CONFIG" ]; then
  echo "Нет $PROD_CONFIG — создайте из spendy-backend/src/main/resources/application-dev.yaml.example"
  exit 1
fi

echo "Сборка образа $BACKEND_IMAGE ($PLATFORM)..."
docker buildx build --platform "$PLATFORM" -t "$BACKEND_IMAGE" --load spendy-backend

echo "Сборка образа $FRONTEND_IMAGE ($PLATFORM)..."
docker buildx build --platform "$PLATFORM" -t "$FRONTEND_IMAGE" --load spendy-frontend

echo "Передача образов на сервер..."
docker save "$BACKEND_IMAGE" "$FRONTEND_IMAGE" | gzip | ssh "$REMOTE" "gunzip | docker load"

echo "Синхронизация конфигурации docker compose..."
ssh "$REMOTE" "mkdir -p $REMOTE_DIR/deploy"
rsync -avz deploy/docker-compose.yml "$REMOTE:$REMOTE_DIR/deploy/"

echo "Запуск на сервере..."
ssh "$REMOTE" "cd $REMOTE_DIR/deploy && docker compose up -d --force-recreate && docker image prune -f"

echo "Ожидание готовности..."
for container in spendy-backend spendy-frontend; do
  ssh "$REMOTE" "for i in \$(seq 1 40); do s=\$(docker inspect -f '{{.State.Health.Status}}' $container 2>/dev/null || true); [ \"\$s\" = healthy ] && { echo '$container: healthy'; exit 0; }; sleep 5; done; echo '$container не стал healthy — docker logs $container'; exit 1"
done

echo "✓ Деплой завершён: $REMOTE:$REMOTE_DIR"
