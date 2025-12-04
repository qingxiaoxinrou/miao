// 验证码记录类型
export interface SmsRecord {
  id: string;
  messageId: string; // 消息编号如 10001
  content: string; // 完整短信内容
  verificationCode: string | null; // 提取的验证码
  simInfo: string | null; // SIM卡信息 如 SIM1_中国电信_18959913570
  phoneNumber: string; // 手机号
  subId: string | null; // 卡槽ID
  deviceModel: string | null; // 设备型号 如 OPPO R11
  timestamp: string | null; // 接收时间
  createdAt: number; // 创建时间戳
}

// 访问令牌类型
export interface AccessToken {
  token: string;
  phoneNumber: string; // 关联的手机号
  expiresAt: number; // 过期时间戳
  createdAt: number;
  createdBy?: string; // 创建者（可选）
}

// Webhook 请求体类型（钉钉转发过来的数据）
export interface WebhookPayload {
  messageId: string;
  content: string;
  simInfo: string;
  subId: string;
  timestamp: string;
  deviceModel: string;
}
