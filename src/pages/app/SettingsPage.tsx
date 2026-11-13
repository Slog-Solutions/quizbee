import React, { useState } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { Settings, Shield, Palette, Globe, Save } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { currentUser, updateCurrentUser, addToast } = useQuizbee();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [orgName, setOrgName] = useState(currentUser.organizationName);
  const [domain, setDomain] = useState('acmecloud.internal');
  const [brandColor, setBrandColor] = useState('#FF319F');
  const [allowPublicJoining, setAllowPublicJoining] = useState(true);
  const [requireSso, setRequireSso] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUser({ organizationName: orgName });
    addToast({ type: 'success', title: 'Organization Settings Saved' });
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
          title="Organization Settings"
          subtitle="Configure company domain, white-label branding, and SSO authentication policies."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <form onSubmit={handleSave} className="space-y-6">
              {/* Org Details */}
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#FF319F]" />
                  <span>Company Profile</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#756873] mb-1">Company Name</label>
                    <input
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#756873] mb-1">Verified Domain</label>
                    <input
                      type="text"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                    />
                  </div>
                </div>
              </div>

              {/* White Label Branding */}
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#FFC48A]" />
                  <span>Custom Corporate Branding</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#756873] mb-1">Primary Brand Accent</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={brandColor}
                        onChange={(e) => setBrandColor(e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border-0"
                      />
                      <span className="font-mono text-xs font-bold">{brandColor}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#756873] mb-1">Learner Player Theme</label>
                    <select className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]">
                      <option>High-Energy Vibrant (Wayground Style)</option>
                      <option>Corporate Classic Neutral</option>
                      <option>High Contrast Accessibility Dark</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Security Controls */}
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  <span>Access & Security Controls</span>
                </h3>

                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-[#E8DDE4] cursor-pointer hover:bg-[#F5EFF2]">
                    <div>
                      <p className="font-bold text-[#3D172D]">Allow Session Join without Corporate SSO</p>
                      <p className="text-[11px] text-[#756873]">Enable contractors or external partners to join with 6-digit PIN</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowPublicJoining}
                      onChange={(e) => setAllowPublicJoining(e.target.checked)}
                      className="w-4 h-4 accent-[#FF319F]"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-[#E8DDE4] cursor-pointer hover:bg-[#F5EFF2]">
                    <div>
                      <p className="font-bold text-[#3D172D]">Enforce Mandatory SAML SSO for Authors</p>
                      <p className="text-[11px] text-[#756873]">Block standard password login for trainers and organization administrators</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={requireSso}
                      onChange={(e) => setRequireSso(e.target.checked)}
                      className="w-4 h-4 accent-[#FF319F]"
                    />
                  </label>
                </div>
              </div>

              {/* Save Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-md shadow-[#FF319F]/30"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Organization Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

