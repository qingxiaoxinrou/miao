import { NextRequest, NextResponse } from 'next/server';
import { getSmsRecordsByPhone } from '@/lib/db';
import { validateAccessToken } from '@/lib/db';

/**
 * 获取验证码列表
 * 查询参数：
 * - token: 访问令牌（必需）
 * - limit: 返回数量限制（可选，默认50）
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');
    const limit = parseInt(searchParams.get('limit') || '50');
    
    if (!token) {
      return NextResponse.json(
        { success: false, error: '缺少访问令牌' },
        { status: 401 }
      );
    }
    
    // 验证令牌
    const tokenData = await validateAccessToken(token);
    
    if (!tokenData) {
      return NextResponse.json(
        { success: false, error: '访问令牌无效或已过期' },
        { status: 401 }
      );
    }
    
    // 获取该手机号的验证码记录
    const records = await getSmsRecordsByPhone(tokenData.phoneNumber, limit);
    
    return NextResponse.json({
      success: true,
      data: {
        phoneNumber: tokenData.phoneNumber,
        records,
        total: records.length,
      },
    });
  } catch (error) {
    console.error('获取验证码列表错误:', error);
    return NextResponse.json(
      { success: false, error: '服务器内部错误' },
      { status: 500 }
    );
  }
}
