import React, { useEffect, useState } from 'react';
import { PortalShell } from '../../layouts/PortalShell';
import { districtAdminNavItems } from '../../config/nav/districtAdmin';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import { ClassItem, Organization, User } from '../../types';
import { Building2, ShieldCheck, Users } from 'lucide-react';

interface DistrictAdminPortalPageProps {
  section?: string;
}

export const DistrictAdminPortalPage: React.FC<DistrictAdminPortalPageProps> = ({
  section = 'overview',
}) => {
  const { currentUser } = useAuth();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);

  useEffect(() => {
    Promise.all([
      apiRequest<Organization[]>('/api/orgs'),
      apiRequest<User[]>('/api/auth/users'),
      apiRequest<ClassItem[]>('/api/classes'),
    ])
      .then(([oRes, uRes, cRes]) => {
        if (oRes.ok && Array.isArray(oRes.data)) setOrgs(oRes.data);
        if (uRes.ok && Array.isArray(uRes.data)) setUsers(uRes.data);
        if (cRes.ok && Array.isArray(cRes.data)) setClasses(cRes.data);
      })
      .catch(() => {});
  }, []);

  const childSchools = orgs.filter((o) => o.type === 'school');

  return (
    <PortalShell portalTitle="District Admin Console" navItems={districtAdminNavItems}>
      <div className="max-w-6xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="bg-gradient-to-r from-[#3D172D] to-[#6B1F4E] text-white rounded-3xl p-6 sm:p-8 space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-[#FFC48A]">
            District Hierarchy • {currentUser?.organizationName || 'Oakridge USD'}
          </span>
          <h1 className="text-2xl font-black">District Governance ({section.toUpperCase()})</h1>
          <p className="text-xs text-white/80">
            Visibility across {childSchools.length} district schools, {users.length} users, and {classes.length} classes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 flex items-center gap-3">
            <Building2 className="w-8 h-8 text-fuchsia-600" />
            <div>
              <p className="text-xs text-[#756873] font-bold">Child Schools</p>
              <p className="text-xl font-black text-[#3D172D]">{childSchools.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 flex items-center gap-3">
            <Users className="w-8 h-8 text-indigo-600" />
            <div>
              <p className="text-xs text-[#756873] font-bold">District Educators &amp; Students</p>
              <p className="text-xl font-black text-[#3D172D]">{users.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5 flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-emerald-600" />
            <div>
              <p className="text-xs text-[#756873] font-bold">Cross-School Classes</p>
              <p className="text-xl font-black text-[#3D172D]">{classes.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-3">
          <h2 className="text-base font-black text-[#3D172D]">Schools Under Your District</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {childSchools.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4]">
                <p className="text-sm font-black text-[#3D172D]">{s.name}</p>
                <p className="text-xs text-[#756873]">
                  {s.city || 'District Campus'} • {s.domain || s.id}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PortalShell>
  );
};
