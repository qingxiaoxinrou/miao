#!/bin/bash

# 服务器初始配置脚本
# 在服务器上执行此脚本来完成初始配置

echo "=========================================="
echo "验证码查看系统 - 服务器初始配置"
echo "=========================================="

# 检查是否在服务器上
if [ ! -d "/root/yanzhengma-web" ]; then
  echo "❌ 错误: 请先运行 deploy.sh 上传代码"
  exit 1
fi

cd /root/yanzhengma-web

echo ""
echo "📝 创建生产环境配置文件..."

cat > .env.production.local << 'EOF'
# 生产环境配置

# 管理员密码（重要：请修改为安全密码）
ADMIN_PASSWORD=admin123

# 网站基础URL（可选，系统会自动检测）
# NEXT_PUBLIC_BASE_URL=http://43.129.85.125:3000

# SQLite 数据库路径
SQLITE_DB_PATH=./data/sms.db
EOF

echo "✅ 配置文件已创建: .env.production.local"

echo ""
echo "📁 创建数据目录..."
mkdir -p data
chmod 755 data

echo ""
echo "🔥 配置防火墙（开放 3000 端口）..."
# CentOS/RHEL 使用 firewalld
if command -v firewall-cmd &> /dev/null; then
  firewall-cmd --permanent --add-port=3000/tcp
  firewall-cmd --reload
  echo "✅ 防火墙规则已添加"
else
  echo "⚠️  firewalld 未安装或未启用"
fi

echo ""
echo "=========================================="
echo "✅ 初始配置完成！"
echo "=========================================="
echo ""
echo "⚠️  重要：请立即修改管理员密码"
echo "  编辑文件: nano .env.production.local"
echo "  将 ADMIN_PASSWORD 改为安全密码"
echo ""
echo "然后重启服务:"
echo "  pm2 restart yanzhengma-web"
echo ""
