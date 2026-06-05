import axios from 'axios';
import { LOGIN_USER, REGISTER_USER, AUTH_USER, LOGOUT_USER } from './types';
import { USER_SERVER } from '../components/Config';

export const loginUser = (dataToSubmit) => ({
  type: LOGIN_USER,
  payload: axios.post(`${USER_SERVER}/login`, dataToSubmit),
});

export const registerUser = (dataToSubmit) => ({
  type: REGISTER_USER,
  payload: axios.post(`${USER_SERVER}/register`, dataToSubmit),
});

export const authUser = () => ({
  type: AUTH_USER,
  payload: axios.get(`${USER_SERVER}/auth`),
});

export const logoutUser = () => ({
  type: LOGOUT_USER,
  payload: axios.get(`${USER_SERVER}/logout`),
});
