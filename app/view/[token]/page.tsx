'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { SmsRecord } from '@/lib/types';
import { getRelativeTime, formatTime } from '@/lib/utils';

export default function ViewPage() {
  const params = useParams();
  const token = params.token as string;
  
  const [records, setRecords] = useState<SmsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  
  // 获取验证码列表
  const fetchRecords = useCallback(async () => {
    try {
      const response = await fetch(`/api/sms?token=${token}`);
      const result = await response.json();
      
      if (result.success) {
        setRecords(result.data.records);
        setPhoneNumber(result.data.phoneNumber);
        setError('');
      } else {
        setError(result.error || '加载失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
      console.error('获取验证码失败:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);
  
  useEffect(() => {
    fetchRecords();
    
    // 每10秒自动刷新一次
    const interval = setInterval(fetchRecords, 10000);
    
    return () => clearInterval(interval);
  }, [fetchRecords]);
  
  // 手动刷新
  const handleRefresh = () => {
    setLoading(true);
    fetchRecords();
  };
  
  if (loading && records.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">访问失败</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={handleRefresh}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition"
          >
            重试
          </button>
        </div>
      </div>
    );
  }
  
  // 隐藏手机号中间4位
  const maskPhone = (phone: string) => {
    if (phone.length === 11) {
      return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
    }
    return phone;
  };
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 头部 */}
      <div className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">验证码查看</h1>
            <p className="text-sm text-gray-500 mt-1">
              手机号：{maskPhone(phoneNumber)}
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white px-4 py-2 rounded-lg transition flex items-center gap-2"
          >
            <svg 
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
              />
            </svg>
            刷新
          </button>
        </div>
      </div>
      
      {/* 内容区域 */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {records.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="text-gray-400 text-6xl mb-4">📭</div>
            <p className="text-gray-500">暂无验证码记录</p>
            <p className="text-sm text-gray-400 mt-2">新的验证码会自动显示在这里</p>
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((record) => (
              <div
                key={record.id}
                className="bg-white rounded-lg shadow hover:shadow-md transition p-4"
              >
                {/* 验证码高亮显示 */}
                {record.verificationCode && (
                  <div className="mb-3 pb-3 border-b">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">验证码</span>
                      <span className="text-sm text-gray-400">
                        {getRelativeTime(record.timestamp)}
                      </span>
                    </div>
                    <div className="mt-2 text-3xl font-bold text-blue-600 tracking-wider font-mono">
                      {record.verificationCode}
                    </div>
                  </div>
                )}
                
                {/* 短信内容 */}
                <div className="space-y-2">
                  <div className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-3 rounded">
                    {record.content}
                  </div>
                  
                  {/* 元信息 */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400 pt-2">
                    <span>📱 {record.simInfo}</span>
                    {record.deviceModel && <span>📲 {record.deviceModel}</span>}
                    <span>🕐 {formatTime(record.timestamp || Date.now())}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* 自动刷新提示 */}
        <div className="text-center mt-6 text-sm text-gray-400">
          <p>页面每10秒自动刷新</p>
        </div>
      </div>
    </div>
  );
}
