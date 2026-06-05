import React, { useState } from 'react';
import { Divider, Select } from 'antd';
import CommentaryAudioPlayer from './CommentaryAudioPlayer';

const { Option } = Select;

const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

const CommentarySection = ({ commentary }) => {
  const [playbackRate, setPlaybackRate] = useState(1.0);

  if (!commentary) return null;

  return (
    <div style={{ marginTop: '24px' }}>
      <Divider />
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
        <h3 style={{ margin: 0 }}>오디오 해설</h3>
        {commentary && commentary.audioPath && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: '#666' }}>재생 속도:</span>
            <Select
              value={playbackRate}
              onChange={setPlaybackRate}
              style={{ width: '90px' }}
              size="small"
            >
              {SPEED_OPTIONS.map((s) => (
                <Option key={s} value={s}>{s}x</Option>
              ))}
            </Select>
          </div>
        )}
      </div>
      <CommentaryAudioPlayer commentary={commentary} playbackRate={playbackRate} />
    </div>
  );
};

export default CommentarySection;
