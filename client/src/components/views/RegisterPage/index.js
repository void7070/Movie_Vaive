import React from 'react';
import { useDispatch } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { Form as AntForm, Input, Button, message } from 'antd';
import { registerUser } from '../../../_actions/user_actions';

const registerSchema = Yup.object().shape({
  name: Yup.string().required('이름을 입력해주세요.'),
  lastname: Yup.string().required('성을 입력해주세요.'),
  email: Yup.string()
    .email('유효한 이메일을 입력해주세요.')
    .required('이메일을 입력해주세요.'),
  password: Yup.string()
    .min(5, '비밀번호는 5자 이상이어야 합니다.')
    .required('비밀번호를 입력해주세요.'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password'), null], '비밀번호가 일치하지 않습니다.')
    .required('비밀번호 확인을 입력해주세요.'),
});

const RegisterPage = () => {
  const dispatch = useDispatch();
  const history = useHistory();

  const handleSubmit = (values, { setSubmitting }) => {
    const { confirmPassword, ...dataToSubmit } = values;
    dispatch(registerUser(dataToSubmit)).then((response) => {
      if (response.error) {
        const errMsg = response.payload.response && response.payload.response.data && response.payload.response.data.message;
        message.error(errMsg || '회원가입 실패: 다시 시도해주세요.');
        setSubmitting(false);
        return;
      }
      if (response.payload.data.success) {
        message.success('회원가입이 완료되었습니다!');
        history.push('/login');
      } else {
        message.error('회원가입 실패: 다시 시도해주세요.');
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
      <h2 style={{ textAlign: 'center', marginBottom: '32px' }}>회원가입</h2>

      <Formik
        initialValues={{
          name: '',
          lastname: '',
          email: '',
          password: '',
          confirmPassword: '',
        }}
        validationSchema={registerSchema}
        onSubmit={handleSubmit}
      >
        {({ isSubmitting, touched, errors }) => (
          <Form>
            <AntForm.Item
              validateStatus={touched.name && errors.name ? 'error' : ''}
              help={<ErrorMessage name="name" />}
            >
              <Field name="name">
                {({ field }) => <Input {...field} placeholder="이름" size="large" />}
              </Field>
            </AntForm.Item>

            <AntForm.Item
              validateStatus={touched.lastname && errors.lastname ? 'error' : ''}
              help={<ErrorMessage name="lastname" />}
            >
              <Field name="lastname">
                {({ field }) => <Input {...field} placeholder="성" size="large" />}
              </Field>
            </AntForm.Item>

            <AntForm.Item
              validateStatus={touched.email && errors.email ? 'error' : ''}
              help={<ErrorMessage name="email" />}
            >
              <Field name="email">
                {({ field }) => <Input {...field} placeholder="이메일" size="large" />}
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

            <AntForm.Item
              validateStatus={
                touched.confirmPassword && errors.confirmPassword ? 'error' : ''
              }
              help={<ErrorMessage name="confirmPassword" />}
            >
              <Field name="confirmPassword">
                {({ field }) => (
                  <Input.Password {...field} placeholder="비밀번호 확인" size="large" />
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
              회원가입
            </Button>

            <div style={{ textAlign: 'center', marginTop: '16px', color: '#666' }}>
              이미 계정이 있으신가요?{' '}
              <Button type="link" style={{ padding: 0 }} onClick={() => history.push('/login')}>로그인</Button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default RegisterPage;
