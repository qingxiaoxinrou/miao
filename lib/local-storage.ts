/**
 * 本地开发用的内存存储
 * 仅用于开发测试，生产环境使用 Vercel KV
 */

import { SmsRecord, AccessToken } from './types';
import { nanoid } from 'nanoid';

// 内存存储
const smsStore = new Map<string, SmsRecord>();
const smsListStore = new Map<string, string[]>(); // phoneNumber -> smsIds
const tokenStore = new Map<string, AccessToken>();
const phoneTokensStore = new Map<string, Set<string>>(); // phoneNumber -> tokens

/**
 * 保存短信记录
 */
export async function saveSmsRecord(record: Omit<SmsRecord, 'id' | 'createdAt'>): Promise<SmsRecord> {
  const id = nanoid();
  const createdAt = Date.now();
  const fullRecord: SmsRecord = { ...record, id, createdAt };
  
  const { phoneNumber } = record;
  
  // 保存短信记录
  smsStore.set(`${phoneNumber}:${id}`, fullRecord);
  
  // 添加到手机号的短信列表
  if (!smsListStore.has(phoneNumber)) {
    smsListStore.set(phoneNumber, []);
  }
  const list = smsListStore.get(phoneNumber)!;
  list.unshift(id); // 添加到开头（最新的）
  
  // 只保留最近50条
  if (list.length > 50) {
    const removed = list.splice(50);
    removed.forEach(rmId => smsStore.delete(`${phoneNumber}:${rmId}`));
  }
  
  console.log(`✅ [本地存储] 保存短信: ${phoneNumber} - ${record.verificationCode || '无验证码'}`);
  
  return fullRecord;
}

/**
 * 获取指定手机号的短信记录列表
 */
export async function getSmsRecordsByPhone(
  phoneNumber: string,
  limit: number = 50
): Promise<SmsRecord[]> {
  const list = smsListStore.get(phoneNumber) || [];
  const limitedList = list.slice(0, limit);
  
  const records = limitedList
    .map(id => smsStore.get(`${phoneNumber}:${id}`))
    .filter((record): record is SmsRecord => record !== undefined);
  
  console.log(`📋 [本地存储] 获取短信列表: ${phoneNumber} - ${records.length}条`);
  
  return records;
}

/**
 * 创建访问令牌
 */
export async function createAccessToken(
  phoneNumber: string,
  expiresAt: number,
  createdBy?: string
): Promise<AccessToken> {
  const token = nanoid(32);
  const createdAt = Date.now();
  
  const tokenData: AccessToken = {
    token,
    phoneNumber,
    expiresAt,
    createdAt,
    createdBy,
  };
  
  // 保存令牌
  tokenStore.set(token, tokenData);
  
  // 添加到手机号的令牌列表
  if (!phoneTokensStore.has(phoneNumber)) {
    phoneTokensStore.set(phoneNumber, new Set());
  }
  phoneTokensStore.get(phoneNumber)!.add(token);
  
  console.log(`🔑 [本地存储] 创建令牌: ${phoneNumber} - ${token.substring(0, 8)}...`);
  
  return tokenData;
}

/**
 * 验证访问令牌
 */
export async function validateAccessToken(token: string): Promise<AccessToken | null> {
  const tokenData = tokenStore.get(token);
  
  if (!tokenData) {
    console.log(`❌ [本地存储] 令牌不存在: ${token.substring(0, 8)}...`);
    return null;
  }
  
  // 检查是否过期
  if (Date.now() > tokenData.expiresAt) {
    tokenStore.delete(token);
    console.log(`⏰ [本地存储] 令牌已过期: ${token.substring(0, 8)}...`);
    return null;
  }
  
  console.log(`✅ [本地存储] 令牌有效: ${token.substring(0, 8)}...`);
  
  return tokenData;
}

/**
 * 获取手机号的所有有效令牌
 */
export async function getTokensByPhone(phoneNumber: string): Promise<AccessToken[]> {
  const tokens = phoneTokensStore.get(phoneNumber) || new Set();
  
  const validTokens: AccessToken[] = [];
  
  for (const token of tokens) {
    const tokenData = tokenStore.get(token);
    if (tokenData && Date.now() <= tokenData.expiresAt) {
      validTokens.push(tokenData);
    } else {
      // 清理过期令牌
      tokens.delete(token);
      tokenStore.delete(token);
    }
  }
  
  console.log(`📋 [本地存储] 获取令牌列表: ${phoneNumber} - ${validTokens.length}个`);
  
  return validTokens;
}

/**
 * 删除令牌
 */
export async function deleteAccessToken(token: string): Promise<boolean> {
  const tokenData = tokenStore.get(token);
  
  if (!tokenData) {
    return false;
  }
  
  // 从手机号的令牌列表中移除
  const tokens = phoneTokensStore.get(tokenData.phoneNumber);
  if (tokens) {
    tokens.delete(token);
  }
  
  // 删除令牌
  tokenStore.delete(token);
  
  console.log(`🗑️ [本地存储] 删除令牌: ${token.substring(0, 8)}...`);
  
  return true;
}

/**
 * 清理过期的短信记录
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function cleanupExpiredSms(phoneNumber: string): Promise<number> {
  // 内存存储自动限制了数量，无需额外清理
  return 0;
}

/**
 * 获取所有访问令牌（包括过期的）
 */
export async function getAllAccessTokens(): Promise<AccessToken[]> {
  const allTokens: AccessToken[] = [];
  
  for (const tokenData of tokenStore.values()) {
    allTokens.push(tokenData);
  }
  
  console.log(`📋 [本地存储] 获取所有令牌: ${allTokens.length}个`);
  
  return allTokens;
}

// 开发环境提示
console.log('💡 [本地存储] 使用内存存储模式，数据在服务重启后会丢失');
