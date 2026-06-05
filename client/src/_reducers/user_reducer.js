import { LOGIN_USER, REGISTER_USER, AUTH_USER, LOGOUT_USER } from '../_actions/types';

const initialState = {};

const userReducer = (state = initialState, action) => {
  switch (action.type) {
    case LOGIN_USER:
      if (action.error) return { ...state, loginSuccess: false };
      return { ...state, loginSuccess: action.payload.data.success };
    case REGISTER_USER:
      if (action.error) return { ...state, registerSuccess: false };
      return { ...state, registerSuccess: action.payload.data.success };
    case AUTH_USER:
      if (action.error) return { ...state, userData: { isAuth: false } };
      return { ...state, userData: action.payload.data };
    case LOGOUT_USER:
      return { ...state };
    default:
      return state;
  }
};

export default userReducer;
