import { nanoid } from 'nanoid';
import dayjs from 'dayjs';

/**
 * 从短信内容中提取验证码
 * 支持多种格式：验证码123456、验证码是123456、code:123456 等
 */
export function extractVerificationCode(content: string): string | null {
  // 常见验证码格式的正则表达式
  const patterns = [
    /验证码[是为：:\s]*(\d{4,8})/,
    /code[是为：:\s]*(\d{4,8})/i,
    /动态码[是为：:\s]*(\d{4,8})/,
    /(\d{6})/,  // 兜底：纯6位数字
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * 从 SIM 信息中提取手机号
 * 格式如：SIM1_中国电信_18959913570 或 SIM1_18659037189
 */
export function extractPhoneNumber(simInfo: string): string {
  const parts = simInfo.split('_');
  // 取最后一部分作为手机号
  const phoneNumber = parts[parts.length - 1];
  return phoneNumber || '';
}

/**
 * 生成访问令牌
 */
export function generateToken(): string {
  return nanoid(32);
}

/**
 * 检查令牌是否过期
 */
export function isTokenExpired(expiresAt: number): boolean {
  return Date.now() > expiresAt;
}

/**
 * 生成过期时间（默认7天）
 */
export function generateExpiresAt(days: number = 7): number {
  return dayjs().add(days, 'day').valueOf();
}

/**
 * 生成过期时间（支持小时）
 */
export function generateExpiresAtWithUnit(value: number, unit: 'hours' | 'days'): number {
  if (unit === 'hours') {
    return dayjs().add(value, 'hour').valueOf();
  } else {
    return dayjs().add(value, 'day').valueOf();
  }
}

/**
 * 格式化时间显示
 */
export function formatTime(timestamp: string | number): string {
  return dayjs(timestamp).format('YYYY-MM-DD HH:mm:ss');
}

/**
 * 获取相对时间（如：2分钟前、1小时前）
 */
export function getRelativeTime(timestamp: string | number | null): string {
  if (!timestamp) return '未知时间';
  
  const now = dayjs();
  const target = dayjs(timestamp);
  const diffMinutes = now.diff(target, 'minute');
  
  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes}分钟前`;
  
  const diffHours = now.diff(target, 'hour');
  if (diffHours < 24) return `${diffHours}小时前`;
  
  const diffDays = now.diff(target, 'day');
  if (diffDays < 7) return `${diffDays}天前`;
  
  return target.format('YYYY-MM-DD HH:mm');
}
