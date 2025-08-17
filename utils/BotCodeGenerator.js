const NodeDictionary = require('../data/node-dictionary');
const ExecutionEngine = require('./ExecutionEngine');
const fs = require('fs');
const path = require('path');

/**
 * Генератор кода ботов с поддержкой различных форматов экспорта
 * Выделен из routes/export.js для улучшения производительности и модульности
 */
class BotCodeGenerator {
    constructor() {
        this.dictionary = new NodeDictionary();
        this.logger = console;
    }

    /**
     * Генерирует оптимизированный код бота с использованием ExecutionEngine
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Сгенерированный код бота
     */
    generateOptimizedBotCode(botSchema, config) {
        try {
            // Создаем временный экземпляр ExecutionEngine для анализа схемы
            const mockBotInstance = {
                id: botSchema.id,
                config: botSchema.configuration,
                bot: null // Не нужен для анализа
            };

            const executionEngine = new ExecutionEngine(mockBotInstance);

            // Анализируем схему через ExecutionEngine
            const schemaAnalysis = this.analyzeSchemaWithExecutionEngine(botSchema, executionEngine);

            // Генерируем импорты на основе анализа
            const imports = this.generateImports(botSchema, config, schemaAnalysis);

            // Генерируем класс бота с интеграцией ExecutionEngine
            const botClass = this.generateBotClass(botSchema, config, schemaAnalysis);

            // Генерируем точку входа
            const entryPoint = this.generateEntryPoint(botSchema, config);

            return `${imports}\n\n${botClass}\n\n${entryPoint}`;
        } catch (error) {
            this.logger.error('Ошибка генерации оптимизированного кода:', error.message);
            throw error;
        }
    }

    /**
     * Анализирует схему бота с использованием ExecutionEngine
     * @param {Object} botSchema - Схема бота
     * @param {ExecutionEngine} executionEngine - Экземпляр движка выполнения
     * @returns {Object} Результат анализа схемы
     */
    analyzeSchemaWithExecutionEngine(botSchema, executionEngine) {
        const analysis = {
            nodeTypes: new Set(),
            requiredModules: new Set(),
            hasInlineKeyboards: false,
            hasFileOperations: false,
            hasHttpRequests: false,
            hasDatabaseOperations: false,
            startNodes: [],
            connectionMap: new Map(),
            nodeHandlers: new Map()
        };

        if (!botSchema.configuration || !botSchema.configuration.nodes) {
            return analysis;
        }

        const nodes = botSchema.configuration.nodes;
        const connections = botSchema.configuration.connections || [];

        // Анализируем узлы
        nodes.forEach(node => {
            const nodeKey = this.mapNodeTypeToNodeDictionary(node.type);
            const nodeDefinition = this.dictionary.getNode(nodeKey);

            if (nodeDefinition) {
                analysis.nodeTypes.add(nodeDefinition.category);
                analysis.nodeHandlers.set(node.id, {
                    node,
                    definition: nodeDefinition,
                    key: nodeKey
                });

                // Определяем стартовые узлы
                if (nodeDefinition.category === 'triggers' || node.type === 'entry-point') {
                    analysis.startNodes.push(node);
                }

                // Анализируем требуемые модули
                this.analyzeRequiredModules(nodeDefinition, analysis);
            }
        });

        // Строим карту соединений
        connections.forEach(connection => {
            if (!analysis.connectionMap.has(connection.sourceNodeId)) {
                analysis.connectionMap.set(connection.sourceNodeId, []);
            }
            analysis.connectionMap.get(connection.sourceNodeId).push(connection);
        });

        return analysis;
    }

    /**
     * Анализирует требуемые модули на основе определения узла
     * @param {Object} nodeDefinition - Определение узла из словаря
     * @param {Object} analysis - Объект анализа для обновления
     */
    analyzeRequiredModules(nodeDefinition, analysis) {
        // Базовые модули
        analysis.requiredModules.add('node-telegram-bot-api');

        // Анализируем по категориям
        switch (nodeDefinition.category) {
            case 'messages':
                if (nodeDefinition.key.includes('PHOTO') || nodeDefinition.key.includes('FILE')) {
                    analysis.hasFileOperations = true;
                    analysis.requiredModules.add('fs');
                    analysis.requiredModules.add('path');
                }
                if (nodeDefinition.key.includes('KEYBOARD')) {
                    analysis.hasInlineKeyboards = true;
                }
                break;

            case 'data':
                if (nodeDefinition.key.includes('HTTP')) {
                    analysis.hasHttpRequests = true;
                    analysis.requiredModules.add('axios');
                }
                if (nodeDefinition.key.includes('DATABASE')) {
                    analysis.hasDatabaseOperations = true;
                    analysis.requiredModules.add('sqlite3');
                }
                if (nodeDefinition.key.includes('SAVE') || nodeDefinition.key.includes('LOAD')) {
                    analysis.requiredModules.add('fs');
                    analysis.requiredModules.add('path');
                }
                break;
        }
    }

