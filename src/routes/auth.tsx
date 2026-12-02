import { Route } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { lazyNamed } from './lazyNamed';

const LoginPage = lazyNamed(() => import('../pages/auth/LoginPage'), 'LoginPage');
const SignupPage = lazyNamed(() => import('../pages/auth/SignupPage'), 'SignupPage');
const ForgotPasswordPage = lazyNamed(() => import('../pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const OnboardingPage = lazyNamed(() => import('../pages/auth/OnboardingPage'), 'OnboardingPage');
const InviteAcceptPage = lazyNamed(() => import('../pages/auth/InviteAcceptPage'), 'InviteAcceptPage');

export const authRoutes = (
  <Route element={<AuthLayout />}>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/onboarding" element={<OnboardingPage />} />
    <Route path="/onboarding/*" element={<OnboardingPage />} />
    <Route path="/invite/:token" element={<InviteAcceptPage />} />
  </Route>
);
