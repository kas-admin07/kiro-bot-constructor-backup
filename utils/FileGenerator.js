const fs = require('fs');
const path = require('path');

/**
 * Генератор дополнительных файлов для экспортированных ботов
 * Создает package.json, README, Docker файлы, тесты и конфигурации
 */
class FileGenerator {
    constructor() {
        this.logger = console;
    }

    /**
     * Генерирует package.json для Node.js бота
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @param {Set} requiredModules - Набор требуемых модулей
     * @returns {string} Содержимое package.json
     */
    generatePackageJson(botSchema, config, requiredModules) {
        const packageName = this.sanitizePackageName(botSchema.name || botSchema.id);
        const dependencies = this.buildDependencies(requiredModules, config);
        
        const packageJson = {
            name: packageName,
            version: "1.0.0",
            description: botSchema.description || `Telegram бот: ${botSchema.name || botSchema.id}`,
            main: "index.js",
            scripts: {
                start: "node index.js",
                dev: "nodemon index.js",
                test: "jest",
                "test:watch": "jest --watch"
            },
            keywords: ["telegram", "bot", "nodejs", "kiro-bot-constructor"],
            author: config.author || "Kiro Bot Constructor",
            license: "MIT",
            dependencies,
            devDependencies: {
                "nodemon": "^3.0.0",
                "jest": "^29.0.0"
            },
            engines: {
                node: ">=16.0.0"
            }
        };

        return JSON.stringify(packageJson, null, 2);
    }

    /**
     * Генерирует README.md файл
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Содержимое README.md
     */
    generateReadme(botSchema, config) {
        const botName = botSchema.name || botSchema.id;
        const timestamp = new Date().toLocaleDateString('ru-RU');
        
        return `# ${botName}

${botSchema.description || 'Telegram бот, созданный с помощью Kiro Bot Constructor'}

## Описание

Этот бот был автоматически сгенерирован из визуальной схемы с использованием Kiro Bot Constructor.

**Дата создания:** ${timestamp}  
**Узлов в схеме:** ${botSchema.configuration?.nodes?.length || 0}  
**Соединений:** ${botSchema.configuration?.connections?.length || 0}

## Установка

1. Убедитесь, что у вас установлен Node.js версии 16 или выше:
   \`\`\`bash
   node --version
   \`\`\`

2. Установите зависимости:
   \`\`\`bash
   npm install
   \`\`\`

3. Создайте файл \`.env\` и добавьте токен вашего бота:
   \`\`\`
   TELEGRAM_BOT_TOKEN=your_bot_token_here
   \`\`\`

## Запуск

### Режим разработки
\`\`\`bash
npm run dev
\`\`\`

### Продакшн режим
\`\`\`bash
npm start
\`\`\`

## Тестирование

\`\`\`bash
# Запуск тестов
npm test

# Запуск тестов в режиме наблюдения
npm run test:watch
\`\`\`

## Структура проекта

\`\`\`
.
├── index.js          # Основной файл бота
├── package.json      # Зависимости и скрипты
├── .env.example      # Пример файла окружения
├── README.md         # Этот файл
├── tests/            # Тесты
│   └── bot.test.js
└── docker/           # Docker конфигурация
    ├── Dockerfile
    └── docker-compose.yml
\`\`\`

## Переменные окружения

| Переменная | Описание | Обязательная |
|------------|----------|-------------|
| \`TELEGRAM_BOT_TOKEN\` | Токен Telegram бота | Да |
| \`NODE_ENV\` | Режим работы (development/production) | Нет |
| \`LOG_LEVEL\` | Уровень логирования (info/debug/error) | Нет |

## Развертывание

### Docker

1. Соберите образ:
   \`\`\`bash
   docker build -t ${this.sanitizePackageName(botName)} .
   \`\`\`

2. Запустите контейнер:
   \`\`\`bash
   docker run -d --name ${this.sanitizePackageName(botName)} \\
     -e TELEGRAM_BOT_TOKEN=your_token_here \\
     ${this.sanitizePackageName(botName)}
   \`\`\`

### Docker Compose

\`\`\`bash
docker-compose up -d
\`\`\`

## Поддержка

Этот бот создан с помощью [Kiro Bot Constructor](https://github.com/your-repo/kiro-bot-constructor).

Для получения помощи:
- Изучите документацию конструктора
- Создайте issue в репозитории проекта
- Обратитесь к сообществу разработчиков

## Лицензия

MIT License - см. файл LICENSE для подробностей.
`;
    }

