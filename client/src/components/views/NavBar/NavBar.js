import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { withRouter } from 'react-router-dom';
import { Layout, Menu, Icon, Drawer, Button } from 'antd';
import { logoutUser } from '../../../_actions/user_actions';

const { Header } = Layout;

const NavBar = (props) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  const [drawerVisible, setDrawerVisible] = useState(false);

  const isAuth = user.userData && user.userData.isAuth;

  const handleLogout = () => {
    dispatch(logoutUser()).then(() => {
      props.history.push('/login');
    });
  };

  const menuItems = isAuth
    ? [
        { key: 'home', label: '홈', path: '/' },
        { key: 'favorite', label: '즐겨찾기', path: '/favorite' },
        { key: 'logout', label: '로그아웃', action: handleLogout },
      ]
    : [
        { key: 'home', label: '홈', path: '/' },
        { key: 'login', label: '로그인', path: '/login' },
        { key: 'register', label: '회원가입', path: '/register' },
      ];

  const handleMenuClick = (item) => {
    if (item.action) {
      item.action();
    } else {
      props.history.push(item.path);
    }
    setDrawerVisible(false);
  };

  return (
    <Header
      style={{
        position: 'fixed',
        zIndex: 100,
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
      }}
    >
      <div
        style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' }}
        onClick={() => props.history.push('/')}
      >
        <Icon type="video-camera" style={{ marginRight: '8px' }} />
        MovieApp
      </div>

      {/* 데스크톱 메뉴 */}
      <Menu theme="dark" mode="horizontal" style={{ lineHeight: '64px' }}>
        {menuItems.map((item) => (
          <Menu.Item key={item.key} onClick={() => handleMenuClick(item)}>
            {item.label}
          </Menu.Item>
        ))}
      </Menu>

      {/* 모바일 햄버거 버튼 */}
      <Button
        type="link"
        style={{ color: '#fff' }}
        onClick={() => setDrawerVisible(true)}
        className="mobile-menu-btn"
      >
        <Icon type="menu" />
      </Button>

      {/* 모바일 드로어 */}
      <Drawer
        title="메뉴"
        placement="right"
        onClose={() => setDrawerVisible(false)}
        visible={drawerVisible}
      >
        <Menu mode="vertical">
          {menuItems.map((item) => (
            <Menu.Item key={item.key} onClick={() => handleMenuClick(item)}>
              {item.label}
            </Menu.Item>
          ))}
        </Menu>
      </Drawer>
    </Header>
  );
};

export default withRouter(NavBar);
