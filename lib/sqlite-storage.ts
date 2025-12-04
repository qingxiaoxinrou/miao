/**
 * SQLite 存储实现（非 Vercel 部署）
 */

import Database from 'better-sqlite3';
import { SmsRecord, AccessToken } from './types';
import { nanoid } from 'nanoid';
import path from 'path';
import fs from 'fs';

// 数据库文件路径
const dbPath = process.env.SQLITE_DB_PATH || path.join(process.cwd(), 'data', 'sms.db');

let db: Database.Database;

/**
 * 初始化数据库
 */
function initDatabase() {
  if (db) return db;
  
  // 确保数据目录存在
  const dataDir = path.dirname(dbPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  
  // 创建短信记录表
  db.exec(`
    CREATE TABLE IF NOT EXISTS sms_records (
      id TEXT PRIMARY KEY,
      message_id TEXT NOT NULL,
      content TEXT NOT NULL,
      verification_code TEXT,
      sim_info TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      sub_id TEXT,
      device_model TEXT,
      timestamp TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  
  // 创建短信记录索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_phone_created 
    ON sms_records (phone_number, created_at DESC);
  `);
  
  // 创建访问令牌表
  db.exec(`
    CREATE TABLE IF NOT EXISTS access_tokens (
      token TEXT PRIMARY KEY,
      phone_number TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      created_by TEXT
    );
  `);
  
  // 创建令牌索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_token_phone 
    ON access_tokens (phone_number);
  `);
  
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_token_expires 
    ON access_tokens (expires_at);
  `);
  
  // 创建清理过期记录的定时任务（每天清理一次）
  // 删除 7 天前的短信
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS cleanup_old_sms
    AFTER INSERT ON sms_records
    BEGIN
      DELETE FROM sms_records 
      WHERE created_at < (strftime('%s', 'now') - 604800) * 1000;
    END
  `);
  
  // 删除过期的令牌
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS cleanup_expired_tokens
    AFTER INSERT ON access_tokens
    BEGIN
      DELETE FROM access_tokens 
      WHERE expires_at < (strftime('%s', 'now') * 1000);
    END
  `);
  
  console.log(`💾 [SQLite] 数据库已初始化: ${dbPath}`);
  
  return db;
}

/**
 * 保存短信记录
 */
