import { Route } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { lazyNamed } from './lazyNamed';

const HomePage = lazyNamed(() => import('../pages/public/HomePage'), 'HomePage');
const BillingPlanPage = lazyNamed(() => import('../pages/app/BillingPlanPage'), 'BillingPlanPage');

export const publicRoutes = (
  <Route element={<PublicLayout />}>
    <Route path="/" element={<HomePage />} />
    <Route path="/pricing" element={<BillingPlanPage layout="public" />} />
  </Route>
);