    /**
     * Генерирует импорты на основе анализа схемы
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @param {Object} schemaAnalysis - Результат анализа схемы
     * @returns {string} Строка с импортами
     */
    generateImports(botSchema, config, schemaAnalysis) {
        const imports = [];

        // Основные импорты
        imports.push("const TelegramBot = require('node-telegram-bot-api');");

        // Условные импорты на основе анализа
        if (schemaAnalysis.hasFileOperations) {
            imports.push("const fs = require('fs');");
            imports.push("const path = require('path');");
        }

        if (schemaAnalysis.hasHttpRequests) {
            imports.push("const axios = require('axios');");
        }

        if (schemaAnalysis.hasDatabaseOperations) {
            imports.push("const sqlite3 = require('sqlite3').verbose();");
        }

        // Дополнительные импорты из конфигурации
        if (config.includeLogging) {
            imports.push("const winston = require('winston');");
        }

        if (config.includeEnvironment) {
            imports.push("require('dotenv').config();");
        }

        return imports.join('\n');
    }

    /**
     * Генерирует класс бота
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @param {Object} schemaAnalysis - Результат анализа схемы
     * @returns {string} Код класса бота
     */
    generateBotClass(botSchema, config, schemaAnalysis) {
        const className = this.sanitizeClassName(botSchema.name || botSchema.id);
        const timestamp = new Date().toISOString();

        return `/**
 * Автоматически сгенерированный бот: ${botSchema.name || botSchema.id}
 * Сгенерирован: ${timestamp}
 * Узлов в схеме: ${schemaAnalysis.nodeHandlers.size}
 */
class ${className} {
    constructor(token) {
        this.token = token;
        this.bot = new TelegramBot(token, { polling: true });
        this.context = new Map(); // Контекст пользователей
        this.variables = new Map(); // Переменные бота
        this.logger = console;
        
        this.setupEventHandlers();
        this.logger.info('Бот ${botSchema.name || botSchema.id} инициализирован');
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventHandlers() {
        // Обработчик текстовых сообщений
        this.bot.on('message', async (message) => {
            try {
                await this.handleMessage(message);
            } catch (error) {
                this.logger.error('Ошибка обработки сообщения:', error);
                await this.bot.sendMessage(message.chat.id, 'Произошла ошибка при обработке сообщения.');
            }
        });

        // Обработчик callback запросов
        this.bot.on('callback_query', async (callbackQuery) => {
            try {
                await this.handleCallbackQuery(callbackQuery);
            } catch (error) {
                this.logger.error('Ошибка обработки callback:', error);
            }
        });
    }

    /**
     * Обработка входящих сообщений
     * @param {Object} message - Объект сообщения Telegram
     */
    async handleMessage(message) {
        const userId = message.from.id;
        const chatId = message.chat.id;
        
        // Инициализируем контекст пользователя
        if (!this.context.has(userId)) {
            this.context.set(userId, {
                currentNode: null,
                data: {},
                history: []
            });
        }

        const userContext = this.context.get(userId);
        
        // Определяем стартовый узел или текущий узел
        let targetNode = userContext.currentNode;
        if (!targetNode) {
            targetNode = this.findStartNode(message);
        }

        if (targetNode) {
            await this.executeNode(targetNode, message, userContext);
        } else {
            await this.bot.sendMessage(chatId, 'Команда не распознана.');
        }
    }

    /**
     * Обработка callback запросов
     * @param {Object} callbackQuery - Объект callback запроса
     */
    async handleCallbackQuery(callbackQuery) {
        const userId = callbackQuery.from.id;
        const data = callbackQuery.data;
        
        // Логика обработки callback запросов
        await this.bot.answerCallbackQuery(callbackQuery.id);
    }

    /**
     * Поиск стартового узла
     * @param {Object} message - Объект сообщения
     * @returns {string|null} ID стартового узла
     */
    findStartNode(message) {
        // Логика поиска стартового узла на основе анализа
        const startNodes = ${JSON.stringify(schemaAnalysis.startNodes.map(n => n.id))};
        return startNodes.length > 0 ? startNodes[0] : null;
    }

    /**
     * Выполнение узла
     * @param {string} nodeId - ID узла для выполнения
     * @param {Object} message - Объект сообщения
     * @param {Object} userContext - Контекст пользователя
     */
    async executeNode(nodeId, message, userContext) {
        // Базовая логика выполнения узла
        this.logger.info(\`Выполнение узла: \${nodeId}\`);
        
        // Здесь будет сгенерированная логика для каждого узла
        // на основе schemaAnalysis.nodeHandlers
    }
}

module.exports = ${className};`;
    }

