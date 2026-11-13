import React, { useState } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { CreditCard, Check, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

export const BillingPage: React.FC = () => {
  const { addToast } = useQuizbee();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      {/* Workspace Sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="Subscription & Plan Billing"
          subtitle="Enterprise tier entitlements, AI credit quotas, and invoices."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Current Plan Card */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-[#FF319F]/20 text-[#3D172D] border border-[#FF319F]/30">
                    Current Plan: Enterprise Suite
                  </span>
                  <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Annual Billing Active
                  </span>
                </div>
                <h2 className="text-2xl font-black text-[#3D172D]">Acme Global Enterprise License</h2>
                <p className="text-xs text-[#756873]">
                  Unlimited live sessions, full AI Studio generation, LMS LTI 1.3 integrations, and custom SLA.
                </p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <span className="text-3xl font-black text-[#3D172D] font-mono">$18</span>
                <span className="text-xs text-[#756873]"> / learner / month</span>
                <p className="text-[11px] text-[#756873] mt-1">Next invoice: December 1, 2026</p>
              </div>
            </div>

            {/* Quota Usage Bars */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                Monthly Resource Quotas & Entitlements
              </h3>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>Enrolled Learner Seats</span>
                    <span className="text-[#FF319F]">142 / 500 Seats (28%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F5EFF2] overflow-hidden">
                    <div className="w-[28%] h-full bg-[#FF319F] rounded-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>AI Studio Generations</span>
                    <span className="text-emerald-600">84 / Unlimited (Enterprise Uncapped)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F5EFF2] overflow-hidden">
                    <div className="w-[100%] h-full bg-emerald-500 rounded-full" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>Active Author / Trainer Seats</span>
                    <span className="text-[#3D172D]">8 / 25 Seats (32%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F5EFF2] overflow-hidden">
                    <div className="w-[32%] h-full bg-[#3D172D] rounded-full" />
                  </div>
                </div>
              </div>
            </div>

            {/* Invoices */}
            <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#F5EFF2]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D172D]">
                  Billing & Invoice History
                </h3>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5EFF2] text-[#756873] uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-4">Invoice ID</th>
                    <th className="p-4">Billing Date</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">PDF Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFF2]">
                  <tr>
                    <td className="p-4 font-mono font-bold">INV-2026-1101</td>
                    <td className="p-4">Nov 1, 2026</td>
                    <td className="p-4 font-bold font-mono">$2,556.00</td>
                    <td className="p-4"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Paid</span></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => addToast({ type: 'info', title: 'Receipt Downloaded' })}
                        className="text-[#FF319F] font-bold hover:underline"
                      >
                        Download PDF
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-mono font-bold">INV-2026-1001</td>
                    <td className="p-4">Oct 1, 2026</td>
                    <td className="p-4 font-bold font-mono">$2,556.00</td>
                    <td className="p-4"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Paid</span></td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => addToast({ type: 'info', title: 'Receipt Downloaded' })}
                        className="text-[#FF319F] font-bold hover:underline"
                      >
                        Download PDF
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

