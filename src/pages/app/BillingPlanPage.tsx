import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useQuizbee } from '../../context/QuizbeeContext';
import { PricingSection } from '../../components/common/PricingSection';
import { Navbar } from '../../components/common/Navbar';
import { Footer } from '../../components/common/Footer';
import { Sidebar } from '../../components/app/Sidebar';
import { AppHeader } from '../../components/app/AppHeader';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { apiRequest } from '../../utils/api';
import {
  PLAN_CATALOG,
  isValidPlanId,
  type OrgSubscription,
  type PlanDefinition,
  type PlanId,
} from '../../../shared/plans';
import type { User } from '../../types';
import type { Permission } from '../../../shared/permissions';
import {
  AlertTriangle,
  CreditCard,
  CheckCircle2,
  Lock,
  Sparkles,
  Receipt,
  ShieldCheck,
  Gift,
  Building2,
  Smartphone,
  Landmark,
  X,
} from 'lucide-react';

interface BillingPlanPageProps {
  layout?: 'public' | 'teacher' | 'admin';
}

interface RazorpayOrderResponse {
  success?: boolean;
  error?: string;
  orderId: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  keyId?: string;
  mode: 'razorpay' | 'sandbox';
  plan: {
    id: PlanId;
    name: string;
    title: string;
    priceInr: number;
    priceLabel: string;
  };
}

interface RazorpayVerifyResponse {
  success?: boolean;
  message?: string;
  error?: string;
  token?: string;
  subscription?: OrgSubscription;
  user?: User;
  permissions?: Permission[];
  rolePortal?: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

async function ensureRazorpaySdkLoaded(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const BillingPlanPage: React.FC<BillingPlanPageProps> = ({ layout = 'teacher' }) => {
  const {
    currentUser,
    isAuthenticated,
    subscription,
    isPlanExhausted,
    activateFreePlan,
    applyAuthSession,
    addToast,
  } = useQuizbee();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isWelcome = searchParams.get('welcome') === '1';
  const preselectedPlanParam = searchParams.get('plan');
  const isPendingEducator =
    Boolean(isAuthenticated && currentUser?.role === 'teacher' && currentUser?.approvalStatus === 'pending');

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [organizationName, setOrganizationName] = useState('');
  const [startingOrderFor, setStartingOrderFor] = useState<PlanId | null>(null);
  const [sandboxCheckout, setSandboxCheckout] = useState<{
    order: RazorpayOrderResponse;
    plan: PlanDefinition;
  } | null>(null);
  const [razorpayMethod, setRazorpayMethod] = useState<'UPI / QR' | 'Card (Visa / RuPay / Mastercard)' | 'NetBanking'>('UPI / QR');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [activatingFree, setActivatingFree] = useState(false);

  const hasUsedFreePlan = Boolean(
    currentUser?.hasUsedFreePlan || subscription?.freePlanClaimed
  );

  const verifyPaymentPayload = async (
    payload: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
    plan: PlanDefinition,
    methodLabel: string
  ) => {
    const verifyRes = await apiRequest<RazorpayVerifyResponse>('/api/plans/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        paymentMethod: methodLabel,
        organizationName: organizationName.trim() || undefined,
      }),
    });

    if (verifyRes.ok && verifyRes.data?.success && verifyRes.data?.subscription) {
      if (verifyRes.data.token && verifyRes.data.user) {
        applyAuthSession(
          verifyRes.data.token,
          verifyRes.data.user,
          verifyRes.data.permissions,
          verifyRes.data.subscription
        );
      }
      await queryClient.invalidateQueries();
      addToast({
        type: 'success',
        title: `${plan.name} Plan Activated via Razorpay`,
        message:
          verifyRes.data.message ||
          `${plan.name} Plan (${plan.priceLabel}) unlocked successfully.`,
      });
      setSandboxCheckout(null);
      if (isWelcome || isPendingEducator) {
        navigate('/teacher', { replace: true });
      }
      return true;
    }

