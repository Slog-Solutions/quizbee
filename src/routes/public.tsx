import { Route } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { lazyNamed } from './lazyNamed';

const HomePage = lazyNamed(() => import('../pages/public/HomePage'), 'HomePage');
const PlatformPage = lazyNamed(() => import('../pages/public/PlatformPage'), 'PlatformPage');
const SolutionsPage = lazyNamed(() => import('../pages/public/SolutionsPage'), 'SolutionsPage');
const SolutionDetailPage = lazyNamed(() => import('../pages/public/SolutionDetailPage'), 'SolutionDetailPage');
const PricingPage = lazyNamed(() => import('../pages/public/PricingPage'), 'PricingPage');
const CustomersPage = lazyNamed(() => import('../pages/public/CustomersPage'), 'CustomersPage');
const CustomerDetailPage = lazyNamed(() => import('../pages/public/CustomerDetailPage'), 'CustomerDetailPage');
const ResourcesPage = lazyNamed(() => import('../pages/public/ResourcesPage'), 'ResourcesPage');
const BlogIndexPage = lazyNamed(() => import('../pages/public/BlogIndexPage'), 'BlogIndexPage');
const BlogPostPage = lazyNamed(() => import('../pages/public/BlogPostPage'), 'BlogPostPage');
const WebinarsPage = lazyNamed(() => import('../pages/public/WebinarsPage'), 'WebinarsPage');
const WebinarDetailPage = lazyNamed(() => import('../pages/public/WebinarDetailPage'), 'WebinarDetailPage');
const AboutPage = lazyNamed(() => import('../pages/public/AboutPage'), 'AboutPage');
const ContactPage = lazyNamed(() => import('../pages/public/ContactPage'), 'ContactPage');
const HelpPage = lazyNamed(() => import('../pages/public/HelpPage'), 'HelpPage');
const PrivacyPage = lazyNamed(() => import('../pages/public/PrivacyPage'), 'PrivacyPage');
const TermsPage = lazyNamed(() => import('../pages/public/TermsPage'), 'TermsPage');

export const publicRoutes = (
  <Route element={<PublicLayout />}>
    <Route path="/" element={<HomePage />} />
    <Route path="/platform" element={<PlatformPage />} />
    <Route path="/solutions" element={<SolutionsPage />} />
    <Route path="/solutions/:slug" element={<SolutionDetailPage />} />
    <Route path="/pricing" element={<PricingPage />} />
    <Route path="/customers" element={<CustomersPage />} />
    <Route path="/customers/:slug" element={<CustomerDetailPage />} />
    <Route path="/resources" element={<ResourcesPage />} />
    <Route path="/resources/blog" element={<BlogIndexPage />} />
    <Route path="/resources/blog/:slug" element={<BlogPostPage />} />
    <Route path="/resources/webinars" element={<WebinarsPage />} />
    <Route path="/resources/webinars/:slug" element={<WebinarDetailPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/help" element={<HelpPage />} />
    <Route path="/privacy" element={<PrivacyPage />} />
    <Route path="/terms" element={<TermsPage />} />
  </Route>
);
