#!/bin/bash

# 验证码查看系统 - 远程服务器部署脚本
# 服务器: 43.129.85.125

set -e  # 遇到错误立即停止

echo "=========================================="
echo "开始部署验证码查看系统"
echo "=========================================="

# 配置
SERVER_IP="154.8.185.200"
SERVER_USER="root"
DEPLOY_DIR="/root/yanzhengma-web"
PORT=8087

echo ""
echo "📦 第1步：打包项目代码..."

# 创建临时目录
TEMP_DIR=$(mktemp -d)
echo "临时目录: $TEMP_DIR"

# 复制必要的文件（排除 node_modules 和其他不需要的文件）
rsync -av --progress \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'data' \
  --exclude '.git' \
  --exclude '*.log' \
  --exclude '.DS_Store' \
  --exclude 'docs' \
  ./ "$TEMP_DIR/"

echo ""
echo "✅ 项目打包完成"

echo ""
echo "📤 第2步：上传到服务器..."
echo "目标: $SERVER_USER@$SERVER_IP:$DEPLOY_DIR"

# 连接服务器并上传（需要输入密码）
scp -r "$TEMP_DIR"/* "$SERVER_USER@$SERVER_IP:$DEPLOY_DIR/" || {
  echo "❌ 上传失败，请检查："
  echo "  1. 服务器地址是否正确"
  echo "  2. 服务器是否可访问"
  echo "  3. 密码是否正确"
  exit 1
}

echo ""
echo "✅ 上传完成"

# 清理临时目录
rm -rf "$TEMP_DIR"

echo ""
echo "🚀 第3步：在服务器上安装和启动..."
echo ""

# SSH 到服务器执行命令
ssh "$SERVER_USER@$SERVER_IP" << 'ENDSSH'
  cd /root/yanzhengma-web
  
  echo "检查 Node.js 版本..."
  if ! command -v node &> /dev/null; then
    echo "Node.js 未安装，开始安装..."
    
    # 安装 Node.js 18.x (CentOS/RHEL)
    curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
    yum install -y nodejs
    
    # 验证安装
    node --version || {
      echo "❌ Node.js 安装失败！"
      exit 1
    }
    echo "✅ Node.js 安装成功: $(node --version)"
  else
    echo "Node.js 已安装: $(node --version)"
  fi
  
  echo ""
  echo "安装项目依赖..."
  npm install
  
  echo ""
  echo "构建项目..."
  npm run build
  
  echo ""
  echo "检查 PM2..."
  pm2 --version || npm install -g pm2
  
  echo ""
  echo "停止旧进程（如果存在）..."
  pm2 delete yanzhengma-web 2>/dev/null || true
  
  echo ""
  echo "启动服务..."
  pm2 start npm --name "yanzhengma-web" -- start
  
  echo ""
  echo "设置开机自启..."
  pm2 startup
  pm2 save
  
  echo ""
  echo "服务状态:"
  pm2 status
  
  echo ""
  echo "查看日志命令:"
  echo "  pm2 logs yanzhengma-web"
ENDSSH

echo ""
echo "=========================================="
echo "✅ 部署成功！"
echo "=========================================="
echo ""
echo "📝 访问信息:"
echo "  - 管理后台: http://43.129.85.125:3000/admin"
echo "  - 默认密码: admin123"
echo ""
echo "📚 常用命令（SSH 到服务器后执行）:"
echo "  pm2 status              # 查看运行状态"
echo "  pm2 logs yanzhengma-web # 查看日志"
echo "  pm2 restart yanzhengma-web # 重启服务"
echo "  pm2 stop yanzhengma-web    # 停止服务"
echo ""
echo "⚠️  重要提示:"
echo "  1. 记得修改管理员密码（编辑 .env.production.local）"
echo "  2. 如需开放端口，执行: ufw allow 3000"
echo "  3. 建议配置 Nginx 反向代理和 SSL"
echo ""
