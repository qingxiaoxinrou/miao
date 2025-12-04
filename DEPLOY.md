# 服务器部署指南

## 服务器信息

- **IP**: 43.129.85.125
- **用户**: root
- **密码**: 2,Pt[c/!93KA

---

## 🚀 快速部署（推荐）

### 方法一：使用自动部署脚本

在**本地**项目目录执行：

```bash
./deploy.sh
```

脚本会自动：
1. 打包项目代码
2. 上传到服务器
3. 安装依赖
4. 构建项目
5. 启动服务

**注意**：需要输入服务器密码 3 次（上传、SSH 连接时）

---

### 方法二：手动部署

如果自动脚本失败，可以手动操作：

#### 1. 在服务器上创建目录

```bash
ssh root@43.129.85.125
mkdir -p /root/yanzhengma-web
exit
```

#### 2. 上传代码

```bash
# 在本地项目目录执行
rsync -avz --exclude 'node_modules' --exclude '.next' --exclude 'data' --exclude '.git' \
  ./ root@43.129.85.125:/root/yanzhengma-web/
```

#### 3. 登录服务器配置

```bash
ssh root@43.129.85.125
```

#### 4. 安装 Node.js 18+（如果未安装）

```bash
# 检查 Node.js 版本
node --version

# 如果未安装或版本太低，执行（CentOS/RHEL）：
curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
yum install -y nodejs

# 验证安装
node --version  # 应该显示 v18.x.x 或更高
npm --version
```

**注意**：Next.js 15 要求 Node.js 18 或更高版本。

#### 5. 安装项目依赖

```bash
cd /root/yanzhengma-web
npm install
```

#### 6. 创建环境配置

```bash
cat > .env.production.local << 'EOF'
ADMIN_PASSWORD=admin123
SQLITE_DB_PATH=./data/sms.db
EOF

mkdir -p data
```

#### 7. 构建项目

```bash
npm run build
```

#### 8. 安装 PM2（进程管理器）

```bash
npm install -g pm2
```

#### 9. 启动服务

```bash
pm2 start npm --name "yanzhengma-web" -- start
pm2 startup
pm2 save
```

#### 10. 开放端口（防火墙）

```bash
# CentOS/RHEL 使用 firewalld
firewall-cmd --permanent --add-port=3000/tcp
firewall-cmd --reload

# 查看已开放端口
firewall-cmd --list-ports
```

---

## ✅ 验证部署

### 1. 检查服务状态

```bash
pm2 status
```

应该看到 `yanzhengma-web` 状态为 `online`

### 2. 查看日志

```bash
pm2 logs yanzhengma-web
```

### 3. 访问系统

打开浏览器访问：
```
http://43.129.85.125:3000/admin
```

默认密码：`admin123`

---

## 🔧 常用管理命令

### 服务管理

```bash
pm2 status                  # 查看服务状态
pm2 logs yanzhengma-web     # 查看实时日志
pm2 restart yanzhengma-web  # 重启服务
pm2 stop yanzhengma-web     # 停止服务
pm2 start yanzhengma-web    # 启动服务
pm2 delete yanzhengma-web   # 删除服务
```

### 查看数据库

```bash
cd /root/yanzhengma-web
ls -lh data/sms.db          # 查看数据库文件
```

### 备份数据库

```bash
cp data/sms.db data/sms.db.backup.$(date +%Y%m%d)
```

### 更新代码

```bash
cd /root/yanzhengma-web
git pull  # 如果使用 Git
# 或重新上传代码

npm install
npm run build
pm2 restart yanzhengma-web
```

---

## 🔐 安全配置

### 1. 修改管理员密码

```bash
nano .env.production.local
# 修改 ADMIN_PASSWORD=你的安全密码
```

保存后重启：
```bash
pm2 restart yanzhengma-web
```

### 2. 配置防火墙

```bash
# 开放 3000 端口
firewall-cmd --permanent --add-port=3000/tcp
firewall-cmd --reload

# 只允许特定 IP 访问（可选）
firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="你的IP地址" port port="3000" protocol="tcp" accept'
firewall-cmd --reload

# 查看防火墙规则
firewall-cmd --list-all
```

### 3. 配置 Nginx（推荐）

如果要使用域名和 HTTPS，建议配置 Nginx 反向代理。

---

## 🌐 配置域名访问（可选）

### 1. 安装 Nginx

```bash
# CentOS/RHEL 8+
yum install nginx -y

# 启动 Nginx
systemctl start nginx
systemctl enable nginx
```

### 2. 创建 Nginx 配置

```bash
# CentOS/RHEL 的配置文件直接放在 conf.d 目录
cat > /etc/nginx/conf.d/yanzhengma.conf << 'EOF'
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
EOF

# 测试配置
nginx -t

# 重启 Nginx
systemctl restart nginx
```

### 3. 配置 SSL（推荐）

```bash
# 安装 EPEL 和 Certbot
yum install epel-release -y
yum install certbot python3-certbot-nginx -y

# 申请证书
certbot --nginx -d your-domain.com

# 自动续期
echo "0 0,12 * * * root certbot renew --quiet" >> /etc/crontab
```

---

## 📊 监控和维护

### 查看系统资源

```bash
pm2 monit  # PM2 监控面板
htop       # 系统资源监控
```

### 定时备份数据库

```bash
# 添加到 crontab
crontab -e

# 添加这一行（每天凌晨3点备份）
0 3 * * * cp /root/yanzhengma-web/data/sms.db /root/backup/sms.db.$(date +\%Y\%m\%d)
```

---

## ❓ 故障排查

### 服务无法启动

```bash
# 查看详细日志
pm2 logs yanzhengma-web --lines 100

# 检查端口占用
netstat -tlnp | grep 3000

# 手动启动测试
cd /root/yanzhengma-web
npm start
```

### 无法访问

1. 检查防火墙：`ufw status`
2. 检查服务状态：`pm2 status`
3. 检查端口监听：`netstat -tlnp | grep 3000`
4. 查看日志：`pm2 logs yanzhengma-web`

### 数据丢失

```bash
# 恢复备份
cp data/sms.db.backup.YYYYMMDD data/sms.db
pm2 restart yanzhengma-web
```

---

## 📞 技术支持

如遇问题，请提供：
1. 错误日志：`pm2 logs yanzhengma-web`
2. 服务状态：`pm2 status`
3. 系统信息：`uname -a`

---

**部署完成后记得：**
- ✅ 修改管理员密码
- ✅ 配置防火墙
- ✅ 设置数据备份
- ✅ 测试所有功能
