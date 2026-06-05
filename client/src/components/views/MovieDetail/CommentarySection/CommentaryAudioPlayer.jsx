import React, { useRef, useEffect } from 'react';

const BASE_URL = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';

const CommentaryAudioPlayer = ({ commentary, playbackRate }) => {
  const audioRef = useRef(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  if (!commentary || !commentary.audioPath) {
    return (
      <p style={{ color: '#aaa', fontStyle: 'italic' }}>
        아직 오디오 해설이 등록되지 않았습니다.
      </p>
    );
  }

  return (
    <div>
      {commentary.script && (
        <p style={{ color: '#555', lineHeight: '1.8', marginBottom: '16px' }}>
          {commentary.script}
        </p>
      )}
      <audio
        ref={audioRef}
        controls
        src={`${BASE_URL}/media/${commentary.audioPath}`}
        style={{ width: '100%' }}
      >
        브라우저가 오디오 재생을 지원하지 않습니다.
      </audio>
    </div>
  );
};

export default CommentaryAudioPlayer;
