# Руководство по развертыванию Bot Constructor

## Обзор

Bot Constructor - это веб-приложение для создания и управления Telegram ботами с визуальным редактором схем. Данное руководство описывает процесс развертывания системы в продакшн окружении.

## Системные требования

### Минимальные требования
- **ОС**: Windows 10/11, Ubuntu 20.04+, CentOS 8+
- **Node.js**: версия 18.0 или выше
- **RAM**: минимум 2GB, рекомендуется 4GB+
- **Дисковое пространство**: минимум 1GB свободного места
- **Сеть**: доступ к интернету для установки зависимостей

### Рекомендуемые требования
- **CPU**: 2+ ядра
- **RAM**: 8GB+
- **SSD**: для лучшей производительности
- **Reverse Proxy**: Nginx или Apache для продакшн

## Подготовка к развертыванию

### 1. Клонирование репозитория

```bash
git clone <repository-url>
cd bot-constructor
```

### 2. Установка зависимостей

```bash
# Установка основных зависимостей
npm install

# Установка зависимостей фронтенда
cd frontend
npm install
cd ..
```

### 3. Настройка переменных окружения

```bash
# Создание файла конфигурации
cp .env.example .env
```

Отредактируйте файл `.env`:

```env
# Основные настройки
NODE_ENV=production
PORT=3002

# Безопасность
JWT_SECRET=your-super-secret-jwt-key-here
SESSION_SECRET=your-session-secret-here

# Telegram API
TELEGRAM_BOT_TOKEN=your-telegram-bot-token

# Пути к данным
DATA_DIR=./data
LOGS_DIR=./logs
SESSIONS_DIR=./sessions

# Настройки базы данных (если используется)
# DATABASE_URL=postgresql://user:password@localhost:5432/botconstructor
```

### 4. Сборка фронтенда

```bash
# Сборка продакшн версии фронтенда
npm run build
```

## Развертывание

### Вариант 1: Прямое развертывание

#### Запуск сервера

```bash
# Запуск в продакшн режиме
npm start
```

#### Для Windows (с использованием start.bat)

```cmd
# Запуск через батник
start.bat
```

### Вариант 2: Развертывание с PM2 (рекомендуется)

#### Установка PM2

```bash
npm install -g pm2
```

#### Создание конфигурации PM2

Создайте файл `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'bot-constructor',
    script: 'server.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3002
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

#### Запуск с PM2

```bash
# Запуск приложения
pm2 start ecosystem.config.js

# Просмотр статуса
pm2 status

# Просмотр логов
pm2 logs bot-constructor

# Перезапуск
pm2 restart bot-constructor

# Остановка
pm2 stop bot-constructor
```

### Вариант 3: Docker развертывание

#### Создание Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Копирование package.json файлов
COPY package*.json ./
COPY frontend/package*.json ./frontend/

# Установка зависимостей
RUN npm ci --only=production
RUN cd frontend && npm ci --only=production

# Сборка фронтенда
COPY frontend/ ./frontend/
RUN cd frontend && npm run build

# Копирование остальных файлов
COPY . .

# Создание необходимых директорий
RUN mkdir -p data logs sessions

# Открытие порта
EXPOSE 3002

# Запуск приложения
CMD ["npm", "start"]
```

#### Создание docker-compose.yml

```yaml
version: '3.8'

services:
  bot-constructor:
    build: .
    ports:
      - "3002:3002"
    environment:
      - NODE_ENV=production
      - PORT=3002
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
      - ./sessions:/app/sessions
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3002/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

#### Запуск с Docker

```bash
# Сборка и запуск
docker-compose up -d

# Просмотр логов
docker-compose logs -f

# Остановка
docker-compose down
```

## Настройка Reverse Proxy (Nginx)

### Установка Nginx

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# CentOS/RHEL
sudo yum install nginx
```

### Конфигурация Nginx

