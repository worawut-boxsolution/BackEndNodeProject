const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Store chat sessions in memory
const chatSessions = new Map();

// API Routes
app.post('/api/chat/start', (req, res) => {
  const { name, email, phone } = req.body;
  
  if (!name || !email || !phone) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }
  
  const sessionId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  
  chatSessions.set(sessionId, {
    id: sessionId,
    name,
    email,
    phone,
    messages: [],
    createdAt: new Date()
  });
  
  res.json({ 
    success: true, 
    sessionId,
    message: 'Chat session created successfully'
  });
});

app.post('/api/chat/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const fileUrl = `/uploads/${req.file.filename}`;
  
  res.json({
    success: true,
    fileUrl,
    fileName: req.file.originalname,
    fileSize: req.file.size,
    mimeType: req.file.mimetype
  });
});

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('New WebSocket connection established');
  
  let currentSessionId = null;
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      if (data.type === 'init') {
        currentSessionId = data.sessionId;
        
        if (!chatSessions.has(currentSessionId)) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Invalid session ID'
          }));
          return;
        }
        
        // Send welcome message
        ws.send(JSON.stringify({
          type: 'message',
          sender: 'agent',
          text: `สวัสดีครับคุณ ${chatSessions.get(currentSessionId).name}! ยินดีต้อนรับสู่ Nexus Chat 👋`,
          timestamp: new Date().toISOString()
        }));
      }
      
      if (data.type === 'message') {
        const session = chatSessions.get(currentSessionId);
        
        if (!session) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Session not found'
          }));
          return;
        }
        
        // Store message
        session.messages.push({
          sender: 'user',
          text: data.text,
          timestamp: new Date()
        });
        
        // Echo message back (in real app, this would be agent response)
        setTimeout(() => {
          const responses = [
            'ขอบคุณสำหรับข้อความครับ 😊',
            'ได้รับข้อความของคุณแล้วครับ',
            'เข้าใจครับ ให้ช่วยอะไรเพิ่มเติมไหมครับ?',
            'รับทราบครับ 👍'
          ];
          
          const randomResponse = responses[Math.floor(Math.random() * responses.length)];
          
          ws.send(JSON.stringify({
            type: 'message',
            sender: 'agent',
            text: randomResponse,
            timestamp: new Date().toISOString()
          }));
          
          session.messages.push({
            sender: 'agent',
            text: randomResponse,
            timestamp: new Date()
          });
        }, 1000);
      }
      
      if (data.type === 'file') {
        const session = chatSessions.get(currentSessionId);
        
        if (session) {
          session.messages.push({
            sender: 'user',
            type: 'file',
            fileUrl: data.fileUrl,
            fileName: data.fileName,
            timestamp: new Date()
          });
          
          // Agent acknowledges file
          setTimeout(() => {
            ws.send(JSON.stringify({
              type: 'message',
              sender: 'agent',
              text: `ได้รับไฟล์ "${data.fileName}" เรียบร้อยแล้วครับ 📎`,
              timestamp: new Date().toISOString()
            }));
          }, 500);
        }
      }
      
    } catch (error) {
      console.error('WebSocket message error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid message format'
      }));
    }
  });
  
  ws.on('close', () => {
    console.log('WebSocket connection closed');
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// Main route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'demo.html'));
});

server.listen(port, () => {
  console.log(`🚀 Nexus Chat Server running on http://localhost:${port}`);
  console.log(`📡 WebSocket server is ready`);
});
