// Chat Widget JavaScript
let ws = null;
let sessionId = null;
let currentUser = null;

// Emoji list
const emojis = [
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
  '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩',
  '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪',
  '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨',
  '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
  '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕',
  '🤢', '🤮', '🤧', '🥵', '🥶', '😶‍🌫️', '😵', '🤯',
  '🤠', '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁',
  '☹️', '😮', '😯', '😲', '😳', '🥺', '😦', '😧',
  '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣',
  '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠',
  '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹',
  '👺', '👻', '👽', '👾', '🤖', '😺', '😸', '😹',
  '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙',
  '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💪',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
  '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘',
  '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️',
  '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉',
  '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🥈', '🥉'
];

// Initialize emoji picker
function initEmojiPicker() {
  const emojiGrid = document.getElementById('emojiGrid');
  emojis.forEach(emoji => {
    const emojiItem = document.createElement('div');
    emojiItem.className = 'emoji-item';
    emojiItem.textContent = emoji;
    emojiItem.onclick = () => insertEmoji(emoji);
    emojiGrid.appendChild(emojiItem);
  });
}

// Toggle emoji picker
function toggleEmojiPicker() {
  const emojiPicker = document.getElementById('emojiPicker');
  emojiPicker.classList.toggle('active');
}

// Insert emoji into input
function insertEmoji(emoji) {
  const input = document.getElementById('messageInput');
  const cursorPos = input.selectionStart;
  const textBefore = input.value.substring(0, cursorPos);
  const textAfter = input.value.substring(cursorPos);
  input.value = textBefore + emoji + textAfter;
  input.focus();
  input.selectionStart = input.selectionEnd = cursorPos + emoji.length;
  
  // Close emoji picker
  document.getElementById('emojiPicker').classList.remove('active');
}

// Validate email
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Start chat
async function startChat() {
  const name = document.getElementById('userName').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const phone = document.getElementById('userPhone').value.trim();
  
  // Reset error messages
  document.querySelectorAll('.error-message').forEach(el => el.classList.add('hidden'));
  
  // Validation
  let hasError = false;
  
  if (!name) {
    document.getElementById('nameError').classList.remove('hidden');
    hasError = true;
  }
  
  if (!email || !validateEmail(email)) {
    document.getElementById('emailError').classList.remove('hidden');
    hasError = true;
  }
  
  if (!phone) {
    document.getElementById('phoneError').classList.remove('hidden');
    hasError = true;
  }
  
  if (hasError) return;
  
  try {
    // Call API to start chat session
    const response = await fetch('/api/chat/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, email, phone })
    });
    
    const data = await response.json();
    
    if (data.success) {
      sessionId = data.sessionId;
      currentUser = { name, email, phone };
      
      // Hide form, show chat
      document.getElementById('preChatForm').classList.add('hidden');
      document.getElementById('chatMessages').classList.remove('hidden');
      document.getElementById('chatInputArea').classList.remove('hidden');
      
      // Initialize WebSocket
      initWebSocket();
    } else {
      alert('เกิดข้อผิดพลาด: ' + (data.error || 'ไม่สามารถเริ่มแชทได้'));
    }
  } catch (error) {
    console.error('Error starting chat:', error);
    alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
  }
}

// Initialize WebSocket connection
function initWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}`;
  
  ws = new WebSocket(wsUrl);
  
  ws.onopen = () => {
    console.log('WebSocket connected');
    
    // Send init message
    ws.send(JSON.stringify({
      type: 'init',
      sessionId: sessionId
    }));
  };
  
  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      
      if (data.type === 'message') {
        addMessage(data.sender, data.text, data.timestamp);
      } else if (data.type === 'error') {
        console.error('WebSocket error:', data.message);
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  };
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };
  
  ws.onclose = () => {
    console.log('WebSocket disconnected');
  };
}

// Add message to chat
function addMessage(sender, text, timestamp, fileUrl = null, fileName = null) {
  const messagesContainer = document.getElementById('chatMessages');
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${sender}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = sender === 'user' ? currentUser.name.charAt(0).toUpperCase() : '🤖';
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  
  if (text) {
    bubble.textContent = text;
  }
  
  // Handle file/image
  if (fileUrl) {
    const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(fileUrl);
    
    if (isImage) {
      const img = document.createElement('img');
      img.src = fileUrl;
      img.className = 'message-image';
      img.alt = fileName || 'Image';
      img.onclick = () => window.open(fileUrl, '_blank');
      bubble.appendChild(img);
    } else {
      const fileDiv = document.createElement('div');
      fileDiv.className = 'message-file';
      fileDiv.innerHTML = `📄 ${fileName || 'File'}`;
      fileDiv.onclick = () => window.open(fileUrl, '_blank');
      bubble.appendChild(fileDiv);
    }
  }
  
  const timestampDiv = document.createElement('div');
  timestampDiv.className = 'message-timestamp';
  timestampDiv.textContent = formatTimestamp(timestamp);
  
  contentDiv.appendChild(bubble);
  contentDiv.appendChild(timestampDiv);
  
  messageDiv.appendChild(avatar);
  messageDiv.appendChild(contentDiv);
  
  messagesContainer.appendChild(messageDiv);
  
  // Scroll to bottom
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Format timestamp
function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Send message
function sendMessage() {
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  
  if (!text || !ws || ws.readyState !== WebSocket.OPEN) return;
  
  // Add user message to UI
  addMessage('user', text, new Date().toISOString());
  
  // Send to server
  ws.send(JSON.stringify({
    type: 'message',
    text: text,
    sessionId: sessionId
  }));
  
  // Clear input
  input.value = '';
  input.style.height = 'auto';
}

// Handle key press (Enter to send)
function handleKeyPress(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

// Auto-resize textarea
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('messageInput');
  if (input) {
    input.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 100) + 'px';
    });
  }
});

// Trigger file upload
function triggerFileUpload() {
  document.getElementById('fileInput').click();
}

// Handle file upload
async function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  // Check file size (5MB limit)
  if (file.size > 5 * 1024 * 1024) {
    alert('ไฟล์มีขนาดใหญ่เกิน 5MB');
    return;
  }
  
  const formData = new FormData();
  formData.append('file', file);
  
  try {
    const response = await fetch('/api/chat/upload', {
      method: 'POST',
      body: formData
    });
    
    const data = await response.json();
    
    if (data.success) {
      // Add file message to UI
      addMessage('user', null, new Date().toISOString(), data.fileUrl, data.fileName);
      
      // Send file info via WebSocket
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'file',
          fileUrl: data.fileUrl,
          fileName: data.fileName,
          sessionId: sessionId
        }));
      }
    } else {
      alert('เกิดข้อผิดพลาดในการอัปโหลดไฟล์');
    }
  } catch (error) {
    console.error('Error uploading file:', error);
    alert('เกิดข้อผิดพลาดในการอัปโหลดไฟล์');
  }
  
  // Reset file input
  event.target.value = '';
}

// Minimize chat (placeholder)
function minimizeChat() {
  alert('ฟีเจอร์นี้จะทำงานเมื่อ embed ในเว็บไซต์จริง');
}

// Initialize
initEmojiPicker();

// Close emoji picker when clicking outside
document.addEventListener('click', (event) => {
  const emojiPicker = document.getElementById('emojiPicker');
  const emojiBtn = event.target.closest('.input-btn');
  
  if (emojiPicker && !emojiPicker.contains(event.target) && !emojiBtn) {
    emojiPicker.classList.remove('active');
  }
});
