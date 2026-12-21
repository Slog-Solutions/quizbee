import React from 'react';
import { PLAN_LIST, type PlanDefinition, type PlanId } from '../../../shared/plans';
import {
  CheckCircle2,
  Lock,
  Sparkles,
  ArrowRight,
  Crown,
  Zap,
  ShieldCheck,
  Gift,
} from 'lucide-react';

interface PricingSectionProps {
  currentPlanId?: PlanId;
  isExhausted?: boolean;
  hasUsedFreePlan?: boolean;
  onSelectPlan: (plan: PlanDefinition) => void;
  actionLabelOverride?: (plan: PlanDefinition) => string;
  compact?: boolean;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  currentPlanId,
  isExhausted = false,
  hasUsedFreePlan = false,
  onSelectPlan,
  actionLabelOverride,
  compact = false,
}) => {
  return (
    <div className={compact ? 'space-y-6' : 'space-y-12'}>
      {!compact && (
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="px-3.5 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/15 text-[#3D172D]">
            Transparent Plans in ₹ INR
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-[#3D172D] tracking-tight">
            Start free, then pick the plan built for your classroom &amp; campus.
          </h2>
          <p className="text-sm sm:text-base text-[#756873] font-medium">
            Try Quizbee with a one-time Free Starter Pack (₹0), or unlock Basic, Standard &amp; Pro limits anytime via Razorpay.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
        {PLAN_LIST.map((plan) => {
          const isPopular = Boolean(plan.recommended);
          const isFree = Boolean(plan.isFree);
          const isCurrent = currentPlanId === plan.id;
          const freeAlreadyClaimed = isFree && (hasUsedFreePlan || currentPlanId === 'free');
          const disableFreeButton = isFree && freeAlreadyClaimed;

          let ctaLabel = `Get ${plan.name} — ${plan.priceLabel}`;
          if (actionLabelOverride) {
            ctaLabel = actionLabelOverride(plan);
          } else if (isFree) {
            if (isCurrent && !isExhausted) {
              ctaLabel = 'Active Free Starter';
            } else if (freeAlreadyClaimed) {
              ctaLabel = 'Free Starter Already Used';
            } else {
              ctaLabel = 'Start Free Starter (₹0)';
            }
          } else if (isCurrent && isExhausted) {
            ctaLabel = `Renew ${plan.name} (${plan.priceLabel})`;
          } else if (isCurrent) {
            ctaLabel = `Active Plan — Buy Again (${plan.priceLabel})`;
          }

          return (
            <div
              key={plan.id}
              data-testid={`pricing-card-${plan.id}`}
              className={`rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all relative ${
                isPopular
                  ? 'bg-[#3D172D] text-white border-2 border-[#FF319F] shadow-2xl xl:-translate-y-2'
                  : isFree
                  ? 'bg-gradient-to-b from-emerald-50/70 to-white text-[#21151E] border-2 border-emerald-200 shadow-sm hover:border-emerald-400 hover:shadow-xl'
                  : 'bg-white text-[#21151E] border-2 border-[#E8DDE4] shadow-sm hover:border-[#FF319F] hover:shadow-xl'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#FF319F] text-[#3D172D] text-[10px] font-black uppercase tracking-wider shadow-md flex items-center gap-1 whitespace-nowrap">
                  <Sparkles className="w-3 h-3" />
                  <span>{plan.badge}</span>
                </div>
              )}

              <div className="space-y-5">
                {/* Header & Price */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        isPopular
                          ? 'bg-white/10 text-[#FFC48A]'
                          : isFree
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-[#FFF8F4] text-[#3D172D] border border-[#E8DDE4]'
                      }`}
                    >
                      {plan.id === 'pro' ? (
                        <Crown className="w-3 h-3 text-amber-500" />
                      ) : plan.id === 'standard' ? (
                        <Zap className="w-3 h-3 text-[#FF319F]" />
                      ) : plan.id === 'free' ? (
                        <Gift className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      )}
                      <span>{plan.badge}</span>
                    </span>
                    <h3
                      className={`text-xl font-black mt-2 ${
                        isPopular ? 'text-white' : 'text-[#3D172D]'
                      }`}
                    >
                      {plan.title}
                    </h3>
                  </div>

                  {isCurrent && (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 ${
                        isExhausted
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {isExhausted ? 'Consumed' : 'Current'}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`text-4xl font-black tracking-tight ${
                        isPopular ? 'text-white' : 'text-[#3D172D]'
                      }`}
                    >
                      {plan.priceLabel}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        isPopular ? 'text-[#FFC48A]' : 'text-[#756873]'
                      }`}
                    >
                      {isFree ? '/ 1-time starter' : '/ pack'}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-2 leading-relaxed ${
                      isPopular ? 'text-white/80' : 'text-[#756873]'
                    }`}
                  >
                    {plan.description}
                  </p>
                </div>

                {/* Module Limits Grid */}
                <div
                  className={`grid grid-cols-2 gap-2 p-3.5 rounded-2xl text-[11px] font-bold ${
                    isPopular
                      ? 'bg-white/10 border border-white/15'
                      : 'bg-[#FFF8F4] border border-[#E8DDE4]'
                  }`}
                >
                  <div>
                    <p className={isPopular ? 'text-[#FFC48A]' : 'text-[#FF319F]'}>
                      {plan.limits.quizzes} Quizzes
                    </p>
                    <p className={`text-[10px] font-medium ${isPopular ? 'text-white/70' : 'text-[#756873]'}`}>
                      AI + Manual Limit
                    </p>
                  </div>
                  <div>
                    <p>{plan.limits.classes} Classes</p>
                    <p className={`text-[10px] font-medium ${isPopular ? 'text-white/70' : 'text-[#756873]'}`}>
                      Join Code Rosters
                    </p>
                  </div>
                  <div>
                    <p>{plan.limits.courses > 0 ? `${plan.limits.courses} Courses` : '0 Courses'}</p>
                    <p className={`text-[10px] font-medium ${isPopular ? 'text-white/70' : 'text-[#756873]'}`}>
                      {plan.limits.courses > 0 ? 'Module Gates' : 'Upgrade to Unlock'}
                    </p>
                  </div>
                  <div>
                    <p>{plan.limits.sessions} Live Rooms</p>
                    <p className={`text-[10px] font-medium ${isPopular ? 'text-white/70' : 'text-[#756873]'}`}>
                      {plan.limits.assignments} Assignments
                    </p>
                  </div>
                </div>

                {/* Included & Locked Items */}
                <div className="space-y-2 text-xs">
                  {plan.includedItems.map((item) => (
                    <div key={item} className="flex items-start gap-2 font-semibold">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isPopular ? 'text-[#FF319F]' : 'text-emerald-600'
                        }`}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                  {plan.lockedItems.map((item) => (
                    <div
                      key={item}
                      className={`flex items-start gap-2 font-medium ${
                        isPopular ? 'text-white/50' : 'text-[#756873]/80'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-70" />
                      <span className="line-through decoration-current/40">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={disableFreeButton}
                onClick={() => onSelectPlan(plan)}
                className={`mt-7 w-full py-3.5 px-4 rounded-full text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                  disableFreeButton
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : isPopular
                    ? 'bg-[#FF319F] hover:bg-[#ff4aa8] text-[#3D172D] shadow-lg shadow-[#FF319F]/30 hover:scale-[1.02] cursor-pointer'
                    : isFree
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                    : 'bg-[#3D172D] hover:bg-[#561D3E] text-white cursor-pointer'
                }`}
              >
                <span>{ctaLabel}</span>
                {!disableFreeButton && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
