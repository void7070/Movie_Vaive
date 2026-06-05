import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Table, Button, Popover, message } from 'antd';
import { FAVORITE_SERVER, IMAGE_BASE_URL } from '../../Config';

const FavoritePage = () => {
  const user = useSelector((state) => state.user);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user.userData) {
      fetchFavorites();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.userData]);

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${FAVORITE_SERVER}/getFavoredMovie`, {
        userFrom: user.userData._id,
      });
      if (res.data.success) {
        setFavorites(res.data.favorites);
      }
    } catch (err) {
      console.error('즐겨찾기 로드 실패:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (movieId) => {
    try {
      const res = await axios.post(`${FAVORITE_SERVER}/removeFromFavorite`, {
        movieId,
        userFrom: user.userData._id,
      });
      if (res.data.success) {
        message.success('즐겨찾기에서 제거되었습니다.');
        setFavorites((prev) => prev.filter((f) => f.movieId !== movieId));
      }
    } catch (err) {
      message.error('제거 중 오류가 발생했습니다.');
    }
  };

  const columns = [
    {
      title: '포스터',
      dataIndex: 'moviePost',
      key: 'moviePost',
      render: (moviePost, record) => (
        <Popover
          content={
            moviePost ? (
              <img
                src={`${IMAGE_BASE_URL}w300${moviePost}`}
                alt={record.movieTitle}
                style={{ width: '200px', borderRadius: '4px' }}
              />
            ) : (
              <span>이미지 없음</span>
            )
          }
          title={record.movieTitle}
        >
          {moviePost ? (
            <img
              src={`${IMAGE_BASE_URL}w92${moviePost}`}
              alt={record.movieTitle}
              style={{ width: '56px', borderRadius: '4px', cursor: 'pointer' }}
            />
          ) : (
            <span style={{ color: '#aaa' }}>-</span>
          )}
        </Popover>
      ),
    },
    {
      title: '제목',
      dataIndex: 'movieTitle',
      key: 'movieTitle',
    },
    {
      title: '런타임',
      dataIndex: 'movieRunTime',
      key: 'movieRunTime',
      render: (val) => (val && val !== '0' ? `${val}분` : '-'),
    },
    {
      title: '추가일',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val) => new Date(val).toLocaleDateString('ko-KR'),
    },
    {
      title: '관리',
      key: 'action',
      render: (_, record) => (
        <Button type="danger" size="small" onClick={() => handleRemove(record.movieId)}>
          삭제
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: '40px' }}>
      <h2 style={{ marginBottom: '24px' }}>내 즐겨찾기 목록</h2>
      <Table
        dataSource={favorites}
        columns={columns}
        rowKey="_id"
        loading={loading}
        locale={{ emptyText: '즐겨찾기한 영화가 없습니다.' }}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
};

export default FavoritePage;