Создайте файл `/etc/nginx/sites-available/bot-constructor`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Редирект на HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL сертификаты
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;

    # SSL настройки
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Основная локация
    location / {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Статические файлы
    location /static/ {
        alias /path/to/bot-constructor/frontend/dist/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Логи
    access_log /var/log/nginx/bot-constructor.access.log;
    error_log /var/log/nginx/bot-constructor.error.log;
}
```

### Активация конфигурации

```bash
# Создание символической ссылки
sudo ln -s /etc/nginx/sites-available/bot-constructor /etc/nginx/sites-enabled/

# Проверка конфигурации
sudo nginx -t

# Перезапуск Nginx
sudo systemctl restart nginx
```

## Настройка SSL с Let's Encrypt

```bash
# Установка Certbot
sudo apt install certbot python3-certbot-nginx

# Получение сертификата
sudo certbot --nginx -d your-domain.com

# Автоматическое обновление
sudo crontab -e
# Добавить строку:
0 12 * * * /usr/bin/certbot renew --quiet
```

## Мониторинг и логирование

### Настройка логирования

Создайте директории для логов:

```bash
mkdir -p logs
```

### Ротация логов

Создайте файл `/etc/logrotate.d/bot-constructor`:

```
/path/to/bot-constructor/logs/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        pm2 reload bot-constructor
    endscript
}
```

### Мониторинг с помощью PM2

```bash
# Установка PM2 Plus для мониторинга
pm2 install pm2-server-monit

# Просмотр метрик
pm2 monit
```

## Резервное копирование

### Скрипт резервного копирования

Создайте файл `backup.sh`:

```bash
#!/bin/bash

BACKUP_DIR="/backups/bot-constructor"
DATE=$(date +%Y%m%d_%H%M%S)
APP_DIR="/path/to/bot-constructor"

# Создание директории для бэкапов
mkdir -p $BACKUP_DIR

# Архивирование данных
tar -czf $BACKUP_DIR/bot-constructor_$DATE.tar.gz \
    $APP_DIR/data \
    $APP_DIR/sessions \
    $APP_DIR/.env \
    $APP_DIR/package.json

# Удаление старых бэкапов (старше 30 дней)
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: bot-constructor_$DATE.tar.gz"
```

### Автоматическое резервное копирование

```bash
# Добавление в crontab
crontab -e

# Ежедневный бэкап в 2:00
0 2 * * * /path/to/backup.sh
```

## Обновление приложения

### Процедура обновления

```bash
#!/bin/bash

# Остановка приложения
pm2 stop bot-constructor

# Создание бэкапа
./backup.sh

# Обновление кода
git pull origin main

# Установка зависимостей
npm install
cd frontend && npm install && cd ..

# Сборка фронтенда
npm run build

# Запуск тестов
npm test

# Запуск приложения
pm2 start bot-constructor

echo "Update completed successfully"
```

## Безопасность

### Чек-лист безопасности

- [ ] Использование HTTPS
- [ ] Настройка файрвола
- [ ] Регулярное обновление зависимостей
- [ ] Безопасное хранение секретов
- [ ] Ограничение доступа к файлам
- [ ] Мониторинг логов безопасности
- [ ] Резервное копирование

### Настройка файрвола (UFW)

```bash
# Включение UFW
sudo ufw enable

# Разрешение SSH
sudo ufw allow ssh

# Разрешение HTTP/HTTPS
sudo ufw allow 80
sudo ufw allow 443

# Проверка статуса
sudo ufw status
```

## Устранение неполадок

### Проверка статуса сервиса

```bash
# Проверка процессов
pm2 status

# Проверка логов
pm2 logs bot-constructor --lines 100

# Проверка портов
netstat -tlnp | grep :3002
```

### Частые проблемы

1. **Порт занят**: Проверьте, не запущен ли другой процесс на порту 3002
2. **Ошибки разрешений**: Убедитесь, что у пользователя есть права на чтение/запись в директории проекта
3. **Проблемы с зависимостями**: Выполните `npm install` и `npm run build`
4. **Ошибки SSL**: Проверьте корректность сертификатов

### Команды диагностики

```bash
# Проверка здоровья приложения
curl http://localhost:3002/api/health

# Проверка версии Node.js
node --version

# Проверка свободного места
df -h

# Проверка использования памяти
free -h
```

## Контакты и поддержка

Для получения поддержки:
1. Проверьте логи приложения
2. Обратитесь к документации в папке `docs/`
3. Создайте issue в репозитории проекта

---

**Примечание**: Данное руководство предполагает базовые знания администрирования Linux/Windows серверов. Для продакшн развертывания рекомендуется консультация с системным администратором.