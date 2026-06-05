import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { authUser } from '../_actions/user_actions';

/**
 * 라우트 접근 제어 HOC
 * @param {React.Component} SpecificComponent - 감쌀 컴포넌트
 * @param {boolean|null} option - null: 누구나 접근 가능, true: 로그인만, false: 비로그인만
 * @param {boolean} adminRoute - true: 관리자만
 */
const auth = (SpecificComponent, option, adminRoute = null) => {
  const AuthenticationCheck = (props) => {
    const dispatch = useDispatch();
    const history = useHistory();

    useEffect(() => {
      dispatch(authUser())
        .then((response) => {
          const data = response.payload && response.payload.data;
          const isAuth = data && data.isAuth;

          if (!isAuth) {
            if (option) {
              history.push('/login');
            }
          } else {
            if (adminRoute && !data.isAdmin) {
              history.push('/');
            } else if (option === false) {
              history.push('/');
            }
          }
        })
        .catch(() => {
          if (option) {
            history.push('/login');
          }
        });
    }, [dispatch, history]);

    return <SpecificComponent {...props} />;
  };

  return AuthenticationCheck;
};

export default auth;
