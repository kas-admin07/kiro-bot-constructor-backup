/**
 * @fileindex 02.05.01
 * @module ExportRoutes
 * @description Маршруты для экспорта ботов в различные форматы
 * @version 2.0
 * @author Kiro AI Assistant
 * @see docs/05-api/02-export-endpoints.md
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Импорт утилит
const BotCodeGenerator = require('../utils/BotCodeGenerator');
const { validateBotSchema } = require('../utils/SchemaValidator');
const Logger = require('../utils/Logger');

const logger = new Logger('ExportRoutes');

/**
 * Генерирует класс бота для Node.js
 * @param {Object} botSchema - Схема бота
 * @param {Object} nodeDictionary - Словарь узлов
 * @returns {string} Сгенерированный код класса
 */
function generateBotClass(botSchema, nodeDictionary) {
    const botCodeGenerator = new BotCodeGenerator(botSchema, nodeDictionary);
    return botCodeGenerator.generateBotClass();
}

/**
 * Генерирует код выполнения потока для бота
 * @param {Object} botSchema - Схема бота
 * @param {Object} nodeDictionary - Словарь узлов
 * @returns {string} Сгенерированный код выполнения
 */
function generateFlowExecution(botSchema, nodeDictionary) {
    const botCodeGenerator = new BotCodeGenerator(botSchema, nodeDictionary);
    return botCodeGenerator.generateFlowExecution();
}

// Экспорт в Node.js
router.post('/nodejs', async (req, res) => {
    try {
        const { botSchema, format = 'zip' } = req.body;
        
        if (!botSchema) {
            return res.status(400).json({ error: 'Схема бота не предоставлена' });
        }

        // Валидация схемы
        const validation = validateBotSchema(botSchema);
        if (!validation.isValid) {
            return res.status(400).json({ 
                error: 'Невалидная схема бота', 
                details: validation.errors 
            });
        }

        // Загружаем словарь узлов
        const nodeDictionaryPath = path.join(__dirname, '../data/node-dictionary/index.js');
        const nodeDictionary = require(nodeDictionaryPath);

        const botCodeGenerator = new BotCodeGenerator(botSchema, nodeDictionary);
        const result = await botCodeGenerator.exportToNodeJS(format);

        if (format === 'zip') {
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', `attachment; filename="${botSchema.name || 'bot'}.zip"`);
            res.send(result);
        } else {
            res.json(result);
        }

        logger.info(`Бот экспортирован в Node.js: ${botSchema.name}`);
    } catch (error) {
        logger.error('Ошибка экспорта в Node.js:', error);
        res.status(500).json({ error: 'Ошибка экспорта бота' });
    }
});

// Экспорт в Python
router.post('/python', async (req, res) => {
    try {
        const { botSchema, format = 'zip' } = req.body;
        
        if (!botSchema) {
            return res.status(400).json({ error: 'Схема бота не предоставлена' });
        }

        // Валидация схемы
        const validation = validateBotSchema(botSchema);
        if (!validation.isValid) {
            return res.status(400).json({ 
                error: 'Невалидная схема бота', 
                details: validation.errors 
            });
        }

        // Загружаем словарь узлов
        const nodeDictionaryPath = path.join(__dirname, '../data/node-dictionary/index.js');
        const nodeDictionary = require(nodeDictionaryPath);

        const botCodeGenerator = new BotCodeGenerator(botSchema, nodeDictionary);
        const result = await botCodeGenerator.exportToPython(format);

        if (format === 'zip') {
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', `attachment; filename="${botSchema.name || 'bot'}.zip"`);
            res.send(result);
        } else {
            res.json(result);
        }

        logger.info(`Бот экспортирован в Python: ${botSchema.name}`);
    } catch (error) {
        logger.error('Ошибка экспорта в Python:', error);
        res.status(500).json({ error: 'Ошибка экспорта бота' });
    }
});

// Получение доступных форматов экспорта
router.get('/formats', (req, res) => {
    res.json({
        formats: [
            {
                id: 'nodejs',
                name: 'Node.js',
                description: 'Экспорт в Node.js с использованием node-telegram-bot-api',
                extensions: ['zip', 'json']
            },
            {
                id: 'python',
                name: 'Python',
                description: 'Экспорт в Python с использованием pyTelegramBotAPI',
                extensions: ['zip', 'json']
            }
        ]
    });
});

module.exports = router;