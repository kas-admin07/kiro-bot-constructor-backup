const NodeDictionary = require('../data/node-dictionary');

/**
 * Модуль валидации схем ботов перед экспортом
 * Отвечает за проверку корректности структуры и данных
 */
class ExportValidation {
  constructor() {
    this.dictionary = new NodeDictionary();
  }

  /**
   * Валидация схемы бота перед экспортом
   * @param {Object} botSchema - Схема бота для валидации
   * @returns {Object} Результат валидации с ошибками и предупреждениями
   */
  validateBotSchema(botSchema) {
    const errors = [];
    const warnings = [];
    
    // Проверка базовой структуры
    if (!botSchema) {
      errors.push('Схема бота не предоставлена');
      return { isValid: false, errors, warnings };
    }
    
    // Проверка обязательных полей верхнего уровня
    if (!botSchema.id) {
      errors.push('Отсутствует ID бота');
    }
    
    if (!botSchema.name) {
      warnings.push('Отсутствует название бота');
    }
    
    // Проверка токена
    if (!botSchema.token && !botSchema.tokenPlaceholder) {
      warnings.push('Отсутствует токен бота или плейсхолдер токена');
    }
    
    // Проверка конфигурации
    if (!botSchema.configuration) {
      errors.push('Отсутствует конфигурация бота');
      return { isValid: false, errors, warnings };
    }
    
    const config = botSchema.configuration;
    
    // Проверка узлов (nodes)
    if (!config.nodes || !Array.isArray(config.nodes)) {
      errors.push('Конфигурация должна содержать массив узлов (nodes)');
      return { isValid: false, errors, warnings };
    }
    
    if (config.nodes.length === 0) {
      warnings.push('Конфигурация не содержит узлов');
    }
    
    // Проверка соединений (connections)
    if (!config.connections || !Array.isArray(config.connections)) {
      warnings.push('Конфигурация не содержит соединений между узлами');
    }
    
    // Валидация каждого узла
    const nodeValidation = this._validateNodes(config.nodes);
    errors.push(...nodeValidation.errors);
    warnings.push(...nodeValidation.warnings);
    
    // Валидация соединений
    if (config.connections) {
      const connectionValidation = this._validateConnections(config.connections, config.nodes);
      errors.push(...connectionValidation.errors);
      warnings.push(...connectionValidation.warnings);
    }
    
    // Проверка стартового узла
    const startNodeValidation = this._validateStartNode(config.nodes);
    errors.push(...startNodeValidation.errors);
    warnings.push(...startNodeValidation.warnings);
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Валидация узлов схемы
   * @private
   */
  _validateNodes(nodes) {
    const errors = [];
    const warnings = [];
    const nodeIds = new Set();
    
    nodes.forEach((node, index) => {
      // Проверка обязательных полей узла
      if (!node.id) {
        errors.push(`Узел ${index} не имеет ID`);
      } else {
        // Проверка уникальности ID
        if (nodeIds.has(node.id)) {
          errors.push(`Дублирующийся ID узла: ${node.id}`);
        }
        nodeIds.add(node.id);
      }
      
      if (!node.type) {
        errors.push(`Узел ${node.id || index} не имеет типа`);
      } else {
        // Проверка существования типа в словаре
        const nodeInfo = this.dictionary.getNode(node.type);
        if (!nodeInfo) {
          warnings.push(`Неизвестный тип узла: ${node.type} (узел ${node.id})`);
        }
      }
      
      // Проверка данных узла
      if (node.data) {
        const dataValidation = this._validateNodeData(node);
        errors.push(...dataValidation.errors);
        warnings.push(...dataValidation.warnings);
      }
    });
    
    return { errors, warnings };
  }

  /**
   * Валидация данных конкретного узла
   * @private
   */
  _validateNodeData(node) {
    const errors = [];
    const warnings = [];
    
    // Получаем информацию о типе узла из словаря
    const nodeInfo = this.dictionary.getNode(node.type);
    if (!nodeInfo) {
      return { errors, warnings };
    }
    
    // Проверяем обязательные поля для конкретного типа узла
    if (nodeInfo.requiredFields) {
      nodeInfo.requiredFields.forEach(field => {
        if (!node.data[field]) {
          errors.push(`Узел ${node.id} (${node.type}) не содержит обязательное поле: ${field}`);
        }
      });
    }
    
    return { errors, warnings };
  }

  /**
   * Валидация соединений между узлами
   * @private
   */
  _validateConnections(connections, nodes) {
    const errors = [];
    const warnings = [];
    const nodeIds = new Set(nodes.map(node => node.id));
    
    connections.forEach((connection, index) => {
      if (!connection.source) {
        errors.push(`Соединение ${index} не имеет источника`);
      } else if (!nodeIds.has(connection.source)) {
        errors.push(`Соединение ${index} ссылается на несуществующий узел-источник: ${connection.source}`);
      }
      
      if (!connection.target) {
        errors.push(`Соединение ${index} не имеет цели`);
      } else if (!nodeIds.has(connection.target)) {
        errors.push(`Соединение ${index} ссылается на несуществующий узел-цель: ${connection.target}`);
      }
    });
    
    return { errors, warnings };
  }

  /**
   * Валидация стартового узла
   * @private
   */
  _validateStartNode(nodes) {
    const errors = [];
    const warnings = [];
    
    const startNodes = nodes.filter(node => 
      node.type === 'start' || 
      node.data?.isStart === true ||
      node.isStart === true
    );
    
    if (startNodes.length === 0) {
      errors.push('Схема не содержит стартового узла');
    } else if (startNodes.length > 1) {
      warnings.push(`Схема содержит несколько стартовых узлов: ${startNodes.map(n => n.id).join(', ')}`);
    }
    
    return { errors, warnings };
  }
}

module.exports = ExportValidation;