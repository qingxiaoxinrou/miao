import { NextRequest, NextResponse } from 'next/server';
import { createAccessToken, getTokensByPhone, deleteAccessToken } from '@/lib/db';
import { generateExpiresAt, generateExpiresAtWithUnit } from '@/lib/utils';
import { nanoid } from 'nanoid';

// 简单的管理员密码验证（生产环境建议使用更安全的方式）
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

/**
 * 验证管理员权限
 */
function validateAdmin(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return false;
  
  const password = authHeader.replace('Bearer ', '');
  return password === ADMIN_PASSWORD;
}

/**
 * 创建访问令牌
 * POST /api/admin/tokens
 * Body: { phoneNumber, expireValue, expireUnit }
 */
export async function POST(request: NextRequest) {
  try {
    if (!validateAdmin(request)) {
      return NextResponse.json(
        { success: false, error: '未授权访问' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    let phoneNumber = body.phoneNumber;
    const expireValue = body.expireValue;
    const expireUnit = body.expireUnit;
    
    // 如果没有提供 phoneNumber，自动生成
    if (!phoneNumber) {
      phoneNumber = `用户-${nanoid(8)}`;
    }
    
    // 计算过期时间（支持小时和天）
    let expiresAt: number;
    if (expireValue && expireUnit) {
      expiresAt = generateExpiresAtWithUnit(expireValue, expireUnit);
    } else {
      // 兼容旧版本 API（days 参数）
      const days = body.days || 7;
      expiresAt = generateExpiresAt(days);
    }
    
    const token = await createAccessToken(phoneNumber, expiresAt);
    
    // 根据请求来源生成完整的访问链接和 Webhook 地址
    const origin = request.headers.get('origin') || request.headers.get('referer')?.split('/').slice(0, 3).join('/') || 'http://localhost:3000';
    const accessUrl = `${origin}/view/${token.token}`;
    const webhookUrl = `${origin}/api/webhook?token=${token.token}`;
    
    return NextResponse.json({
      success: true,
      data: {
        ...token,
        accessUrl,
        webhookUrl,
      },
    });
  } catch (error) {
    console.error('创建令牌错误:', error);
    return NextResponse.json(
      { success: false, error: '创建失败' },
      { status: 500 }
    );
  }
}

/**
 * 获取令牌列表
 * GET /api/admin/tokens?phoneNumber=xxx
 */
export async function GET(request: NextRequest) {
  try {
    if (!validateAdmin(request)) {
      return NextResponse.json(
        { success: false, error: '未授权访问' },
        { status: 401 }
      );
    }
    
    const searchParams = request.nextUrl.searchParams;
    const phoneNumber = searchParams.get('phoneNumber');
    
    if (!phoneNumber) {
      return NextResponse.json(
        { success: false, error: '手机号不能为空' },
        { status: 400 }
      );
    }
    
    const tokens = await getTokensByPhone(phoneNumber);
    
    // 添加访问链接
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const tokensWithUrl = tokens.map(token => ({
      ...token,
      accessUrl: `${baseUrl}/view/${token.token}`,
    }));
    
    return NextResponse.json({
      success: true,
      data: tokensWithUrl,
    });
  } catch (error) {
    console.error('获取令牌列表错误:', error);
    return NextResponse.json(
      { success: false, error: '获取失败' },
      { status: 500 }
    );
  }
}

/**
 * 删除令牌
 * DELETE /api/admin/tokens?token=xxx
 */
export async function DELETE(request: NextRequest) {
  try {
    if (!validateAdmin(request)) {
      return NextResponse.json(
        { success: false, error: '未授权访问' },
        { status: 401 }
      );
    }
    
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');
    
    if (!token) {
      return NextResponse.json(
        { success: false, error: '令牌不能为空' },
        { status: 400 }
      );
    }
    
    const result = await deleteAccessToken(token);
    
    if (!result) {
      return NextResponse.json(
        { success: false, error: '令牌不存在' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: '删除成功',
    });
  } catch (error) {
    console.error('删除令牌错误:', error);
    return NextResponse.json(
      { success: false, error: '删除失败' },
      { status: 500 }
    );
  }
}
