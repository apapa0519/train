import { readFileSync } from 'fs';
import { load } from 'js-yaml';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * 加载 YAML 配置，支持环境变量替换 ${VAR}
 * @param {string} configPath - 配置文件路径（默认 openspec/config.yaml）
 * @returns {object} 解析后的配置对象
 */
export function loadConfig(configPath) {
  const path = configPath || process.env.CONFIG_PATH || resolve(__dirname, '../openspec/config.yaml');
  
  try {
    const fileContent = readFileSync(path, 'utf8');
    const config = load(fileContent);
    
    // 递归替换所有 ${VAR} 为 process.env.VAR
    return replaceEnvVars(config);
  } catch (error) {
    console.error(`Failed to load config from ${path}:`, error.message);
    throw error;
  }
}

/**
 * 递归替换配置中的环境变量占位符
 * @param {any} obj - 配置对象或值
 * @returns {any} 替换后的对象或值
 */
function replaceEnvVars(obj) {
  if (typeof obj === 'string') {
    // 匹配 ${VAR_NAME} 格式
    return obj.replace(/\$\{([^}]+)\}/g, (match, varName) => {
      const envValue = process.env[varName];
      if (envValue === undefined) {
        console.warn(`Environment variable ${varName} not set, keeping placeholder`);
        return match;
      }
      return envValue;
    });
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => replaceEnvVars(item));
  }
  
  if (obj !== null && typeof obj === 'object') {
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = replaceEnvVars(value);
    }
    return result;
  }
  
  return obj;
}
