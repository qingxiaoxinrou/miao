/**
 * 数据库存储层 - 自动环境检测
 * 
 * 支持三种模式：
 * 1. 本地开发：内存存储（USE_MEMORY_STORAGE=true）
 * 2. Vercel 部署：Vercel KV（检测到 KV_REST_API_URL）
 * 3. 其他服务器：SQLite（默认）
 */

import { SmsRecord, AccessToken } from './types';

// 环境检测
const hasVercelKV = process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN;
const useMemoryStorage = process.env.USE_MEMORY_STORAGE === 'true';

// 选择存储类型
let storageType: 'memory' | 'sqlite' | 'vercel-kv';

if (useMemoryStorage) {
  storageType = 'memory';
  console.log('🔧 [存储层] 使用内存存储（开发模式）');
} else if (hasVercelKV) {
  storageType = 'vercel-kv';
  console.log('☁️ [存储层] 使用 Vercel KV');
} else {
  storageType = 'sqlite';
  console.log('💾 [存储层] 使用 SQLite');
}

// 动态导入存储实现
let storage: {
  saveSmsRecord: (record: Omit<SmsRecord, 'id' | 'createdAt'>) => Promise<SmsRecord>;
  getSmsRecordsByPhone: (phoneNumber: string, limit?: number) => Promise<SmsRecord[]>;
  createAccessToken: (phoneNumber: string, expiresAt: number, createdBy?: string) => Promise<AccessToken>;
  validateAccessToken: (token: string) => Promise<AccessToken | null>;
  getTokensByPhone: (phoneNumber: string) => Promise<AccessToken[]>;
  deleteAccessToken: (token: string) => Promise<boolean>;
  cleanupExpiredSms: (phoneNumber: string) => Promise<number>;
  getAllAccessTokens: () => Promise<AccessToken[]>;
};

// 根据存储类型加载对应的实现
if (storageType === 'memory') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  storage = require('./local-storage');
} else if (storageType === 'sqlite') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  storage = require('./sqlite-storage');
} else {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  storage = require('./vercel-kv-storage');
}

// 导出统一接口
export const saveSmsRecord = (record: Omit<SmsRecord, 'id' | 'createdAt'>) => 
  storage.saveSmsRecord(record);

export const getSmsRecordsByPhone = (phoneNumber: string, limit?: number) => 
  storage.getSmsRecordsByPhone(phoneNumber, limit);

export const createAccessToken = (phoneNumber: string, expiresAt: number, createdBy?: string) => 
  storage.createAccessToken(phoneNumber, expiresAt, createdBy);

export const validateAccessToken = (token: string) => 
  storage.validateAccessToken(token);

export const getTokensByPhone = (phoneNumber: string) => 
  storage.getTokensByPhone(phoneNumber);

export const deleteAccessToken = (token: string) => 
  storage.deleteAccessToken(token);

export const cleanupExpiredSms = (phoneNumber: string) => 
  storage.cleanupExpiredSms(phoneNumber);

export const getAllAccessTokens = () => 
  storage.getAllAccessTokens();