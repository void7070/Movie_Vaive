import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';
import { Button, Spin, Row, Col, Divider, Tag, message } from 'antd';
import { API_URL, API_KEY, IMAGE_BASE_URL, FAVORITE_SERVER, COMMENTARY_SERVER } from '../../Config';
import CommentarySection from './CommentarySection/CommentarySection';
import ReviewSection from './ReviewSection/ReviewSection';

const MovieDetail = () => {
  const { movieId } = useParams();
  const user = useSelector((state) => state.user);

  const [movie, setMovie] = useState(null);
  const [credits, setCredits] = useState(null);
  const [loading, setLoading] = useState(true);
  const [favorited, setFavorited] = useState(false);
  const [favoriteNumber, setFavoriteNumber] = useState(0);
  const [showCast, setShowCast] = useState(false);
  const [commentary, setCommentary] = useState(null);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    fetchMovieData();
    fetchCommentary();
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId]);

  useEffect(() => {
    if (user.userData) {
      fetchFavoriteData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, user.userData]);

  const fetchReviews = async () => {
    try {
      const res = await axios.get(
        `${API_URL}/movie/${movieId}/reviews?api_key=${API_KEY}&language=en-US`
      );
      setReviews(res.data.results || []);
    } catch {
      // 리뷰 없음 — 무시
    }
  };

  const fetchCommentary = async () => {
    try {
      const res = await axios.get(`${COMMENTARY_SERVER}/${movieId}`);
      if (res.data.success) setCommentary(res.data.commentary);
    } catch {
      // 해설 없음 — 무시
    }
  };

  const fetchMovieData = async () => {
    setLoading(true);
    try {
      const [movieRes, creditsRes] = await Promise.all([
        axios.get(`${API_URL}/movie/${movieId}?api_key=${API_KEY}&language=ko-KR`),
        axios.get(`${API_URL}/movie/${movieId}/credits?api_key=${API_KEY}&language=ko-KR`),
      ]);
      setMovie(movieRes.data);
      setCredits(creditsRes.data);
    } catch (err) {
      console.error('영화 데이터 로드 실패:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchFavoriteData = async () => {
    try {
      const [favCountRes, favoritedRes] = await Promise.all([
        axios.post(`${FAVORITE_SERVER}/favoriteNumber`, { movieId }),
        axios.post(`${FAVORITE_SERVER}/favorited`, {
          movieId,
          userFrom: user.userData._id,
        }),
      ]);
      setFavoriteNumber(favCountRes.data.favoriteNumber);
      setFavorited(favoritedRes.data.favorited);
    } catch (err) {
      console.error('즐겨찾기 정보 로드 실패:', err.message);
    }
  };

  const handleFavorite = async () => {
    if (!user.userData || !user.userData.isAuth) {
      message.warning('즐겨찾기는 로그인 후 이용할 수 있습니다.');
      return;
    }

    try {
      if (favorited) {
        const res = await axios.post(`${FAVORITE_SERVER}/removeFromFavorite`, {
          movieId,
          userFrom: user.userData._id,
        });
        if (res.data.success) {
          setFavorited(false);
          setFavoriteNumber((prev) => prev - 1);
          message.success('즐겨찾기에서 제거했습니다.');
        }
      } else {
        const res = await axios.post(`${FAVORITE_SERVER}/addToFavorite`, {
          movieId,
          userFrom: user.userData._id,
          movieTitle: movie.title,
          moviePost: movie.poster_path,
          movieRunTime: String(movie.runtime),
        });
        if (res.data.success) {
          setFavorited(true);
          setFavoriteNumber((prev) => prev + 1);
          message.success('즐겨찾기에 추가했습니다.');
        }
      }
    } catch (err) {
      message.error('처리 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '120px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!movie) return null;

  return (
    <div style={{ padding: '40px' }}>
      {/* 백드롭 배너 */}
      {movie.backdrop_path && (
        <div
          style={{
            width: '100%',
            height: '300px',
            backgroundImage: `url(${IMAGE_BASE_URL}w1280${movie.backdrop_path})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderRadius: '8px',
            marginBottom: '32px',
          }}
        />
      )}

      <Row gutter={40}>
        {/* 포스터 */}
        <Col xs={24} md={7}>
          {movie.poster_path ? (
            <img
              src={`${IMAGE_BASE_URL}w500${movie.poster_path}`}
              alt={movie.title}
              style={{ width: '100%', borderRadius: '8px', boxShadow: '0 4px 16px rgba(0,0,0,0.2)' }}
            />
          ) : (
            <div
              style={{
                background: '#f0f0f0',
                height: '420px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#aaa',
              }}
            >
              이미지 없음
            </div>
          )}
        </Col>

        {/* 상세 정보 */}
        <Col xs={24} md={17}>
          <h1 style={{ fontSize: '32px', marginBottom: '8px' }}>{movie.title}</h1>
          {movie.original_title !== movie.title && (
            <p style={{ color: '#888', marginBottom: '8px' }}>{movie.original_title}</p>
          )}
          {movie.tagline && (
            <p style={{ color: '#aaa', fontStyle: 'italic', marginBottom: '16px' }}>
              "{movie.tagline}"
            </p>
          )}

          <div style={{ marginBottom: '16px' }}>
            <Tag color="gold">★ {movie.vote_average}</Tag>
            {movie.runtime > 0 && <Tag color="blue">{movie.runtime}분</Tag>}
            {movie.release_date && <Tag>{movie.release_date.slice(0, 4)}년</Tag>}
            {movie.genres &&
              movie.genres.map((g) => (
                <Tag key={g.id} color="purple">
                  {g.name}
                </Tag>
              ))}
          </div>

          {movie.overview && (
            <p style={{ lineHeight: '1.8', marginBottom: '24px', color: '#333' }}>
              {movie.overview}
            </p>
          )}

          <Divider />

          {/* 즐겨찾기 버튼 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <Button
              type={favorited ? 'danger' : 'primary'}
              size="large"
              onClick={handleFavorite}
            >
              {favorited ? '★ 즐겨찾기 제거' : '☆ 즐겨찾기 추가'}
            </Button>
            <span style={{ color: '#888' }}>
              {favoriteNumber}명이 즐겨찾기했습니다.
            </span>
          </div>

          <Divider />

          {/* 출연진 토글 */}
          <Button onClick={() => setShowCast(!showCast)} size="large">
            {showCast ? '출연진 숨기기 ▲' : '출연진 보기 ▼'}
          </Button>

          {showCast && credits && credits.cast.length > 0 && (
            <Row gutter={[12, 16]} style={{ marginTop: '20px' }}>
              {credits.cast.slice(0, 12).map((actor) => (
                <Col key={actor.id} xs={8} sm={6} md={4}>
                  <div style={{ textAlign: 'center' }}>
                    {actor.profile_path ? (
                      <img
                        src={`${IMAGE_BASE_URL}w185${actor.profile_path}`}
                        alt={actor.name}
                        style={{
                          width: '72px',
                          height: '72px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '72px',
                          height: '72px',
                          borderRadius: '50%',
                          background: '#d9d9d9',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '24px',
                          margin: '0 auto',
                        }}
                      >
                        ?
                      </div>
                    )}
                    <p style={{ fontSize: '12px', marginTop: '6px', marginBottom: '2px', fontWeight: 'bold' }}>
                      {actor.name}
                    </p>
                    <p style={{ fontSize: '11px', color: '#888', marginBottom: 0 }}>
                      {actor.character}
                    </p>
                  </div>
                </Col>
              ))}
            </Row>
          )}
        </Col>
      </Row>

      {/* TMDB 리뷰 섹션 */}
      <ReviewSection reviews={reviews} />

      {/* 오디오 해설 섹션 — 관리자 등록 시에만 표시 */}
      <CommentarySection commentary={commentary} />
    </div>
  );
};

export default MovieDetail;
