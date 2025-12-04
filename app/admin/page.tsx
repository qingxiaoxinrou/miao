'use client';

import { useState, useEffect, useCallback } from 'react';
import { AccessToken } from '@/lib/types';
import dayjs from 'dayjs';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [expireValue, setExpireValue] = useState(7);
  const [expireUnit, setExpireUnit] = useState<'hours' | 'days'>('days');
  const [allTokens, setAllTokens] = useState<(AccessToken & { accessUrl: string; webhookUrl: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  // 定义 loadAllTokens 函数（必须在 useEffect 之前）
  const loadAllTokens = useCallback(async () => {
    if (!password) return;
    
    try {
      const response = await fetch('/api/admin/tokens/list', {
        headers: {
          'Authorization': `Bearer ${password}`,
        },
      });
      
      const result = await response.json();
      
      if (result.success) {
        setAllTokens(result.data);
      }
    } catch (error) {
      console.error('加载令牌失败:', error);
    }
  }, [password]);
  
  // 保存认证状态
  useEffect(() => {
    const savedPassword = sessionStorage.getItem('admin_password');
    if (savedPassword) {
      setPassword(savedPassword);
      setIsAuthenticated(true);
    }
  }, []);
  
  // 加载所有令牌
  useEffect(() => {
    if (isAuthenticated) {
      loadAllTokens();
    }
  }, [isAuthenticated, loadAllTokens]);
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // 调用后端验证密码
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        // 密码正确，保存并登录
        sessionStorage.setItem('admin_password', password);
        setIsAuthenticated(true);
        setMessage('✅ 登录成功');
        setTimeout(() => setMessage(''), 2000);
      } else {
        // 密码错误
        setMessage('❌ ' + (result.error || '登录失败'));
        setPassword(''); // 清空密码
      }
    } catch (error) {
      console.error('登录失败:', error);
      setMessage('❌ 网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };
  
  const handleLogout = () => {
    sessionStorage.removeItem('admin_password');
    setPassword('');
    setIsAuthenticated(false);
  };
  
  const createToken = async () => {
    // 检查有效链接数量
    const validTokens = allTokens.filter(token => Date.now() < token.expiresAt);
    if (validTokens.length >= 3) {
      setMessage('❌ 最多只能同时存在 3 个有效链接！请先删除过期或不需要的链接。');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch('/api/admin/tokens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${password}`,
        },
        body: JSON.stringify({
          phoneNumber: identifier.trim() || undefined, // 留空则后端自动生成
          expireValue,
          expireUnit,
        }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        const expireText = expireUnit === 'hours' 
          ? `${expireValue}小时` 
          : `${expireValue}天`;
        setMessage(`✅ 链接创建成功！标识：${result.data.phoneNumber}，有效期 ${expireText}`);
        setTimeout(() => setMessage(''), 5000);
        
        // 清空输入框（不回填自动生成的标识）
        setIdentifier('');
        
        // 刷新列表
        await loadAllTokens();
      } else {
        setMessage(`❌ 创建失败: ${result.error}`);
      }
    } catch (error) {
      setMessage('❌ 网络错误');
      console.error('创建令牌失败:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const deleteToken = async (token: string) => {
    if (!confirm('确定要删除这个访问链接吗？删除后对应的 Webhook 也将失效！')) return;
    
    try {
      const response = await fetch(`/api/admin/tokens?token=${token}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${password}`,
        },
      });
      
      const result = await response.json();
      
      if (result.success) {
        setMessage('✅ 删除成功');
        setTimeout(() => setMessage(''), 2000);
        
        // 刷新列表
        await loadAllTokens();
      }
    } catch (error) {
      console.error('删除令牌失败:', error);
    }
  };
  
  const copyToClipboard = (text: string, label: string) => {
    // 优先使用现代 Clipboard API
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setMessage(`✅ ${label}已复制到剪贴板`);
        setTimeout(() => setMessage(''), 2000);
      }).catch(() => {
        // 如果失败，使用降级方案
        fallbackCopy(text, label);
      });
    } else {
      // 降级方案：使用传统方法
      fallbackCopy(text, label);
    }
  };
  
  const fallbackCopy = (text: string, label: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setMessage(`✅ ${label}已复制到剪贴板`);
      setTimeout(() => setMessage(''), 2000);
    } catch (err) {
      setMessage(`❌ 复制失败，请手动复制`);
      console.error('复制失败:', err);
    }
  };
  
  // 统计有效链接数量
  const validTokenCount = allTokens.filter(token => Date.now() < token.expiresAt).length;
  
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">🔐</div>
            <h1 className="text-2xl font-bold text-gray-800">管理员登录</h1>
            <p className="text-gray-500 mt-2">验证码管理系统</p>
          </div>
          
          {/* 错误提示 */}
          {message && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {message}
            </div>
          )}
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                管理密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                placeholder="请输入管理密码"
                required
                disabled={loading}
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition"
            >
              {loading ? '验证中...' : '登录'}
            </button>
          </form>
       
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-800">验证码管理系统</h1>
            <p className="text-sm text-gray-500 mt-1">
              管理访问链接和 Webhook 
              <span className="ml-2 text-blue-600">（{validTokenCount}/2 个有效链接）</span>
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-600 hover:text-gray-800 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            退出登录
          </button>
        </div>
      </div>
      
      {/* 消息提示 */}
      {message && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
            {message}
          </div>
        </div>
      )}
      
      {/* 主内容区 */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* 创建新链接区域 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            ➕ 创建新的访问链接
          </h2>
          
          <div className="space-y-4">
            {/* 用户标识 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                用户标识 
                <span className="text-gray-400 text-xs ml-2">（可选，留空自动生成唯一标识）</span>
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="如：客户A、18959913570、测试账号等"
              />
            </div>
            
            {/* 有效期设置 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ⏰ 链接有效期
              </label>
              <div className="flex gap-3 items-center">
                <input
                  type="number"
                  min="1"
                  value={expireValue}
                  onChange={(e) => setExpireValue(Number(e.target.value))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <select
                  value={expireUnit}
                  onChange={(e) => setExpireUnit(e.target.value as 'hours' | 'days')}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="hours">小时</option>
                  <option value="days">天</option>
                </select>
              </div>
            </div>
            
            {/* 创建按钮 */}
            <button
              onClick={createToken}
              disabled={loading || validTokenCount >= 3}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition"
            >
              {loading ? '生成中...' : validTokenCount >= 3 ? '已达上限（3个）' : '生成链接'}
            </button>
            
            {validTokenCount >= 3 && (
              <p className="text-sm text-red-600 text-center">
                ⚠️ 已达到最大有效链接数量（3个），请先删除不需要的链接
              </p>
            )}
          </div>
        </div>
        
        {/* 已创建的链接列表 */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            📋 已创建的链接列表
          </h2>
          
          {allTokens.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 text-5xl mb-4">📭</div>
              <p className="text-gray-500">暂无链接，请先创建</p>
            </div>
          ) : (
            <div className="space-y-4">
              {allTokens.map((token) => {
                const isExpired = Date.now() >= token.expiresAt;
                return (
                  <div 
                    key={token.token} 
                    className={`border rounded-lg p-5 transition ${
                      isExpired 
                        ? 'border-gray-300 bg-gray-50' 
                        : 'border-blue-200 bg-blue-50/30 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 text-lg mb-1 flex items-center gap-2">
                          {isExpired && <span className="text-red-500">🚫</span>}
                          {token.phoneNumber}
                        </h3>
                        <div className="flex gap-4 text-xs text-gray-500">
                          <span>创建：{dayjs(token.createdAt).format('MM-DD HH:mm')}</span>
                          <span>过期：{dayjs(token.expiresAt).format('MM-DD HH:mm')}</span>
                        </div>
                      </div>
                      <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                        isExpired
                          ? 'bg-red-100 text-red-700' 
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {isExpired ? '✗ 已过期' : '✓ 有效'}
                      </span>
                    </div>
                    
                    {/* 查看链接 */}
                    <div className="mb-3">
                      <label className="text-xs text-gray-600 mb-1 block">🔗 查看链接（发给客户）</label>
                      <div className="flex gap-2">
                        <div className="flex-1 bg-blue-50 rounded px-3 py-2 text-sm text-gray-700 break-all font-mono">
                          {token.accessUrl}
                        </div>
                        <button
                          onClick={() => copyToClipboard(token.accessUrl, '查看链接')}
                          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition text-sm whitespace-nowrap"
                        >
                          复制
                        </button>
                      </div>
                    </div>
                    
                    {/* Webhook 地址 */}
                    <div className="mb-3">
                      <label className="text-xs text-gray-600 mb-1 block">⚡ Webhook 地址（配置到转发工具）</label>
                      <div className="flex gap-2">
                        <div className="flex-1 bg-green-50 rounded px-3 py-2 text-sm text-gray-700 break-all font-mono">
                          {token.webhookUrl}
                        </div>
                        <button
                          onClick={() => copyToClipboard(token.webhookUrl, 'Webhook 地址')}
                          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition text-sm whitespace-nowrap"
                        >
                          复制
                        </button>
                      </div>
                    </div>
                    
                    {/* 配置说明 */}
                    <details className="text-xs text-gray-600 mb-3">
                      <summary className="cursor-pointer hover:text-gray-800">📖 查看配置说明</summary>
                      <div className="mt-2 p-3 bg-gray-50 rounded space-y-2">
                        <p className="font-medium">钉钉机器人配置：</p>
                        <ol className="list-decimal list-inside space-y-1 ml-2">
                          <li>复制上方的 Webhook 地址</li>
                          <li>在转发工具中配置为发送目标</li>
                          <li>发送格式：<code className="bg-white px-1 py-0.5 rounded">{`{"msgtype":"text","text":{"content":"验证码内容"}}`}</code></li>
                        </ol>
                        <p className="text-blue-600 mt-2">
                          详细说明：<a href="/docs/dingtalk-webhook-guide.md" target="_blank" className="underline">docs/dingtalk-webhook-guide.md</a>
                        </p>
                      </div>
                    </details>
                    
                    {/* 操作按钮 */}
                    <div className="flex gap-2 pt-3 border-t">
                      <button
                        onClick={() => window.open(token.accessUrl, '_blank')}
                        className="flex-1 text-sm text-blue-600 hover:bg-blue-50 px-4 py-2 rounded transition"
                      >
                        预览页面
                      </button>
                      <button
                        onClick={() => deleteToken(token.token)}
                        className="text-sm text-red-600 hover:bg-red-50 px-4 py-2 rounded transition"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}