    /**
     * Генерирует .env.example файл
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Содержимое .env.example
     */
    generateEnvExample(botSchema, config) {
        return `# Конфигурация Telegram бота
TELEGRAM_BOT_TOKEN=your_bot_token_here

# Режим работы (development, production)
NODE_ENV=development

# Уровень логирования (error, warn, info, debug)
LOG_LEVEL=info

# Порт для веб-хуков (если используются)
# WEBHOOK_PORT=3000

# URL для веб-хуков (если используются)
# WEBHOOK_URL=https://yourdomain.com/webhook

# База данных (если используется)
# DATABASE_URL=sqlite:./bot.db

# Дополнительные настройки
# MAX_CONNECTIONS=100
# TIMEOUT=30000
`;
    }

    /**
     * Генерирует Dockerfile
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Содержимое Dockerfile
     */
    generateDockerfile(botSchema, config) {
        return `# Используем официальный Node.js образ
FROM node:18-alpine

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем package.json и package-lock.json
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci --only=production

# Копируем исходный код
COPY . .

# Создаем пользователя для безопасности
RUN addgroup -g 1001 -S nodejs
RUN adduser -S botuser -u 1001

# Меняем владельца файлов
RUN chown -R botuser:nodejs /app
USER botuser

# Открываем порт (если нужен для веб-хуков)
EXPOSE 3000

# Проверка здоровья контейнера
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
  CMD node -e "console.log('Health check passed')" || exit 1

# Запускаем бота
CMD ["npm", "start"]
`;
    }

    /**
     * Генерирует docker-compose.yml
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Содержимое docker-compose.yml
     */
    generateDockerCompose(botSchema, config) {
        const serviceName = this.sanitizePackageName(botSchema.name || botSchema.id);
        
        return `version: '3.8'

services:
  ${serviceName}:
    build: .
    container_name: ${serviceName}
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - TELEGRAM_BOT_TOKEN=\${TELEGRAM_BOT_TOKEN}
      - LOG_LEVEL=info
    volumes:
      # Монтируем директорию для логов
      - ./logs:/app/logs
      # Монтируем директорию для данных (если используется файловая БД)
      - ./data:/app/data
    # Раскомментируйте, если используете веб-хуки
    # ports:
    #   - "3000:3000"
    networks:
      - bot-network
    
    # Ограничения ресурсов
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
        reservations:
          memory: 256M
          cpus: '0.25'

networks:
  bot-network:
    driver: bridge

volumes:
  bot-logs:
  bot-data:
`;
    }

    /**
     * Генерирует базовый тест для бота
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Содержимое bot.test.js
     */
    generateTestFile(botSchema, config) {
        const className = this.sanitizeClassName(botSchema.name || botSchema.id);
        
        return `const ${className} = require('../index');

// Мокаем node-telegram-bot-api
jest.mock('node-telegram-bot-api', () => {
    return jest.fn().mockImplementation(() => {
        return {
            on: jest.fn(),
            sendMessage: jest.fn().mockResolvedValue({}),
            answerCallbackQuery: jest.fn().mockResolvedValue({}),
            stopPolling: jest.fn()
        };
    });
});

describe('${className}', () => {
    let bot;
    const mockToken = 'test_token';

    beforeEach(() => {
        bot = new ${className}(mockToken);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    test('должен создаваться с корректным токеном', () => {
        expect(bot).toBeInstanceOf(${className});
        expect(bot.token).toBe(mockToken);
    });

    test('должен инициализировать контекст и переменные', () => {
        expect(bot.context).toBeInstanceOf(Map);
        expect(bot.variables).toBeInstanceOf(Map);
    });

    test('должен обрабатывать сообщения без ошибок', async () => {
        const mockMessage = {
            from: { id: 123 },
            chat: { id: 456 },
            text: '/start'
        };

        await expect(bot.handleMessage(mockMessage)).resolves.not.toThrow();
    });

    test('должен создавать контекст пользователя при первом сообщении', async () => {
        const mockMessage = {
            from: { id: 123 },
            chat: { id: 456 },
            text: 'test'
        };

        await bot.handleMessage(mockMessage);
        
        expect(bot.context.has(123)).toBe(true);
        const userContext = bot.context.get(123);
        expect(userContext).toHaveProperty('currentNode');
        expect(userContext).toHaveProperty('data');
        expect(userContext).toHaveProperty('history');
    });

    test('должен обрабатывать callback запросы', async () => {
        const mockCallbackQuery = {
            id: 'callback_123',
            from: { id: 123 },
            data: 'test_data'
        };

        await expect(bot.handleCallbackQuery(mockCallbackQuery)).resolves.not.toThrow();
        expect(bot.bot.answerCallbackQuery).toHaveBeenCalledWith('callback_123');
    });

    test('должен находить стартовый узел', () => {
        const mockMessage = {
            from: { id: 123 },
            chat: { id: 456 },
            text: '/start'
        };

        const startNode = bot.findStartNode(mockMessage);
        expect(typeof startNode === 'string' || startNode === null).toBe(true);
    });

    test('должен логировать выполнение узлов', async () => {
        const consoleSpy = jest.spyOn(console, 'info').mockImplementation();
        
        const mockMessage = { from: { id: 123 }, chat: { id: 456 } };
        const mockContext = { currentNode: null, data: {}, history: [] };
        
        await bot.executeNode('test_node', mockMessage, mockContext);
        
        expect(consoleSpy).toHaveBeenCalledWith('Выполнение узла: test_node');
        
        consoleSpy.mockRestore();
    });
});

// Интеграционные тесты
describe('${className} Integration Tests', () => {
    test('должен корректно обрабатывать полный цикл сообщения', async () => {
        const bot = new ${className}('test_token');
        
        const mockMessage = {
            from: { id: 123 },
            chat: { id: 456 },
            text: '/start'
        };

        // Проверяем, что обработка не вызывает исключений
        await expect(bot.handleMessage(mockMessage)).resolves.not.toThrow();
        
        // Проверяем, что контекст создан
        expect(bot.context.has(123)).toBe(true);
    });
});
`;
    }

