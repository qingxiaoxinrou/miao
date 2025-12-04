/**
 * 测试钉钉机器人格式的 Webhook
 * 
 * 使用方法：
 * node scripts/test-webhook-dingtalk.js <token>
 * 
 * 例如：
 * node scripts/test-webhook-dingtalk.js abc123...
 */

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

// 测试数据 - 钉钉机器人格式
const testMessages = [
  {
    msgtype: 'text',
    text: {
      content: '【优酷土豆】您的短信验证码是123456。'
    }
  },
  {
    msgtype: 'text',
    text: {
      content: '【支付宝】验证码：654321，5分钟内有效。'
    }
  },
  {
    msgtype: 'text',
    text: {
      content: '【微信】您正在进行身份验证，验证码999888，请勿泄露。'
    }
  }
];

async function sendDingTalkWebhook(token, data) {
  try {
    const url = `${baseUrl}/api/webhook?token=${token}`;
    
    console.log(`\n📤 发送钉钉格式数据...`);
    console.log(`内容: ${data.text.content}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    const result = await response.json();
    
    if (result.success) {
      console.log('✅ 成功！');
      console.log(`   记录ID: ${result.data.id}`);
      console.log(`   用户标识: ${result.data.phoneNumber}`);
      console.log(`   验证码: ${result.data.verificationCode || '未提取到'}`);
    } else {
      console.log('❌ 失败:', result.error);
    }
    
    return result;
  } catch (error) {
    console.log('❌ 网络错误:', error.message);
    return { success: false, error: error.message };
  }
}

async function runTests(token) {
  console.log('='.repeat(60));
  console.log('🧪 测试钉钉机器人 Webhook 格式');
  console.log('='.repeat(60));
  console.log(`Token: ${token.substring(0, 12)}...`);
  console.log(`目标地址: ${baseUrl}/api/webhook?token=${token.substring(0, 12)}...`);
  
  for (let i = 0; i < testMessages.length; i++) {
    await sendDingTalkWebhook(token, testMessages[i]);
    
    // 延迟 1 秒再发送下一条
    if (i < testMessages.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✨ 测试完成！');
  console.log('='.repeat(60));
  console.log('\n💡 提示：');
  console.log('1. 访问管理后台查看此 token 对应的查看链接');
  console.log('2. 打开查看链接，应该能看到刚才发送的验证码');
  console.log('3. 钉钉机器人配置时，使用相同的 Webhook 地址即可');
}

// 检查是否可以连接到服务器
async function checkServer() {
  try {
    const response = await fetch(baseUrl);
    if (response.ok || response.status === 404) {
      return true;
    }
  } catch (error) {
    return false;
  }
  return false;
}

// 主函数
(async () => {
  // 获取 token 参数
  const token = process.argv[2];
  
  if (!token) {
    console.log('❌ 缺少 token 参数！');
    console.log('\n使用方法：');
    console.log('  node scripts/test-webhook-dingtalk.js <token>');
    console.log('\n如何获取 token：');
    console.log('  1. 访问 http://localhost:3000/admin');
    console.log('  2. 创建一个访问链接');
    console.log('  3. 复制 Webhook 地址中的 token 参数');
    console.log('  4. 运行：node scripts/test-webhook-dingtalk.js <token>');
    process.exit(1);
  }
  
  console.log('正在检查服务器连接...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ 无法连接到服务器！');
    console.log('\n请确保：');
    console.log('1. 已启动开发服务器: npm run dev');
    console.log('2. 服务器运行在正确的端口: 3000');
    console.log('\n如果要测试其他地址，请设置环境变量：');
    console.log('BASE_URL=https://your-domain.vercel.app node scripts/test-webhook-dingtalk.js <token>');
    process.exit(1);
  }
  
  console.log('✅ 服务器连接正常\n');
  await runTests(token);
})();
