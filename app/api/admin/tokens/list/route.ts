import { NextRequest, NextResponse } from 'next/server';
import { getAllAccessTokens } from '@/lib/db';

// 简单的管理员密码验证
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

function validateAdmin(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return false;
  
  const password = authHeader.replace('Bearer ', '');
  return password === ADMIN_PASSWORD;
}

/**
 * 获取所有令牌列表
 * GET /api/admin/tokens/list
 */
export async function GET(request: NextRequest) {
  try {
    if (!validateAdmin(request)) {
      return NextResponse.json(
        { success: false, error: '未授权访问' },
        { status: 401 }
      );
    }
    
    const tokens = await getAllAccessTokens();
    
    // 根据请求来源添加访问链接和 Webhook 地址
    const origin = request.headers.get('origin') || request.headers.get('referer')?.split('/').slice(0, 3).join('/') || 'http://localhost:3000';
    const tokensWithUrls = tokens.map(token => ({
      ...token,
      accessUrl: `${origin}/view/${token.token}`,
      webhookUrl: `${origin}/api/webhook?token=${token.token}`,
    }));
    
    // 按创建时间倒序排序
    tokensWithUrls.sort((a, b) => b.createdAt - a.createdAt);
    
    return NextResponse.json({
      success: true,
      data: tokensWithUrls,
    });
  } catch (error) {
    console.error('获取令牌列表错误:', error);
    return NextResponse.json(
      { success: false, error: '获取失败' },
      { status: 500 }
    );
  }
}
