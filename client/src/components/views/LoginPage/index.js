import React from 'react';
import { useDispatch } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { Form as AntForm, Input, Button, message } from 'antd';
import { loginUser } from '../../../_actions/user_actions';

const loginSchema = Yup.object().shape({
  email: Yup.string()
    .email('유효한 이메일을 입력해주세요.')
    .required('이메일을 입력해주세요.'),
  password: Yup.string()
    .min(5, '비밀번호는 5자 이상이어야 합니다.')
    .required('비밀번호를 입력해주세요.'),
});

const LoginPage = () => {
  const dispatch = useDispatch();
  const history = useHistory();

  const handleSubmit = (values, { setSubmitting }) => {
    dispatch(loginUser(values)).then((response) => {
      if (response.error) {
        const errMsg = response.payload.response && response.payload.response.data && response.payload.response.data.message;
        message.error(errMsg || '로그인 실패: 이메일 또는 비밀번호를 확인해주세요.');
        setSubmitting(false);
        return;
      }
      if (response.payload.data.success) {
        history.push('/');
      } else {
        message.error('로그인 실패: 이메일 또는 비밀번호를 확인해주세요.');
      }
      setSubmitting(false);
    });
  };

  return (
    <div
      style={{
        maxWidth: '420px',
        margin: '60px auto',
        padding: '40px',
        boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
        borderRadius: '8px',
        background: '#fff',
      }}
    >
      <h2 style={{ textAlign: 'center', marginBottom: '32px' }}>로그인</h2>

      <Formik
        initialValues={{ email: '', password: '' }}
        validationSchema={loginSchema}
        onSubmit={handleSubmit}
      >
        {({ isSubmitting, touched, errors }) => (
          <Form>
            <AntForm.Item
              validateStatus={touched.email && errors.email ? 'error' : ''}
              help={<ErrorMessage name="email" />}
            >
              <Field name="email">
                {({ field }) => (
                  <Input {...field} placeholder="이메일" size="large" />
                )}
              </Field>
            </AntForm.Item>

            <AntForm.Item
              validateStatus={touched.password && errors.password ? 'error' : ''}
              help={<ErrorMessage name="password" />}
            >
              <Field name="password">
                {({ field }) => (
                  <Input.Password {...field} placeholder="비밀번호" size="large" />
                )}
              </Field>
            </AntForm.Item>

            <Button
              type="primary"
              htmlType="submit"
              loading={isSubmitting}
              block
              size="large"
              style={{ marginTop: '8px' }}
            >
              로그인
            </Button>

            <div style={{ textAlign: 'center', marginTop: '16px', color: '#666' }}>
              계정이 없으신가요?{' '}
              <Button type="link" style={{ padding: 0 }} onClick={() => history.push('/register')}>회원가입</Button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default LoginPage;
