// 前端主逻辑（待实现：任务 3.2、3.3、3.4）

let appConfig = null;
let currentBotId = null;

// DOM 元素
const messagesContainer = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const botSelect = document.getElementById('botSelect');

// 初始化
async function init() {
  try {
    // 从后端加载配置
    const response = await fetch('/api/config');
    if (!response.ok) {
      throw new Error('Failed to load config');
    }
    
    appConfig = await response.json();
    console.log('Config loaded:', appConfig);
    
    // 填充智能体选择器
    const bots = appConfig.bots || {};
    botSelect.innerHTML = '';
    
    for (const [key, bot] of Object.entries(bots)) {
      const option = document.createElement('option');
      option.value = bot.bot_id;
      option.textContent = bot.name || key;
      botSelect.appendChild(option);
    }
    
    // 默认选择第一个
    if (botSelect.options.length > 0) {
      currentBotId = botSelect.options[0].value;
    }
    
    botSelect.addEventListener('change', (e) => {
      currentBotId = e.target.value;
    });
    
  } catch (error) {
    console.error('Init error:', error);
    alert('无法加载配置，请检查后端服务是否启动');
  }
}

// 发送消息
async function sendMessage() {
  const content = messageInput.value.trim();
  if (!content) return;
  
  if (!currentBotId) {
    alert('请选择智能体');
    return;
  }
  
  // 禁用输入
  messageInput.disabled = true;
  sendButton.disabled = true;
  
  // 显示用户消息
  addMessage('user', content);
  messageInput.value = '';
  
  // 创建助手消息容器（用于打字机效果）
  const assistantContentDiv = addMessage('assistant', '');
  
  try {
    // 调用流式接口
    const streamRoute = appConfig.routes?.chat_stream || '/api/chat/stream';
    const response = await fetch(streamRoute, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content,
        bot_id: currentBotId
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    // 读取流式响应
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        if (line.startsWith('data:')) {
          const dataStr = line.substring(5).trim();
          try {
            const data = JSON.parse(dataStr);
            
            // 打字机效果：按配置的 stream_flush_interval 逐字展示，并去重（避免流式里重复推送同一段）
            if (data.content) {
              await typewriterEffect(assistantContentDiv, data.content, appConfig.real_time_chat?.display?.stream_flush_interval ?? 50);
            }
            
            if (data.isDone) {
              break;
            }
            
            if (data.isError) {
              assistantContentDiv.textContent += '\n[错误]';
              break;
            }
          } catch (e) {
            // 忽略非 JSON 数据
          }
        }
      }
    }
    
  } catch (error) {
    console.error('Send error:', error);
    assistantContentDiv.textContent = `错误: ${error.message}`;
  } finally {
    // 恢复输入
    messageInput.disabled = false;
    sendButton.disabled = false;
    messageInput.focus();
  }
}

// 去重追加：避免 Coze 在 delta 和 completed 里重复推送同一段内容
function appendContentDedup(element, newContent) {
  const current = element.textContent;
  if (!newContent) return;
  if (newContent === current) return; // 完全重复，不追加
  if (newContent.startsWith(current)) {
    element.textContent = newContent; // 全量更新（如 completed 事件）
  } else {
    element.textContent += newContent; // 增量追加
  }
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// 打字机效果：interval 为 0 时直接整段追加（带去重），尽快显示全部内容
async function typewriterEffect(element, text, interval = 50) {
  if (interval <= 0) {
    appendContentDedup(element, text);
    return;
  }
  for (const char of text) {
    element.textContent += char;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    await new Promise(resolve => setTimeout(resolve, interval));
  }
}

// 添加消息到界面
function addMessage(role, content) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? '我' : 'AI';
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  contentDiv.textContent = content;
  
  messageDiv.appendChild(avatar);
  messageDiv.appendChild(contentDiv);
  messagesContainer.appendChild(messageDiv);
  
  // 滚动到底部
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
  
  return contentDiv;
}

// 事件监听
sendButton.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

// 启动
init();
