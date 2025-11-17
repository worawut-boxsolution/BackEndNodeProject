// Nexus Chat Embed Script
(function() {
  'use strict';

  const NexusChat = {
    config: {
      position: 'bottom-right',
      primaryColor: '#6366f1',
      secondaryColor: '#8b5cf6',
      greeting: 'สวัสดีครับ! มีอะไรให้ช่วยไหมครับ?',
      serverUrl: window.location.origin
    },

    init: function(options) {
      // Merge options with default config
      this.config = { ...this.config, ...options };
      
      // Inject styles
      this.injectStyles();
      
      // Create widget
      this.createWidget();
      
      // Add event listeners
      this.attachEventListeners();
    },

    injectStyles: function() {
      const style = document.createElement('style');
      style.textContent = `
        /* Nexus Chat Embed Styles */
        #nexus-chat-container {
          position: fixed;
          ${this.config.position.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
          ${this.config.position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
          z-index: 999999;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        }

        #nexus-chat-button {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: linear-gradient(135deg, ${this.config.primaryColor} 0%, ${this.config.secondaryColor} 100%);
          border: none;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          transition: all 0.3s ease;
          animation: pulse 2s infinite;
        }

        #nexus-chat-button:hover {
          transform: scale(1.1);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
        }

        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          }
          50% {
            box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
          }
        }

        #nexus-chat-widget {
          position: fixed;
          ${this.config.position.includes('bottom') ? 'bottom: 90px;' : 'top: 90px;'}
          ${this.config.position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
          width: 380px;
          height: 600px;
          background: white;
          border-radius: 16px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
          display: none;
          flex-direction: column;
          overflow: hidden;
          animation: slideUp 0.3s ease-out;
          z-index: 999998;
        }

        #nexus-chat-widget.active {
          display: flex;
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .nexus-chat-header {
          background: linear-gradient(135deg, ${this.config.primaryColor} 0%, ${this.config.secondaryColor} 100%);
          color: white;
          padding: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .nexus-chat-header-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .nexus-chat-avatar {
          width: 40px;
          height: 40px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
        }

        .nexus-chat-header-text h3 {
          font-size: 16px;
          font-weight: 600;
          margin: 0 0 2px 0;
        }

        .nexus-chat-status {
          font-size: 12px;
          opacity: 0.9;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .nexus-status-dot {
          width: 8px;
          height: 8px;
          background: #10b981;
          border-radius: 50%;
          animation: statusPulse 2s infinite;
        }

        @keyframes statusPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .nexus-close-btn {
          background: rgba(255, 255, 255, 0.2);
          border: none;
          color: white;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 18px;
          transition: background 0.2s;
        }

        .nexus-close-btn:hover {
          background: rgba(255, 255, 255, 0.3);
        }

        #nexus-chat-iframe {
          flex: 1;
          border: none;
          width: 100%;
        }

        /* Mobile responsive */
        @media (max-width: 768px) {
          #nexus-chat-widget {
            width: calc(100vw - 40px);
            height: calc(100vh - 40px);
            ${this.config.position.includes('bottom') ? 'bottom: 20px;' : 'top: 20px;'}
            ${this.config.position.includes('right') ? 'right: 20px;' : 'left: 20px;'}
          }
        }

        /* Notification badge */
        .nexus-notification-badge {
          position: absolute;
          top: -5px;
          right: -5px;
          background: #ef4444;
          color: white;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 600;
          animation: bounce 0.5s ease;
        }

        @keyframes bounce {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
      `;
      document.head.appendChild(style);
    },

    createWidget: function() {
      // Create container
      const container = document.createElement('div');
      container.id = 'nexus-chat-container';

      // Create chat button
      const button = document.createElement('button');
      button.id = 'nexus-chat-button';
      button.innerHTML = '💬';
      button.setAttribute('aria-label', 'Open chat');

      // Create widget
      const widget = document.createElement('div');
      widget.id = 'nexus-chat-widget';

      // Create header
      const header = document.createElement('div');
      header.className = 'nexus-chat-header';
      header.innerHTML = `
        <div class="nexus-chat-header-info">
          <div class="nexus-chat-avatar">💬</div>
          <div class="nexus-chat-header-text">
            <h3>Nexus Chat</h3>
            <div class="nexus-chat-status">
              <span class="nexus-status-dot"></span>
              <span>ออนไลน์</span>
            </div>
          </div>
        </div>
        <button class="nexus-close-btn" id="nexus-close-btn">×</button>
      `;

      // Create iframe
      const iframe = document.createElement('iframe');
      iframe.id = 'nexus-chat-iframe';
      iframe.src = `${this.config.serverUrl}/chat-widget.html`;
      iframe.allow = 'camera; microphone';

      // Append elements
      widget.appendChild(header);
      widget.appendChild(iframe);
      container.appendChild(button);
      container.appendChild(widget);
      document.body.appendChild(container);
    },

    attachEventListeners: function() {
      const button = document.getElementById('nexus-chat-button');
      const widget = document.getElementById('nexus-chat-widget');
      const closeBtn = document.getElementById('nexus-close-btn');

      button.addEventListener('click', () => {
        widget.classList.toggle('active');
        if (widget.classList.contains('active')) {
          button.style.display = 'none';
        }
      });

      closeBtn.addEventListener('click', () => {
        widget.classList.remove('active');
        button.style.display = 'flex';
      });

      // Close on escape key
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && widget.classList.contains('active')) {
          widget.classList.remove('active');
          button.style.display = 'flex';
        }
      });
    }
  };

  // Expose to global scope
  window.NexusChat = NexusChat;

  // Auto-init if data attributes are present
  document.addEventListener('DOMContentLoaded', () => {
    const script = document.currentScript || document.querySelector('script[src*="embed.js"]');
    if (script && script.hasAttribute('data-auto-init')) {
      const config = {
        position: script.getAttribute('data-position') || 'bottom-right',
        primaryColor: script.getAttribute('data-primary-color') || '#6366f1',
        greeting: script.getAttribute('data-greeting') || 'สวัสดีครับ! มีอะไรให้ช่วยไหมครับ?'
      };
      NexusChat.init(config);
    }
  });
})();