    addToast({
      type: 'error',
      title: 'Payment Verification Failed',
      message: verifyRes.data?.error || 'Could not verify Razorpay signature.',
    });
    return false;
  };

  const handleActivateFree = async () => {
    if (!isAuthenticated || !currentUser || currentUser.role === 'learner') {
      navigate('/signup?plan=free');
      return;
    }
    if (hasUsedFreePlan) {
      addToast({
        type: 'info',
        title: 'Free Starter Already Claimed',
        message: 'Upgrade to Basic (₹999), Standard (₹2,499), or Pro (₹4,999) via Razorpay.',
      });
      return;
    }
    setActivatingFree(true);
    try {
      const res = await activateFreePlan(organizationName.trim() || undefined);
      if (res.success) {
        await queryClient.invalidateQueries();
        if (isWelcome || isPendingEducator) {
          navigate('/teacher', { replace: true });
        }
      }
    } finally {
      setActivatingFree(false);
    }
  };

  const startRazorpayCheckout = async (plan: PlanDefinition) => {
    if (!isAuthenticated || !currentUser || currentUser.role === 'learner') {
      navigate(`/signup?plan=${plan.id}`);
      return;
    }
    if (plan.isFree) {
      await handleActivateFree();
      return;
    }

    setStartingOrderFor(plan.id);
    try {
      const orderRes = await apiRequest<RazorpayOrderResponse>('/api/plans/razorpay/order', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.id }),
      });

      if (!orderRes.ok || !orderRes.data?.orderId) {
        addToast({
          type: 'error',
          title: 'Order Creation Failed',
          message: orderRes.data?.error || 'Unable to initiate Razorpay checkout order.',
        });
        return;
      }

      const order = orderRes.data;
      if (order.mode === 'razorpay' && order.keyId) {
        const loaded = await ensureRazorpaySdkLoaded();
        if (loaded && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: order.keyId,
            amount: order.amountPaise,
            currency: order.currency || 'INR',
            name: 'Quizbee LMS',
            description: `${plan.title} (${plan.limits.quizzes} Quizzes + Modules)`,
            order_id: order.orderId,
            prefill: {
              name: currentUser.name,
              email: currentUser.email,
            },
            theme: { color: '#FF319F' },
            handler: (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              void verifyPaymentPayload(response, plan, 'Razorpay Checkout');
            },
          });
          rzp.open();
          return;
        }
      }

      setSandboxCheckout({ order, plan });
    } finally {
      setStartingOrderFor(null);
    }
  };

  useEffect(() => {
    if (
      preselectedPlanParam &&
      isValidPlanId(preselectedPlanParam) &&
      preselectedPlanParam !== 'free' &&
      isAuthenticated &&
      currentUser &&
      currentUser.role !== 'learner'
    ) {
      const planObj = PLAN_CATALOG[preselectedPlanParam];
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('plan');
      setSearchParams(nextParams, { replace: true });
      void startRazorpayCheckout(planObj);
    }
    // Only evaluate on mount / user load for deep-linked ?plan=
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, currentUser?.id]);

  const handleConfirmSandboxRazorpay = async () => {
    if (!sandboxCheckout) return;
    setProcessingPayment(true);
    try {
      const completeRes = await apiRequest<{
        success?: boolean;
        error?: string;
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
      }>('/api/plans/razorpay/sandbox-complete', {
        method: 'POST',
        body: JSON.stringify({ orderId: sandboxCheckout.order.orderId }),
      });

      if (
        !completeRes.ok ||
        !completeRes.data?.razorpay_order_id ||
        !completeRes.data?.razorpay_payment_id ||
        !completeRes.data?.razorpay_signature
      ) {
        addToast({
          type: 'error',
          title: 'Payment Authorization Failed',
          message: completeRes.data?.error || 'Could not authorize Razorpay test payment.',
        });
        return;
      }

      await verifyPaymentPayload(
        {
          razorpay_order_id: completeRes.data.razorpay_order_id,
          razorpay_payment_id: completeRes.data.razorpay_payment_id,
          razorpay_signature: completeRes.data.razorpay_signature,
        },
        sandboxCheckout.plan,
        `Razorpay • ${razorpayMethod}`
      );
    } finally {
      setProcessingPayment(false);
    }
  };

  const activePlanId =
    !isPendingEducator && subscription?.planId
      ? (subscription.planId as PlanId)
      : undefined;
  const quizzesUsed = Number(subscription?.usage?.quizzes ?? 0);
  const quizzesLimit = Number(subscription?.limits?.quizzes ?? 0);
  const quizPct = quizzesLimit > 0 ? Math.min(100, Math.round((quizzesUsed / quizzesLimit) * 100)) : 0;

  const usageMeters = subscription
    ? [
        {
          label: 'Quizzes & AI Generations',
          used: subscription.usage?.quizzes ?? 0,
          limit: subscription.limits?.quizzes ?? 0,
        },
        {
          label: 'Classes & Rosters',
          used: subscription.usage?.classes ?? 0,
          limit: subscription.limits?.classes ?? 0,
        },
        {
          label: 'Courses',
          used: subscription.usage?.courses ?? 0,
          limit: subscription.limits?.courses ?? 0,
        },
        {
          label: 'Live Sessions',
          used: subscription.usage?.sessions ?? 0,
          limit: subscription.limits?.sessions ?? 0,
        },
        {
          label: 'Assignments',
          used: subscription.usage?.assignments ?? 0,
          limit: subscription.limits?.assignments ?? 0,
        },
      ]
    : [];

  const content = (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Post-Signup / Pending Teacher Onboarding Banner */}
      {isAuthenticated && (isWelcome || isPendingEducator) && currentUser?.role !== 'learner' && (
        <div
          data-testid="welcome-plan-banner"
          className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-[#3D172D] via-[#4D1C39] to-[#2B1020] text-white shadow-xl space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF319F]/20 text-[#FFC48A] text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Step 2 of 2 • Activate Your Teaching Workspace</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Your account is ready! Choose your starter pack or buy a plan via Razorpay.
              </h2>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                Claim the one-time <strong>Free Starter Pack (₹0)</strong> to try 5 quizzes, 2 classes, 1 course &amp; 8 assignments right away, or unlock full capacity with Basic, Standard, or Pro via Razorpay.
              </p>
            </div>

            {!hasUsedFreePlan && (
              <button
                type="button"
                data-testid="activate-free-btn"
                disabled={activatingFree}
                onClick={() => void handleActivateFree()}
                className="px-6 py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#07261B] text-xs font-black flex items-center gap-2 shadow-lg shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Gift className="w-4 h-4" />
                <span>{activatingFree ? 'Activating...' : 'Start Free Starter Pack (₹0)'}</span>
              </button>
            )}
          </div>

          <div className="max-w-md">
            <label className="block text-[11px] font-bold text-[#FFC48A] mb-1.5 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>School / Coaching / Department Name (Optional)</span>
            </label>
            <input
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder={`${currentUser?.name || 'Educator'}'s Academy`}
              className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 outline-none focus:ring-2 focus:ring-[#FF319F]"
            />
          </div>
        </div>
      )}

      {/* Exhausted Lock Alert */}
      {isAuthenticated && !isPendingEducator && isPlanExhausted && subscription && (
        <div
          data-testid="plan-exhausted-banner"
          className="p-6 rounded-3xl bg-rose-50 border-2 border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-rose-950">
                Plan Limit Consumed ({quizzesUsed} / {quizzesLimit} Quizzes) — Functionality Locked
              </h2>
              <p className="text-xs text-rose-800 mt-1">
                All quiz creation, AI Studio, course management, class creation, and live hosting features are locked until you complete payment via Razorpay below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              void startRazorpayCheckout(
                PLAN_CATALOG[
                  subscription.planId && subscription.planId !== 'free' ? subscription.planId : 'basic'
                ]
              )
            }
            className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
          >
            {subscription.planId === 'free'
              ? 'Upgrade to Basic (₹999) via Razorpay'
              : `Renew ${subscription.planName} Plan via Razorpay`}
          </button>
        </div>
      )}

      {/* Active Subscription Meter Card */}
      {isAuthenticated && !isPendingEducator && subscription && currentUser?.role !== 'learner' && (
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#FF319F]/15 text-[#3D172D]">
                  Active Workspace License
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    isPlanExhausted
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {isPlanExhausted ? 'Limit Exhausted' : 'Active'}
                </span>
              </div>
              <h2 className="text-xl font-black text-[#3D172D] mt-1">
                {subscription.planName} Plan ({PLAN_CATALOG[subscription.planId]?.priceLabel || `₹${subscription.priceInr}`})
              </h2>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-bold text-[#756873]">Primary Quiz Generation Quota</p>
              <p className="text-lg font-black text-[#3D172D] font-mono">
                {quizzesUsed} / {quizzesLimit} Used ({Math.max(0, quizzesLimit - quizzesUsed)} left)
              </p>
            </div>
          </div>

          <div className="w-full h-3 rounded-full bg-[#F5EFF2] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                quizPct >= 100 ? 'bg-rose-600' : quizPct >= 80 ? 'bg-amber-500' : 'bg-[#FF319F]'
              }`}
              style={{ width: `${quizPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {usageMeters.map((m) => {
              const lockedModule = m.limit === 0;
              return (
                <div
                  key={m.label}
                  className={`p-3 rounded-2xl border text-xs ${
                    lockedModule
                      ? 'bg-slate-50 border-slate-200 text-slate-500'
                      : 'bg-[#FFF8F4] border-[#E8DDE4] text-[#3D172D]'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873] truncate">
                    {m.label}
                  </p>
                  <p className="text-sm font-black mt-1 font-mono">
                    {lockedModule ? 'Locked' : `${m.used} / ${m.limit}`}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
            <span className="text-[#756873] mr-1">Module Access:</span>
            {[
              { label: 'Course Builder', on: Boolean(subscription.features?.allowCourses) },
              { label: 'CSV Report Export', on: Boolean(subscription.features?.allowCsvExport) },
              { label: 'AI Full-Course Builder', on: Boolean(subscription.features?.allowAiCourseBuilder) },
              { label: 'AI Report Insights', on: Boolean(subscription.features?.allowAiReportInsights) },
            ].map((mod) => (
              <span
                key={mod.label}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                  mod.on && !isPlanExhausted
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-100 border-slate-200 text-slate-500'
                }`}
              >
                {mod.on && !isPlanExhausted ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <Lock className="w-3 h-3" />
                )}
                <span>{mod.label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Plan Cards (Free Starter ₹0 + Razorpay Basic ₹999 / Standard ₹2,499 / Pro ₹4,999) */}
      <PricingSection
        currentPlanId={activePlanId}
        isExhausted={isPlanExhausted}
        hasUsedFreePlan={hasUsedFreePlan}
        onSelectPlan={(plan) => void startRazorpayCheckout(plan)}
        actionLabelOverride={(plan) => {
          if (startingOrderFor === plan.id) return 'Opening Razorpay...';
          if (plan.isFree) {
            if (activatingFree) return 'Activating Free Starter...';
            if (activePlanId === 'free' && !isPlanExhausted) return 'Active Free Starter';
            if (hasUsedFreePlan) return 'Free Starter Already Used';
            return 'Activate Free Starter (₹0)';
          }
          if (activePlanId === plan.id && isPlanExhausted) {
            return `Renew via Razorpay — ${plan.priceLabel}`;
          }
          if (activePlanId === plan.id) {
            return `Buy Again via Razorpay — ${plan.priceLabel}`;
          }
          return `Pay via Razorpay — ${plan.priceLabel}`;
        }}
        compact={layout !== 'public'}
      />

      {/* Purchase & Razorpay History */}
      {isAuthenticated &&
        subscription?.purchaseHistory &&
        subscription.purchaseHistory.length > 0 && (
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-[#3D172D] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#FF319F]" />
              <span>Plan Billing &amp; Razorpay Payment History</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DDE4] text-[10px] font-bold uppercase text-[#756873]">
                    <th className="py-2 pr-4">Invoice / Payment ID</th>
                    <th className="py-2 pr-4">Plan</th>
                    <th className="py-2 pr-4">Amount (INR)</th>
                    <th className="py-2 pr-4">Payment Method</th>
                    <th className="py-2">Activated On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFF2]">
                  {[...subscription.purchaseHistory].reverse().map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-4 font-mono text-[#756873]">
                        <div>{row.id}</div>
                        {row.razorpayPaymentId && (
                          <div className="text-[10px] text-sky-700 font-bold">
                            {row.razorpayPaymentId}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 font-bold text-[#3D172D]">{row.planName} Plan</td>
                      <td className="py-2.5 pr-4 font-mono font-bold text-emerald-700">
                        ₹{Number(row.priceInr || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 pr-4 text-[#756873]">{row.paymentMethod || 'Razorpay Checkout'}</td>
                      <td className="py-2.5 text-[#756873]">
                        {row.purchasedAt ? new Date(row.purchasedAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* Razorpay Checkout Modal (Sandbox Mode when live Razorpay keys aren't configured) */}
      {sandboxCheckout && (
        <div
          data-testid="razorpay-checkout-modal"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-[#E8DDE4] max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95">
            {/* Razorpay Official Style Header */}
            <div className="bg-[#072654] text-white p-5 sm:p-6 flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-black uppercase tracking-wider text-sky-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Razorpay Checkout (Sandbox)</span>
                </div>
                <h3 className="text-xl font-black mt-2">
                  Quizbee • {sandboxCheckout.plan.title}
                </h3>
                <p className="text-xs text-sky-200 font-mono mt-0.5">
                  Order ID: {sandboxCheckout.order.orderId}
                </p>
              </div>
              <div className="text-right flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => setSandboxCheckout(null)}
                  className="p-1.5 rounded-full hover:bg-white/15 text-white/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="text-2xl font-black font-mono">
                  {sandboxCheckout.plan.priceLabel}
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2 text-xs">
                <p className="font-bold text-[#3D172D] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#FF319F]" />
                  <span>Unlocked Pack &amp; Limits</span>
                </p>
                <ul className="space-y-1 text-[#756873]">
                  {sandboxCheckout.plan.includedItems.map((it) => (
                    <li key={it} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
                {isPlanExhausted && (
                  <p className="text-[11px] font-bold text-emerald-700 pt-1">
                    Verified payment resets consumed usage counters and immediately unlocks your workspace.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D172D] mb-2">
                  Select Razorpay Payment Method
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'UPI / QR' as const, icon: Smartphone, hint: 'GPay, PhonePe, Paytm, BHIM' },
                    { id: 'Card (Visa / RuPay / Mastercard)' as const, icon: CreditCard, hint: 'Debit & Credit Cards' },
                    { id: 'NetBanking' as const, icon: Landmark, hint: 'HDFC, ICICI, SBI, Axis' },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = razorpayMethod === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setRazorpayMethod(item.id)}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                          active
                            ? 'border-[#072654] bg-sky-50/60 text-[#072654]'
                            : 'border-[#E8DDE4] text-[#756873]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-left">
                          <Icon className="w-4 h-4 text-[#072654]" />
                          <span>
                            <span className="block">{item.id}</span>
                            <span className="block text-[10px] font-medium text-[#756873]">{item.hint}</span>
                          </span>
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#072654]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Payment is verified server-side with HMAC-SHA256 before granting <strong>{sandboxCheckout.plan.name}</strong> limits.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSandboxCheckout(null)}
                  className="px-4 py-2.5 rounded-full text-xs font-bold text-[#756873] hover:bg-[#F5EFF2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="razorpay-confirm-pay-btn"
                  disabled={processingPayment}
                  onClick={() => void handleConfirmSandboxRazorpay()}
                  className="px-6 py-2.5 rounded-full text-xs font-extrabold text-white bg-[#072654] hover:bg-[#0b387c] shadow-md cursor-pointer disabled:opacity-50"
                >
                  {processingPayment
                    ? 'Verifying Payment...'
                    : `Pay ${sandboxCheckout.plan.priceLabel} with Razorpay`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (layout === 'admin') {
    return (
      <AdminLayout
        title="Campus Plans & Razorpay Billing (₹ INR)"
        subtitle="Manage Free Starter, Basic (₹999), Standard (₹2,499), and Pro (₹4,999) module limits and Razorpay transactions."
      >
        {content}
      </AdminLayout>
    );
  }

  if (layout === 'public') {
    return (
      <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between">
        <Navbar />
        <main className="py-12 px-4 sm:px-6 lg:px-8">{content}</main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="Plans & Razorpay Billing"
          subtitle="Activate your Free Starter Pack or purchase Basic, Standard & Pro capacity via Razorpay."
        />
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">{content}</div>
      </div>
    </div>
  );
};
