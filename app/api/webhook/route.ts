import { NextRequest, NextResponse } from 'next/server';
import { saveSmsRecord, validateAccessToken } from '@/lib/db';
import { extractVerificationCode, extractPhoneNumber } from '@/lib/utils';
import { WebhookPayload } from '@/lib/types';

/**
 * Webhook 接口 - 接收转发工具发送的短信数据
 * 
 * 支持两种调用方式：
 * 1. 带token参数（推荐）：POST /api/webhook?token=xxx
 *    - 自动关联到指定用户
 *    - 无需手机号，自动识别
 * 
 * 2. 不带token（通用）：POST /api/webhook
 *    - 需要从数据中提取手机号
 * 
 * 支持的请求体格式：
 * 
 * 格式1：钉钉机器人格式
 * {
 *   "msgtype": "text",
 *   "text": {
 *     "content": "完整的短信内容（包含手机号等信息）"
 *   }
 * }
 * 
 * 格式2：标准JSON格式
 * {
 *   "messageId": "106875111700000000367",
 *   "content": "【优酷土豆】您的短信验证码是438295。",
 *   "simInfo": "SIM1_18659037189",
 *   "subId": "5",
 *   "timestamp": "2025-10-01 20:29:12",
 *   "deviceModel": "OPPO R11t"
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // 获取token参数
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');
    
    let phoneNumber: string | null = null;
    
    // 如果有token，验证并获取关联的手机号/标识
    if (token) {
      const tokenData = await validateAccessToken(token);
      if (!tokenData) {
        // 兼容钉钉机器人响应格式
        return NextResponse.json(
          { errcode: 401, errmsg: '无效的访问令牌' },
          { status: 401 }
        );
      }
      phoneNumber = tokenData.phoneNumber;
      console.log(`📥 [Webhook] 接收到带token的请求，关联用户: ${phoneNumber}`);
    }
    
    const body = await request.json();
    
    // 格式1：钉钉机器人格式
    if (body.msgtype === 'text' && body.text?.content) {
      const content = body.text.content;
      const payload = parseTextMessage(content);
      
      if (payload) {
        // 如果有token，使用token关联的phoneNumber
        if (phoneNumber) {
          payload.simInfo = `TOKEN_${phoneNumber}`;
        }
        return await processSmsData(payload, phoneNumber);
      }
    }
    
    // 格式2：标准 JSON 数据
    if (body.messageId && body.content && body.simInfo) {
      const payload: WebhookPayload = {
        messageId: body.messageId,
        content: body.content,
        simInfo: body.simInfo,
        subId: body.subId || '',
        timestamp: body.timestamp || new Date().toISOString(),
        deviceModel: body.deviceModel || '',
      };
      
      return await processSmsData(payload, phoneNumber);
    }
    
    // 格式3：纯文本格式（兼容旧版本）
    if (body.text || body.content) {
      const text = body.text || body.content;
      const payload = parseTextMessage(text);
      
      if (payload) {
        if (phoneNumber) {
          payload.simInfo = `TOKEN_${phoneNumber}`;
        }
        return await processSmsData(payload, phoneNumber);
      }
    }
    
    // 兼容钉钉机器人响应格式
    return NextResponse.json(
      { errcode: 400, errmsg: '无效的请求格式' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Webhook 处理错误:', error);
    // 兼容钉钉机器人响应格式
    return NextResponse.json(
      { errcode: 500, errmsg: '服务器内部错误' },
      { status: 500 }
    );
  }
}

/**
 * 处理短信数据并保存
 */
async function processSmsData(payload: WebhookPayload, overridePhoneNumber?: string | null) {
  try {
    // 提取验证码
    const verificationCode = extractVerificationCode(payload.content);
    
    // 确定手机号：优先使用token关联的，否则从simInfo提取
    let phoneNumber: string;
    
    if (overridePhoneNumber) {
      // 使用token关联的手机号/标识
      phoneNumber = overridePhoneNumber;
    } else {
      // 从simInfo提取手机号
      phoneNumber = extractPhoneNumber(payload.simInfo);
      if (!phoneNumber) {
        // 兼容钉钉机器人响应格式
        return NextResponse.json(
          { errcode: 400, errmsg: '无法提取手机号' },
          { status: 400 }
        );
      }
    }
    
    // 保存到数据库
    const record = await saveSmsRecord({
      messageId: payload.messageId,
      content: payload.content,
      verificationCode,
      simInfo: payload.simInfo,
      phoneNumber,
      subId: payload.subId,
      deviceModel: payload.deviceModel,
      timestamp: payload.timestamp,
    });
    
    console.log('短信记录已保存:', {
      id: record.id,
      phone: phoneNumber,
      code: verificationCode,
    });
    
    // 兼容钉钉机器人响应格式
    return NextResponse.json({
      errcode: 0,
      errmsg: "ok"
    });
  } catch (error) {
    console.error('处理短信数据错误:', error);
    // 兼容钉钉机器人响应格式
    return NextResponse.json(
      { errcode: 500, errmsg: '处理失败' },
      { status: 500 }
    );
  }
}

/**
 * 解析文本消息格式
 * 
 * 支持多种格式：
 * 1. 完整格式（带手机号）：
 *    "10001
 *     【好服务】短信内容...
 *     SIM1_中国电信_18959913570
 *     SubId：4
 *     2025-10-01 20:31:19
 *     OPPO R11"
 * 
 * 2. 简单格式（仅内容）：
 *    "【优酷土豆】您的验证码是123456"
 */
function parseTextMessage(text: string): WebhookPayload | null {
  try {
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    
    // 至少需要有内容
    if (lines.length === 0) {
      return null;
    }
    
    // 如果只有一行，当作纯短信内容
    if (lines.length === 1) {
      return {
        messageId: Date.now().toString(),
        content: lines[0],
        simInfo: 'UNKNOWN',
        subId: '',
        timestamp: new Date().toISOString(),
        deviceModel: '',
      };
    }
    
    // 查找各个字段
    let messageId = '';
    let content = '';
    let simInfo = '';
    let subId = '';
    let timestamp = '';
    let deviceModel = '';
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // 消息ID（通常是第一行的纯数字）
      if (i === 0 && /^\d+$/.test(line)) {
        messageId = line;
        continue;
      }
      
      // SIM信息
      if (line.startsWith('SIM')) {
        simInfo = line;
        continue;
      }
      
      // SubId
      if (line.includes('SubId') || line.includes('subId')) {
        subId = line.replace(/.*[:：]\s*/, '');
        continue;
      }
      
      // 时间戳
      if (/\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}/.test(line)) {
        timestamp = line;
        continue;
      }
      
      // 设备型号（通常是最后一行）
      if (i === lines.length - 1 && /^[A-Z0-9\s]+$/i.test(line)) {
        deviceModel = line;
        continue;
      }
      
      // 其他行作为短信内容
      if (content) {
        content += '\n' + line;
      } else {
        content = line;
      }
    }
    
    // 内容是必需的，simInfo可以为空（使用token时）
    if (!content) {
      return null;
    }
    
    return {
      messageId: messageId || Date.now().toString(),
      content,
      simInfo: simInfo || 'UNKNOWN',
      subId,
      timestamp: timestamp || new Date().toISOString(),
      deviceModel,
    };
  } catch (error) {
    console.error('解析文本消息失败:', error);
    return null;
  }
}
