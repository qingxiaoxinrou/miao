/**
 * Vercel KV 存储实现（生产环境）
 */

import { kv } from '@vercel/kv';
import { SmsRecord, AccessToken } from './types';
import { nanoid } from 'nanoid';

// KV 数据存储键名规则：
// - sms:{phoneNumber}:{id} - 单条短信记录
// - sms:list:{phoneNumber} - 手机号的短信ID列表（有序集合，按时间排序）
// - token:{token} - 访问令牌信息
// - phone:tokens:{phoneNumber} - 手机号关联的所有令牌列表

/**
 * 保存短信记录
 */
export async function saveSmsRecord(record: Omit<SmsRecord, 'id' | 'createdAt'>): Promise<SmsRecord> {
  const id = nanoid();
  const createdAt = Date.now();
  const fullRecord: SmsRecord = { ...record, id, createdAt };
  
  const { phoneNumber } = record;
  
  // 保存短信记录
  await kv.set(`sms:${phoneNumber}:${id}`, fullRecord);
  
  // 添加到该手机号的短信列表（使用有序集合，按创建时间排序）
  await kv.zadd(`sms:list:${phoneNumber}`, {
    score: createdAt,
    member: id,
  });
  
  // 设置过期时间（7天后自动删除）
  await kv.expire(`sms:${phoneNumber}:${id}`, 7 * 24 * 60 * 60);
  
  return fullRecord;
}

/**
 * 获取指定手机号的短信记录列表（按时间倒序）
 */
export async function getSmsRecordsByPhone(
  phoneNumber: string,
  limit: number = 50
): Promise<SmsRecord[]> {
  // 从有序集合中获取最新的短信ID（倒序）
  const smsIds = await kv.zrange(`sms:list:${phoneNumber}`, 0, limit - 1, {
    rev: true, // 倒序
  }) as string[];
  
  if (!smsIds.length) {
    return [];
  }
  
  // 批量获取短信详情
  const keys = smsIds.map(id => `sms:${phoneNumber}:${id}`);
  const records = await kv.mget<SmsRecord[]>(...keys);
  
  // 过滤掉可能已过期的记录
  return records.filter((record): record is SmsRecord => record !== null);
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
  
  // 保存令牌信息
  await kv.set(`token:${token}`, tokenData);
  
  // 添加到手机号的令牌列表
  await kv.sadd(`phone:tokens:${phoneNumber}`, token);
  
  // 设置过期时间
  const expiresInSeconds = Math.floor((expiresAt - Date.now()) / 1000);
  if (expiresInSeconds > 0) {
    await kv.expire(`token:${token}`, expiresInSeconds);
  }
  
  return tokenData;
}

/**
 * 验证访问令牌
 */
export async function validateAccessToken(token: string): Promise<AccessToken | null> {
  const tokenData = await kv.get<AccessToken>(`token:${token}`);
  
  if (!tokenData) {
    return null;
  }
  
  // 检查是否过期
  if (Date.now() > tokenData.expiresAt) {
    await kv.del(`token:${token}`);
    return null;
  }
  
  return tokenData;
}

/**
 * 获取手机号的所有有效令牌
 */
export async function getTokensByPhone(phoneNumber: string): Promise<AccessToken[]> {
  const tokens = await kv.smembers(`phone:tokens:${phoneNumber}`) as string[];
  
  if (!tokens.length) {
    return [];
  }
  
  // 批量获取令牌详情
  const keys = tokens.map(token => `token:${token}`);
  const tokenDataList = await kv.mget<AccessToken[]>(...keys);
  
  // 过滤掉已过期的令牌
  const validTokens = tokenDataList.filter(
    (tokenData): tokenData is AccessToken => 
      tokenData !== null && Date.now() <= tokenData.expiresAt
  );
  
  return validTokens;
}

/**
 * 删除令牌
 */
export async function deleteAccessToken(token: string): Promise<boolean> {
  const tokenData = await kv.get<AccessToken>(`token:${token}`);
  
  if (!tokenData) {
    return false;
  }
  
  // 从手机号的令牌列表中移除
  await kv.srem(`phone:tokens:${tokenData.phoneNumber}`, token);
  
  // 删除令牌
  await kv.del(`token:${token}`);
  
  return true;
}

/**
 * 清理过期的短信记录（可以通过 Vercel Cron Job 定期调用）
 */
export async function cleanupExpiredSms(phoneNumber: string): Promise<number> {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  
  // 获取过期的短信ID
  const expiredIds = await kv.zrange(
    `sms:list:${phoneNumber}`,
    0,
    sevenDaysAgo,
    {
      byScore: true,
    }
  ) as string[];
  
  if (!expiredIds.length) {
    return 0;
  }
  
  // 批量删除
  const keys = expiredIds.map(id => `sms:${phoneNumber}:${id}`);
  await kv.del(...keys);
  
  // 从列表中移除
  await kv.zremrangebyscore(`sms:list:${phoneNumber}`, 0, sevenDaysAgo);
  
  return expiredIds.length;
}

/**
 * 获取所有访问令牌（包括过期的）
 */
export async function getAllAccessTokens(): Promise<AccessToken[]> {
  // 获取所有 token: 开头的键
  const keys = await kv.keys('token:*') as string[];
  
  if (!keys.length) {
    return [];
  }
  
  // 批量获取令牌详情
  const tokenDataList = await kv.mget<AccessToken[]>(...keys);
  
  // 过滤掉 null 值
  const tokens = tokenDataList.filter(
    (tokenData): tokenData is AccessToken => tokenData !== null
  );
  
  // 按创建时间倒序排序
  tokens.sort((a, b) => b.createdAt - a.createdAt);
  
  return tokens;
}
