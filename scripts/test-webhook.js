/**
 * Webhook 测试脚本
 * 用于本地测试短信接收功能
 * 
 * 使用方法：
 * node scripts/test-webhook.js
 */

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

// 测试数据
const testMessages = [
  {
    messageId: '10001',
    content: '【好服务 更随心】截止25年10月01日20时30分,您已欠费49.46元,将会停机。信用额度查询回复CXXY。您可通过中国电信APP缴费 http://a.189.cn/Uj2Qiu 。如已缴费请忽略。【中国电信 期待您10分满意】',
    simInfo: 'SIM1_中国电信_18959913570',
    subId: '4',
    timestamp: '2025-10-01 20:31:19',
    deviceModel: 'OPPO R11'
  },
  {
    messageId: '106875111700000000367',
    content: '【优酷土豆】您的短信验证码是438295。您的手机号正在使用随机密码登录服务，如非本人操作，请尽快修改密码。',
    simInfo: 'SIM1_18659037189',
    subId: '5',
    timestamp: '2025-10-01 20:29:12',
    deviceModel: 'OPPO R11t'
  },
  {
    messageId: '106853925170000000367',
    content: '【优酷土豆】您的短信验证码是438295。您的手机号正在使用随机密码登录服务，如非本人操作，请尽快修改密码。',
    simInfo: 'SIM1_18659037189',
    subId: '5',
    timestamp: '2025-10-01 20:28:11',
    deviceModel: 'OPPO R11t'
  }
];

async function sendWebhook(data) {
  try {
    console.log(`\n📤 发送测试数据...`);
    console.log(`手机号: ${data.simInfo}`);
    console.log(`内容: ${data.content.substring(0, 50)}...`);
    
    const response = await fetch(`${baseUrl}/api/webhook`, {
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
      console.log(`   手机号: ${result.data.phoneNumber}`);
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

async function runTests() {
  console.log('='.repeat(60));
  console.log('🧪 开始测试 Webhook 接口');
  console.log('='.repeat(60));
  console.log(`目标地址: ${baseUrl}/api/webhook`);
  
  for (let i = 0; i < testMessages.length; i++) {
    await sendWebhook(testMessages[i]);
    
    // 延迟 1 秒再发送下一条
    if (i < testMessages.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✨ 测试完成！');
  console.log('='.repeat(60));
  console.log('\n💡 提示：');
  console.log('1. 访问 http://localhost:3000/admin 登录管理后台');
  console.log('2. 点击"生成链接"创建访问链接（标识可留空）');
  console.log('3. 复制 Webhook 地址，用于测试钉钉格式：');
  console.log('   node scripts/test-webhook-dingtalk.js [token]');
  console.log('4. 访问查看链接查看验证码');
}

// 检查是否可以连接到服务器
async function checkServer() {
  try {
    const response = await fetch(baseUrl);
    if (response.ok) {
      return true;
    }
  } catch (error) {
    return false;
  }
  return false;
}

// 主函数
(async () => {
  console.log('正在检查服务器连接...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ 无法连接到服务器！');
    console.log('\n请确保：');
    console.log('1. 已启动开发服务器: npm run dev');
    console.log('2. 服务器运行在正确的端口: 3000');
    console.log('\n如果要测试其他地址，请设置环境变量：');
    console.log('BASE_URL=https://your-domain.vercel.app node scripts/test-webhook.js');
    process.exit(1);
  }
  
  console.log('✅ 服务器连接正常\n');
  await runTests();
})();
