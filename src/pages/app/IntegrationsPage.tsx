import React, { useState } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import {
  Workflow,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Settings,
  HelpCircle,
} from 'lucide-react';

export const IntegrationsPage: React.FC = () => {
  const { addToast } = useQuizbee();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [integrations, setIntegrations] = useState([
    {
      id: 'okta_sso',
      name: 'Okta & SAML 2.0 SSO',
      category: 'Identity & Authentication',
      desc: 'Automatic JIT user provisioning and centralized corporate credentials.',
      connected: true,
      logo: '🔐',
    },
    {
      id: 'workday_hris',
      name: 'Workday HRIS Sync',
      category: 'HR & Directory',
      desc: 'Auto-sync learner cohorts, manager reporting lines, and termination de-provisioning.',
      connected: true,
      logo: '🏢',
    },
    {
      id: 'canvas_lti',
      name: 'Canvas LMS (LTI 1.3)',
      category: 'Learning Management System',
      desc: 'Two-way gradebook passback and deep-linking into Canvas course syllabi.',
      connected: false,
      logo: '🎓',
    },
    {
      id: 'slack_bot',
      name: 'Slack Notification Bot',
      category: 'Communication',
      desc: 'Instant microlearning daily sprints and automated deadline reminders.',
      connected: true,
      logo: '💬',
    },
    {
      id: 'ms_teams',
      name: 'Microsoft Teams Live Meeting App',
      category: 'Communication',
      desc: 'Deliver live Quizbee challenges inside Microsoft Teams calls without leaving window.',
      connected: false,
      logo: '👥',
    },
    {
      id: 'scorm_api',
      name: 'Enterprise SCORM & xAPI Gateway',
      category: 'Standard Compliance',
      desc: 'Export Quizbee content packages into standard SCORM 1.2 / 2004 / TinCan xAPI.',
      connected: true,
      logo: '📦',
    },
  ]);

  const toggleConnection = (id: string) => {
    setIntegrations((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newState = !item.connected;
          addToast({
            type: newState ? 'success' : 'info',
            title: `${item.name} ${newState ? 'Connected' : 'Disconnected'}`,
          });
          return { ...item, connected: newState };
        }
        return item;
      })
    );
  };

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
          title="Enterprise Integrations"
          subtitle="Connect your LMS gradebooks, HRIS employee rosters, SSO identity, and Slack bots."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700 uppercase">Enterprise Connected Status</span>
                </div>
                <h3 className="text-base font-extrabold text-[#3D172D]">
                  3 Active Enterprise Connectors Synced
                </h3>
                <p className="text-xs text-[#756873]">
                  All webhook and gradebook data exchanges are encrypted via TLS 1.3 with signed HMAC payloads.
                </p>
              </div>

              <button
                onClick={() => addToast({ type: 'info', title: 'Webhook Health Verified', message: 'All endpoints reporting 200 OK.' })}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#F5EFF2] text-[#3D172D] hover:bg-[#E8DDE4]"
              >
                Test Connection Health
              </button>
            </div>

            {/* Integrations Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {integrations.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="text-3xl p-2 rounded-2xl bg-[#F5EFF2] border border-[#E8DDE4]">
                        {item.logo}
                      </span>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#756873]">
                          {item.category}
                        </span>
                        <h4 className="text-sm font-extrabold text-[#3D172D] mt-0.5">{item.name}</h4>
                        <p className="text-xs text-[#756873] mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F5EFF2]">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {item.connected ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Connected & Syncing</span>
                        </span>
                      ) : (
                        <span className="text-[#756873]">Not Connected</span>
                      )}
                    </div>

                    <button
                      onClick={() => toggleConnection(item.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        item.connected
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                          : 'bg-[#FF319F] text-[#3D172D] font-extrabold hover:bg-[#ff4aa8]'
                      }`}
                    >
                      {item.connected ? 'Disconnect' : 'Connect Integration'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

