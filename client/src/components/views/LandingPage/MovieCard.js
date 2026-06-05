import React from 'react';
import { Card } from 'antd';
import { withRouter } from 'react-router-dom';
import { IMAGE_BASE_URL } from '../../Config';

const { Meta } = Card;

const MovieCard = ({ movie, history }) => {
  const handleClick = () => {
    history.push(`/movie/${movie.id}`);
  };

  return (
    <Card
      hoverable
      onClick={handleClick}
      style={{ overflow: 'hidden' }}
      cover={
        movie.poster_path ? (
          <img
            alt={movie.title}
            src={`${IMAGE_BASE_URL}w300${movie.poster_path}`}
            style={{ height: '280px', objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              height: '280px',
              background: '#f0f0f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#aaa',
              fontSize: '14px',
            }}
          >
            이미지 없음
          </div>
        )
      }
    >
      <Meta
        title={movie.title}
        description={`평점: ${movie.vote_average} / 10`}
      />
    </Card>
  );
};

export default withRouter(MovieCard);
