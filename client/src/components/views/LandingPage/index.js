import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Row, Col, Button, Spin, Input } from 'antd';
import { API_URL, API_KEY, IMAGE_BASE_URL } from '../../Config';
import MovieCard from './MovieCard';

const { Search } = Input;

const LandingPage = () => {
  const [movies, setMovies] = useState([]);
  const [heroImage, setHeroImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);

  useEffect(() => {
    fetchMovies(1);
  }, []);

  const fetchMovies = async (page) => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${API_URL}/movie/popular?api_key=${API_KEY}&language=ko-KR&page=${page}`
      );
      const results = response.data.results;
      if (page === 1) {
        setHeroImage(results[0]);
        setMovies(results);
      } else {
        setMovies((prev) => [...prev, ...results]);
      }
      setCurrentPage(page);
    } catch (err) {
      console.error('영화 데이터 로드 실패:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (value) => {
    const query = value.trim();
    if (!query) {
      handleClearSearch();
      return;
    }
    setLoading(true);
    setIsSearchMode(true);
    setSearchQuery(query);
    try {
      const response = await axios.get(
        `${API_URL}/search/movie?api_key=${API_KEY}&language=ko-KR&query=${encodeURIComponent(query)}&page=1`
      );
      setMovies(response.data.results);
    } catch (err) {
      console.error('검색 실패:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setIsSearchMode(false);
    setSearchQuery('');
    fetchMovies(1);
  };

  const loadMore = () => {
    fetchMovies(currentPage + 1);
  };

  return (
    <div style={{ width: '100%' }}>
      {/* 히어로 이미지 배너 */}
      {!isSearchMode && heroImage && heroImage.backdrop_path && (
        <div
          style={{
            width: '100%',
            height: '480px',
            backgroundImage: `url(${IMAGE_BASE_URL}w1280${heroImage.backdrop_path})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: 'flex',
            alignItems: 'flex-end',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
              width: '100%',
              padding: '40px',
            }}
          >
            <h2 style={{ color: '#fff', fontSize: '28px', marginBottom: '8px' }}>
              {heroImage.title}
            </h2>
            <p style={{ color: '#ddd', maxWidth: '600px', marginBottom: 0 }}>
              {heroImage.overview && heroImage.overview.slice(0, 150)}
              {heroImage.overview && heroImage.overview.length > 150 ? '...' : ''}
            </p>
          </div>
        </div>
      )}

      {/* 영화 목록 */}
      <div style={{ padding: '40px' }}>
        {/* 검색창 */}
        <div style={{ maxWidth: '480px', marginBottom: '32px' }}>
          <Search
            placeholder="영화 제목으로 검색..."
            allowClear
            enterButton="검색"
            size="large"
            onSearch={handleSearch}
            onClear={handleClearSearch}
          />
        </div>

        {/* 섹션 헤더 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
          <h2 style={{ marginBottom: 0 }}>
            {isSearchMode ? `"${searchQuery}" 검색 결과` : '인기 영화'}
          </h2>
          {isSearchMode && (
            <Button onClick={handleClearSearch}>인기 영화로 돌아가기</Button>
          )}
        </div>

        {loading && movies.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px' }}>
            <Spin size="large" />
          </div>
        ) : movies.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px', color: '#888' }}>
            검색 결과가 없습니다.
          </div>
        ) : (
          <Row gutter={[16, 24]}>
            {movies.map((movie) => (
              <Col key={movie.id} xs={12} sm={8} md={6} lg={4}>
                <MovieCard movie={movie} />
              </Col>
            ))}
          </Row>
        )}

        {!isSearchMode && (
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <Button
              onClick={loadMore}
              loading={loading}
              type="primary"
              size="large"
              disabled={loading}
            >
              더 보기
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LandingPage;