    /**
     * Генерирует точку входа для бота
     * @param {Object} botSchema - Схема бота
     * @param {Object} config - Конфигурация экспорта
     * @returns {string} Код точки входа
     */
    generateEntryPoint(botSchema, config) {
        const className = this.sanitizeClassName(botSchema.name || botSchema.id);
        
        return `// Точка входа для бота
if (require.main === module) {
    const token = process.env.TELEGRAM_BOT_TOKEN || '${botSchema.token || 'YOUR_BOT_TOKEN'}';
    
    if (!token || token === 'YOUR_BOT_TOKEN') {
        console.error('Ошибка: Не указан токен бота. Установите переменную окружения TELEGRAM_BOT_TOKEN');
        process.exit(1);
    }
    
    const bot = new ${className}(token);
    console.log('Бот запущен...');
    
    // Обработка завершения процесса
    process.on('SIGINT', () => {
        console.log('Остановка бота...');
        bot.bot.stopPolling();
        process.exit(0);
    });
}`;
    }

    /**
     * Сопоставление типов узлов между визуальным редактором и NodeDictionary
     * @param {string} visualEditorType - Тип узла из визуального редактора
     * @returns {string} Соответствующий ключ в NodeDictionary
     */
    mapNodeTypeToNodeDictionary(visualEditorType) {
        const typeMapping = {
            // Триггеры и стартовые узлы
            'entry-point': 'START',
            'start': 'START',
            'trigger-command': 'COMMAND_TRIGGER',
            'command-trigger': 'COMMAND_TRIGGER',
            'message-trigger': 'MESSAGE_TRIGGER',
            'webhook-trigger': 'WEBHOOK_TRIGGER',
            
            // Сообщения
            'message': 'SEND_MESSAGE',
            'send-message': 'SEND_MESSAGE',
            'send-photo': 'SEND_PHOTO',
            'photo': 'SEND_PHOTO',
            'inline-keyboard': 'INLINE_KEYBOARD',
            'keyboard': 'REGULAR_KEYBOARD',
            'regular-keyboard': 'REGULAR_KEYBOARD',
            'edit-message': 'EDIT_MESSAGE',
            
            // Условия
            'text-condition': 'TEXT_CONDITION',
            'condition': 'TEXT_CONDITION',
            'user-condition': 'USER_CONDITION',
            'switch-condition': 'SWITCH_CONDITION',
            'switch': 'SWITCH_CONDITION',
            
            // Данные
            'save-data': 'SAVE_DATA',
            'load-data': 'LOAD_DATA',
            'http-request': 'HTTP_REQUEST',
            'api-request': 'HTTP_REQUEST',
            'database-query': 'DATABASE_QUERY',
            'db-query': 'DATABASE_QUERY'
        };
        
        return typeMapping[visualEditorType] || visualEditorType.toUpperCase();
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

    /**
     * Интерполяция параметров узла в шаблон кода
     * @param {string} codeTemplate - Шаблон кода узла
     * @param {Object} nodeData - Данные узла
     * @returns {string} Код с интерполированными параметрами
     */
    interpolateNodeParameters(codeTemplate, nodeData) {
        if (!codeTemplate || typeof codeTemplate !== 'string') {
            return null;
        }
        
        let interpolatedCode = codeTemplate;
        
        // Заменяем params.* на значения из nodeData
        Object.keys(nodeData).forEach(key => {
            const value = nodeData[key];
            const paramPattern = new RegExp(`params\\.${key}`, 'g');
            
            // Обрабатываем разные типы значений
            let replacement;
            if (typeof value === 'string') {
                replacement = `'${value.replace(/'/g, "\\'")}';`;
            } else if (typeof value === 'boolean') {
                replacement = value.toString();
            } else if (typeof value === 'number') {
                replacement = value.toString();
            } else if (value === null || value === undefined) {
                replacement = 'null';
            } else {
                replacement = JSON.stringify(value);
            }
            
            interpolatedCode = interpolatedCode.replace(paramPattern, replacement);
        });
        
        // Заменяем оставшиеся params.* на значения по умолчанию или null
        interpolatedCode = interpolatedCode.replace(/params\.(\w+)/g, (match, paramName) => {
            this.logger.warn('Параметр ' + paramName + ' не найден в данных узла, используется null');
            return 'null';
        });
        
        return interpolatedCode;
    }
}

module.exports = BotCodeGenerator;