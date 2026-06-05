import React, { useState } from 'react';
import { Divider, Tag, Empty } from 'antd';

const ReviewCard = ({ review }) => {
  const [expanded, setExpanded] = useState(false);
  const { author_details, author, content, created_at } = review;
  const rating = author_details && author_details.rating;
  const MAX_LEN = 300;
  const isLong = content.length > MAX_LEN;

  return (
    <div
      style={{
        background: '#fafafa',
        border: '1px solid #f0f0f0',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontWeight: 'bold', color: '#333' }}>
          {author_details && author_details.name ? author_details.name : author}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {rating && <Tag color="gold">★ {rating} / 10</Tag>}
          <span style={{ fontSize: '12px', color: '#aaa' }}>
            {new Date(created_at).toLocaleDateString('ko-KR')}
          </span>
        </div>
      </div>
      <p style={{ color: '#555', lineHeight: '1.7', marginBottom: isLong ? '8px' : 0, whiteSpace: 'pre-line' }}>
        {expanded || !isLong ? content : content.slice(0, MAX_LEN) + '...'}
      </p>
      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            background: 'none',
            border: 'none',
            color: '#1890ff',
            cursor: 'pointer',
            padding: 0,
            fontSize: '13px',
          }}
        >
          {expanded ? '접기 ▲' : '더 보기 ▼'}
        </button>
      )}
    </div>
  );
};

const ReviewSection = ({ reviews }) => {
  return (
    <div style={{ marginTop: '40px' }}>
      <Divider />
      <h3 style={{ marginBottom: '20px' }}>관람객 리뷰</h3>
      {reviews && reviews.length > 0 ? (
        reviews.map((review) => <ReviewCard key={review.id} review={review} />)
      ) : (
        <Empty description="등록된 리뷰가 없습니다." image={Empty.PRESENTED_IMAGE_SIMPLE} />
      )}
    </div>
  );
};

export default ReviewSection;