export async function saveSmsRecord(record: Omit<SmsRecord, 'id' | 'createdAt'>): Promise<SmsRecord> {
  const database = initDatabase();
  const id = nanoid();
  const createdAt = Date.now();
  const fullRecord: SmsRecord = { ...record, id, createdAt };
  
  const stmt = database.prepare(`
    INSERT INTO sms_records (
      id, message_id, content, verification_code, sim_info, 
      phone_number, sub_id, device_model, timestamp, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    record.messageId,
    record.content,
    record.verificationCode,
    record.simInfo,
    record.phoneNumber,
    record.subId,
    record.deviceModel,
    record.timestamp,
    createdAt
  );
  
  console.log(`✅ [SQLite] 保存短信: ${record.phoneNumber} - ${record.verificationCode || '无验证码'}`);
  
  return fullRecord;
}

/**
 * 获取指定手机号的短信记录列表
 */
export async function getSmsRecordsByPhone(
  phoneNumber: string,
  limit: number = 50
): Promise<SmsRecord[]> {
  const database = initDatabase();
  
  const stmt = database.prepare(`
    SELECT * FROM sms_records 
    WHERE phone_number = ? 
    ORDER BY created_at DESC 
    LIMIT ?
  `);
  
  interface DbRow {
    id: string;
    message_id: string;
    content: string;
    verification_code: string | null;
    sim_info: string | null;
    phone_number: string;
    sub_id: string | null;
    device_model: string | null;
    timestamp: string | null;
    created_at: number;
  }
  
  const rows = stmt.all(phoneNumber, limit) as DbRow[];
  
  const records: SmsRecord[] = rows.map(row => ({
    id: row.id,
    messageId: row.message_id,
    content: row.content,
    verificationCode: row.verification_code,
    simInfo: row.sim_info,
    phoneNumber: row.phone_number,
    subId: row.sub_id,
    deviceModel: row.device_model,
    timestamp: row.timestamp,
    createdAt: row.created_at,
  }));
  
  console.log(`📋 [SQLite] 获取短信列表: ${phoneNumber} - ${records.length}条`);
  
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
  const database = initDatabase();
  const token = nanoid(32);
  const createdAt = Date.now();
  
  const tokenData: AccessToken = {
    token,
    phoneNumber,
    expiresAt,
    createdAt,
    createdBy,
  };
  
  const stmt = database.prepare(`
    INSERT INTO access_tokens (token, phone_number, expires_at, created_at, created_by)
    VALUES (?, ?, ?, ?, ?)
  `);
  
  stmt.run(token, phoneNumber, expiresAt, createdAt, createdBy || null);
  
  console.log(`🔑 [SQLite] 创建令牌: ${phoneNumber} - ${token.substring(0, 8)}...`);
  
  return tokenData;
}

/**
 * 验证访问令牌
 */
export async function validateAccessToken(token: string): Promise<AccessToken | null> {
  const database = initDatabase();
  
  const stmt = database.prepare(`
    SELECT * FROM access_tokens WHERE token = ?
  `);
  
  interface TokenDbRow {
    token: string;
    phone_number: string;
    expires_at: number;
    created_at: number;
    created_by: string | null;
  }
  
  const row = stmt.get(token) as TokenDbRow | undefined;
  
  if (!row) {
    console.log(`❌ [SQLite] 令牌不存在: ${token.substring(0, 8)}...`);
    return null;
  }
  
  const tokenData: AccessToken = {
    token: row.token,
    phoneNumber: row.phone_number,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    createdBy: row.created_by ?? undefined,
  };
  
  // 检查是否过期
  if (Date.now() > tokenData.expiresAt) {
    database.prepare('DELETE FROM access_tokens WHERE token = ?').run(token);
    console.log(`⏰ [SQLite] 令牌已过期: ${token.substring(0, 8)}...`);
    return null;
  }
  
  console.log(`✅ [SQLite] 令牌有效: ${token.substring(0, 8)}...`);
  
  return tokenData;
}

/**
 * 获取手机号的所有有效令牌
 */
export async function getTokensByPhone(phoneNumber: string): Promise<AccessToken[]> {
  const database = initDatabase();
  const now = Date.now();
  
  const stmt = database.prepare(`
    SELECT * FROM access_tokens 
    WHERE phone_number = ? AND expires_at > ?
    ORDER BY created_at DESC
  `);
  
  interface TokenDbRow {
    token: string;
    phone_number: string;
    expires_at: number;
    created_at: number;
    created_by: string | null;
  }
  
  const rows = stmt.all(phoneNumber, now) as TokenDbRow[];
  
  const tokens: AccessToken[] = rows.map(row => ({
    token: row.token,
    phoneNumber: row.phone_number,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    createdBy: row.created_by ?? undefined,
  }));
  
  console.log(`📋 [SQLite] 获取令牌列表: ${phoneNumber} - ${tokens.length}个`);
  
  return tokens;
}

/**
 * 删除令牌
 */
export async function deleteAccessToken(token: string): Promise<boolean> {
  const database = initDatabase();
  
  const stmt = database.prepare('DELETE FROM access_tokens WHERE token = ?');
  const result = stmt.run(token);
  
  const success = result.changes > 0;
  
  if (success) {
    console.log(`🗑️ [SQLite] 删除令牌: ${token.substring(0, 8)}...`);
  }
  
  return success;
}

/**
 * 清理过期的短信记录
 */
export async function cleanupExpiredSms(phoneNumber: string): Promise<number> {
  const database = initDatabase();
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  
  const stmt = database.prepare(`
    DELETE FROM sms_records 
    WHERE phone_number = ? AND created_at < ?
  `);
  
  const result = stmt.run(phoneNumber, sevenDaysAgo);
  
  console.log(`🧹 [SQLite] 清理过期短信: ${phoneNumber} - ${result.changes}条`);
  
  return result.changes;
}

/**
 * 获取所有访问令牌（包括过期的）
 */
export async function getAllAccessTokens(): Promise<AccessToken[]> {
  const database = initDatabase();
  
  const stmt = database.prepare(`
    SELECT * FROM access_tokens 
    ORDER BY created_at DESC
  `);
  
  interface TokenDbRow {
    token: string;
    phone_number: string;
    expires_at: number;
    created_at: number;
    created_by: string | null;
  }
  
  const rows = stmt.all() as TokenDbRow[];
  
  const tokens: AccessToken[] = rows.map(row => ({
    token: row.token,
    phoneNumber: row.phone_number,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    createdBy: row.created_by ?? undefined,
  }));
  
  console.log(`📋 [SQLite] 获取所有令牌: ${tokens.length}个`);
  
  return tokens;
}
