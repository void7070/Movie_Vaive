import React, { useState, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Button, Input, Spin } from 'antd';
import { CHAT_SERVER } from '../Config';

const INITIAL_MESSAGE = {
  role: 'assistant',
  content: '안녕하세요! MovieApp 챗봇입니다. 영화 추천이나 배우 정보를 물어보세요.',
};

const ChatbotWidget = () => {
  const user = useSelector((state) => state.user);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userText = input.trim();
    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setInput('');
    setLoading(true);

    try {
      const clientHistory = messages.slice(1).slice(-8); // 인삿말 제외, 최근 8개
      const res = await axios.post(
        CHAT_SERVER,
        { text: userText, history: clientHistory },
        { withCredentials: true }
      );
      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: '죄송합니다. 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 1000 }}>
      {open && (
        <div
          style={{
            width: '360px',
            height: '480px',
            background: '#fff',
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
            display: 'flex',
            flexDirection: 'column',
            marginBottom: '12px',
            overflow: 'hidden',
          }}
        >
          {/* 헤더 */}
          <div
            style={{
              background: '#001529',
              color: '#fff',
              padding: '12px 16px',
              fontWeight: 'bold',
              fontSize: '15px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>MovieApp AI</span>
            {user.userData && user.userData.isAuth && (
              <span style={{ fontSize: '11px', color: '#aaa', fontWeight: 'normal' }}>
                대화 저장 중
              </span>
            )}
            <Button
              type="link"
              style={{ color: '#fff', padding: 0, fontSize: '16px' }}
              onClick={() => setOpen(false)}
            >
              ✕
            </Button>
          </div>

          {/* 메시지 영역 */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '12px',
              background: '#f7f7f7',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '8px 12px',
                    borderRadius:
                      msg.role === 'user' ? '12px 12px 0 12px' : '12px 12px 12px 0',
                    background: msg.role === 'user' ? '#1890ff' : '#fff',
                    color: msg.role === 'user' ? '#fff' : '#333',
                    fontSize: '13px',
                    lineHeight: '1.6',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Spin size="small" />
                <span style={{ fontSize: '12px', color: '#888' }}>답변을 생각 중입니다...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* 입력 영역 */}
          <div
            style={{
              padding: '8px 12px',
              borderTop: '1px solid #e8e8e8',
              display: 'flex',
              gap: '8px',
              background: '#fff',
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPressEnter={handleSend}
              placeholder="궁금한 내용을 입력하세요..."
              disabled={loading}
              style={{ fontSize: '13px' }}
            />
            <Button
              type="primary"
              onClick={handleSend}
              disabled={loading || !input.trim()}
            >
              전송
            </Button>
          </div>
        </div>
      )}

      {/* 플로팅 토글 버튼 */}
      <Button
        type="primary"
        shape="circle"
        onClick={() => setOpen(!open)}
        style={{
          width: '56px',
          height: '56px',
          fontSize: '22px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {open ? '✕' : '💬'}
      </Button>
    </div>
  );
};

export default ChatbotWidget;
