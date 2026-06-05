import React from 'react';
import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';
import { Layout } from 'antd';
import NavBar from './views/NavBar/NavBar';
import LandingPage from './views/LandingPage';
import LoginPage from './views/LoginPage';
import RegisterPage from './views/RegisterPage';
import MovieDetail from './views/MovieDetail';
import FavoritePage from './views/FavoritePage';
import auth from '../hoc/auth';
import ChatbotWidget from './ChatbotWidget/ChatbotWidget';

const { Content } = Layout;

const App = () => {
  return (
    <Router>
      <Layout style={{ minHeight: '100vh' }}>
        <NavBar />
        <Content style={{ paddingTop: '64px' }}>
          <Switch>
            <Route exact path="/" component={auth(LandingPage, null)} />
            <Route path="/login" component={auth(LoginPage, false)} />
            <Route path="/register" component={auth(RegisterPage, false)} />
            <Route path="/movie/:movieId" component={auth(MovieDetail, null)} />
            <Route path="/favorite" component={auth(FavoritePage, true)} />
          </Switch>
        </Content>
        <ChatbotWidget />
      </Layout>
    </Router>
  );
};

export default App;