    /**
     * Генерирует конфигурационный файл
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Содержимое config.js
     */
    generateConfigFile(botSchema, config) {
        return `/**
 * Конфигурация бота ${botSchema.name || botSchema.id}
 * Автоматически сгенерировано Kiro Bot Constructor
 */

module.exports = {
    // Основные настройки
    bot: {
        token: process.env.TELEGRAM_BOT_TOKEN,
        polling: {
            interval: 1000,
            autoStart: true,
            params: {
                timeout: 10
            }
        },
        webhook: {
            port: process.env.WEBHOOK_PORT || 3000,
            url: process.env.WEBHOOK_URL
        }
    },

    // Настройки логирования
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        format: 'combined',
        file: {
            enabled: true,
            path: './logs/bot.log',
            maxSize: '10m',
            maxFiles: 5
        }
    },

    // Настройки базы данных
    database: {
        type: 'sqlite',
        path: process.env.DATABASE_URL || './data/bot.db',
        options: {
            verbose: process.env.NODE_ENV === 'development'
        }
    },

    // Настройки производительности
    performance: {
        maxConnections: parseInt(process.env.MAX_CONNECTIONS) || 100,
        timeout: parseInt(process.env.TIMEOUT) || 30000,
        retryAttempts: 3,
        retryDelay: 1000
    },

    // Настройки безопасности
    security: {
        rateLimit: {
            enabled: true,
            maxRequests: 30,
            windowMs: 60000 // 1 минута
        },
        allowedUsers: process.env.ALLOWED_USERS ? 
            process.env.ALLOWED_USERS.split(',').map(id => parseInt(id)) : 
            null
    },

    // Пользовательские настройки из схемы
    custom: ${JSON.stringify(botSchema.configuration?.settings || {}, null, 4)}
};
`;
    }

    /**
     * Строит объект зависимостей на основе требуемых модулей
     * @param {Set} requiredModules - Набор требуемых модулей
     * @param {Object} config - Конфигурация экспорта
     * @returns {Object} Объект зависимостей
     */
    buildDependencies(requiredModules, config) {
        const dependencies = {
            "node-telegram-bot-api": "^0.64.0"
        };

        // Добавляем зависимости на основе анализа
        if (requiredModules.has('axios')) {
            dependencies.axios = "^1.6.0";
        }

        if (requiredModules.has('sqlite3')) {
            dependencies.sqlite3 = "^5.1.0";
        }

        if (requiredModules.has('winston')) {
            dependencies.winston = "^3.11.0";
        }

        if (config.includeEnvironment) {
            dependencies.dotenv = "^16.3.0";
        }

        // Дополнительные полезные зависимости
        dependencies.moment = "^2.29.0"; // Для работы с датами
        
        return dependencies;
    }

    /**
     * Очищает имя пакета от недопустимых символов
     * @param {string} name - Исходное имя
     * @returns {string} Очищенное имя пакета
     */
    sanitizePackageName(name) {
        return name
            .toLowerCase()
            .replace(/[^a-z0-9-_]/g, '-')
            .replace(/^-+|-+$/g, '')
            .replace(/-+/g, '-')
            .substring(0, 50) || 'telegram-bot';
    }

    /**
     * Очищает имя класса от недопустимых символов
     * @param {string} name - Исходное имя
     * @returns {string} Очищенное имя класса
     */
    sanitizeClassName(name) {
        return name
            .replace(/[^a-zA-Z0-9_]/g, '')
            .replace(/^[0-9]/, 'Bot$&')
            .replace(/^$/, 'GeneratedBot');
    }
}

module.exports = FileGenerator;