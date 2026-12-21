import React, { useEffect, useState } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { apiRequest } from '../../utils/api';
import { AdminLayout } from '../../components/admin/AdminLayout';
import type { Organization, OrganizationType } from '../../types';
import { Globe, Palette, Save, ShieldCheck } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { currentUser, updateCurrentUser, addToast } = useQuizbee();

  const [orgName, setOrgName] = useState(
    currentUser?.organizationName || 'Oakridge College & High School'
  );
  const [orgType, setOrgType] = useState<OrganizationType>('college');
  const [domain, setDomain] = useState('oakridge.edu');
  const [academicTerm, setAcademicTerm] = useState('2026-2027');
  const [brandColor, setBrandColor] = useState('#FF319F');
  const [allowSelfRegistration, setAllowSelfRegistration] = useState(true);
  const [requireTeacherApproval, setRequireTeacherApproval] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<Organization[]>('/api/orgs').then(({ ok, data }) => {
      if (ok && Array.isArray(data) && data[0]) {
        const org = data[0];
        setOrgName(org.name || orgName);
        if (org.type === 'school' || org.type === 'college') setOrgType(org.type);
        if (org.domain) setDomain(org.domain);
        if (org.settings?.academicTerm) setAcademicTerm(org.settings.academicTerm);
        if (org.settings?.brandColor) setBrandColor(org.settings.brandColor);
        if (typeof org.settings?.allowSelfRegistration === 'boolean') {
          setAllowSelfRegistration(org.settings.allowSelfRegistration);
        }
        if (typeof org.settings?.requireTeacherApproval === 'boolean') {
          setRequireTeacherApproval(org.settings.requireTeacherApproval);
        }
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { ok, data } = await apiRequest<{ success?: boolean; organization?: Organization; error?: string }>(
        '/api/admin/settings',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: orgName,
            type: orgType,
            domain,
            settings: {
              academicTerm,
              brandColor,
              allowSelfRegistration,
              requireTeacherApproval,
            },
          }),
        }
      );
      if (ok && data?.success) {
        updateCurrentUser({ organizationName: orgName, organizationType: orgType });
        addToast({ type: 'success', title: 'Campus Settings Saved to Database' });
      } else {
        addToast({ type: 'error', title: 'Save Failed', message: data?.error || 'Could not update settings.' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Campus Profile & Governance Settings"
      subtitle="Configure institution profile, academic term, and teacher authorization rules."
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FF319F]" />
              <span>School / College Profile</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#756873] mb-1">Institution Name</label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#756873] mb-1">Institution Type</label>
                <select
                  value={orgType}
                  onChange={(e) => setOrgType(e.target.value as OrganizationType)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                >
                  <option value="college">College / University</option>
                  <option value="school">School / K-12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#756873] mb-1">Campus Domain</label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#756873] mb-1">Academic Term / Year</label>
                <input
                  type="text"
                  value={academicTerm}
                  onChange={(e) => setAcademicTerm(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E8DDE4]"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Teacher & Student Access Policies</span>
            </h3>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] cursor-pointer text-xs">
              <div>
                <p className="font-bold text-[#3D172D]">Require Admin Approval for Teacher Quiz Rights</p>
                <p className="text-[#756873]">Self-registered teachers stay pending until approved by Admin.</p>
              </div>
              <input
                type="checkbox"
                checked={requireTeacherApproval}
                onChange={(e) => setRequireTeacherApproval(e.target.checked)}
                className="accent-[#FF319F]"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] cursor-pointer text-xs">
              <div>
                <p className="font-bold text-[#3D172D]">Allow Student Self-Registration</p>
                <p className="text-[#756873]">Students can sign up or join classes using a teacher join code.</p>
              </div>
              <input
                type="checkbox"
                checked={allowSelfRegistration}
                onChange={(e) => setAllowSelfRegistration(e.target.checked)}
                className="accent-[#FF319F]"
              />
            </label>
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#3D172D] flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#FFC48A]" />
              <span>Campus Branding</span>
            </h3>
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

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Campus Settings'}</span>
          </button>
        </form>
      </div>
    </AdminLayout>
  );
};
