import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalShell } from '../../layouts/PortalShell';
import { studentNavItems } from '../../config/nav/student';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import { AccommodationProfile, ClassItem, Resource, StudentProfile } from '../../types';
import { BookOpen, Coins, Sparkles, UserPlus } from 'lucide-react';

interface StudentPortalPageProps {
  section?: string;
}

export const StudentPortalPage: React.FC<StudentPortalPageProps> = ({ section = 'home' }) => {
  const { currentUser } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [accommodations, setAccommodations] = useState<AccommodationProfile | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);

  useEffect(() => {
    apiRequest<{
      profile: StudentProfile;
      accommodations: AccommodationProfile;
      classes: ClassItem[];
      publishedResources: Resource[];
    }>('/api/student/dashboard')
      .then(({ ok, data }) => {
        if (ok && data) {
          setProfile(data.profile);
          setAccommodations(data.accommodations);
          setClasses(data.classes || []);
          setResources(data.publishedResources || []);
        }
      })
      .catch(() => {});
  }, []);

  const toggleAccommodation = async (field: 'dyslexiaFont' | 'highContrast' | 'readAloud') => {
    if (!accommodations) return;
    const nextVal = !accommodations[field];
    const { ok, data } = await apiRequest<AccommodationProfile>('/api/student/accommodations', {
      method: 'PATCH',
      body: JSON.stringify({ [field]: nextVal }),
    });
    if (ok && data) setAccommodations(data);
  };

  return (
    <PortalShell portalTitle="Student Portal" navItems={studentNavItems}>
      <div className="max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="bg-gradient-to-r from-[#3D172D] to-[#541D3E] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center text-3xl">
              {profile?.avatar || '🐝'}
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-[#FFC48A]">
                {currentUser?.organizationName || 'School'} • Grade {currentUser?.gradeLevel || '10'}
              </span>
              <h1 className="text-2xl font-black">Hi, {currentUser?.name || 'Student'}!</h1>
              <p className="text-xs text-white/80">Section: {section.toUpperCase()}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-2xl bg-white/10 text-center">
              <p className="text-[10px] font-bold text-[#FFC48A] flex items-center gap-1 justify-center">
                <Coins className="w-3 h-3" /> Coins
              </p>
              <p className="text-lg font-black">{profile?.coins ?? 100}</p>
            </div>
            <Link
              to="/student/join-class"
              className="px-4 py-2.5 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Join Class</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#FF319F]" />
              <h2 className="text-base font-black text-[#3D172D]">Enrolled Classes ({classes.length})</h2>
            </div>
            {classes.map((cls) => (
              <div key={cls.id} className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4]">
                <p className="text-sm font-black text-[#3D172D]">{cls.name}</p>
                <p className="text-xs text-[#756873]">
                  {cls.ownerName} • Code <span className="font-mono font-bold">{cls.joinCode}</span>
                </p>
              </div>
            ))}
            {classes.length === 0 && (
              <p className="text-xs text-[#756873]">Not enrolled in a class yet. Use a teacher code to join!</p>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF319F]" />
              <h2 className="text-base font-black text-[#3D172D]">Practice Activities &amp; Accommodations</h2>
            </div>
            {resources.map((res) => (
              <div
                key={res.id}
                className="p-3 rounded-xl border border-[#F5EFF2] flex items-center justify-between"
              >
                <span className="text-xs font-bold text-[#3D172D] truncate">{res.title}</span>
                <Link
                  to={`/learn/activities/${res.id}`}
                  className="px-3 py-1 rounded-full bg-[#3D172D] text-white text-[11px] font-bold"
                >
                  Practice
                </Link>
              </div>
            ))}

            {accommodations && (
              <div className="pt-3 border-t border-[#F5EFF2] flex flex-wrap gap-2">
                {(['dyslexiaFont', 'highContrast', 'readAloud'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => void toggleAccommodation(key)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                      accommodations[key]
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-[#FFF8F4] text-[#756873] border-[#E8DDE4]'
                    }`}
                  >
                    {key}: {accommodations[key] ? 'ON' : 'OFF'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PortalShell>
  );
};
