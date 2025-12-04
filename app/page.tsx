export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="text-center max-w-2xl">
        <div className="text-8xl mb-8 animate-bounce">📱</div>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
          验证码查看系统
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          自动接收和展示短信验证码，让您的客户轻松查看验证码信息
        </p>
        
        <div className="bg-white/80 backdrop-blur rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">系统功能</h2>
          <div className="grid md:grid-cols-2 gap-4 text-left">
            <div className="flex items-start gap-3">
              <span className="text-2xl">✅</span>
              <div>
                <h3 className="font-medium text-gray-800">实时接收</h3>
                <p className="text-sm text-gray-600">自动接收转发的验证码短信</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-2xl">🔐</span>
              <div>
                <h3 className="font-medium text-gray-800">安全访问</h3>
                <p className="text-sm text-gray-600">基于令牌的访问控制机制</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-2xl">📲</span>
              <div>
                <h3 className="font-medium text-gray-800">多端兼容</h3>
                <p className="text-sm text-gray-600">完美支持PC和移动设备</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚡</span>
              <div>
                <h3 className="font-medium text-gray-800">自动刷新</h3>
                <p className="text-sm text-gray-600">10秒自动刷新，实时更新</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="/admin"
            className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-3 rounded-lg font-medium transition shadow-lg hover:shadow-xl"
          >
            进入管理后台
          </a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white hover:bg-gray-50 text-gray-700 px-8 py-3 rounded-lg font-medium transition shadow-lg hover:shadow-xl border border-gray-200"
          >
            查看文档
          </a>
        </div> */}
        
        <div className="mt-12 text-sm text-gray-500">
          <p>技术栈：Next.js 15 + TypeScript + Tailwind CSS</p>
        </div>
          {/* 联系方式 */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
              <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.045c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z"/>
              </svg>
              <span>联系开发者: <span className="font-semibold">huhume1105</span></span>
            </div>
          </div>
      </div>
    </div>
  );
}