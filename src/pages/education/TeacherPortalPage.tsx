import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PortalShell } from '../../layouts/PortalShell';
import { teacherNavItems } from '../../config/nav/teacher';
import { useAuth } from '../../context/AuthContext';
import { useTrack } from '../../hooks/useTrack';
import { Can } from '../../components/auth/Can';
import { apiRequest } from '../../utils/api';
import { ClassItem, Resource, StandardItem } from '../../types';
import { BookOpen, Plus, Sparkles, Users, Copy, Radio } from 'lucide-react';

interface TeacherPortalPageProps {
  section?: string;
}

export const TeacherPortalPage: React.FC<TeacherPortalPageProps> = ({ section = 'home' }) => {
  const { currentUser } = useAuth();
  const { labels } = useTrack();
  const params = useParams();

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [standards, setStandards] = useState<StandardItem[]>([]);
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('Biology');
  const [newClassGrade, setNewClassGrade] = useState('10');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = async () => {
    const [cRes, rRes, sRes] = await Promise.all([
      apiRequest<ClassItem[]>('/api/classes'),
      apiRequest<Resource[]>('/api/resources'),
      apiRequest<StandardItem[]>('/api/standards'),
    ]);
    if (cRes.ok && Array.isArray(cRes.data)) setClasses(cRes.data);
    if (rRes.ok && Array.isArray(rRes.data)) setResources(rRes.data);
    if (sRes.ok && Array.isArray(sRes.data)) setStandards(sRes.data);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    const { ok, data } = await apiRequest<ClassItem>('/api/classes', {
      method: 'POST',
      body: JSON.stringify({
        name: newClassName.trim(),
        subject: newClassSubject,
        gradeLevel: newClassGrade,
      }),
    });
    if (ok && data?.id) {
      setClasses((prev) => [data, ...prev]);
      setNewClassName('');
      setStatusMsg(`Created ${data.name} (Join Code: ${data.joinCode})`);
    }
  };

  return (
    <PortalShell portalTitle="Teacher Workspace" navItems={teacherNavItems}>
      <div className="max-w-6xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="bg-gradient-to-r from-[#3D172D] to-[#561D3E] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#FFC48A]">
              {currentUser?.organizationName || 'School Workspace'} • {labels.instructor} Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-black">
              Welcome, {currentUser?.name || 'Teacher'}
            </h1>
            <p className="text-xs text-white/80">
              Section: <strong className="uppercase">{section}</strong>
              {params.id ? ` (${params.id})` : ''} • Scoped to your {labels.cohorts.toLowerCase()} &amp; school library.
            </p>
          </div>
          <Can perform="content.create">
            <Link
              to="/teacher/create"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF319F] text-[#3D172D] text-xs font-extrabold hover:bg-[#ff4aa8]"
            >
              <Plus className="w-4 h-4" />
              <span>Create Activity</span>
            </Link>
          </Can>
        </div>

        {statusMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5">
            <p className="text-xs font-bold text-[#756873]">My {labels.cohorts}</p>
            <p className="text-2xl font-black text-[#3D172D] mt-1">{classes.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5">
            <p className="text-xs font-bold text-[#756873]">Visible Activities</p>
            <p className="text-2xl font-black text-[#3D172D] mt-1">{resources.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8DDE4] p-5">
            <p className="text-xs font-bold text-[#756873]">Curriculum Standards</p>
            <p className="text-2xl font-black text-[#3D172D] mt-1">{standards.length}</p>
          </div>
        </div>

        {/* Classes Panel */}
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#FF319F]" />
              <h2 className="text-lg font-black text-[#3D172D]">Your {labels.cohorts}</h2>
            </div>
            <Can perform="class.manage">
              <form onSubmit={handleCreateClass} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="New class name..."
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="Subject"
                  value={newClassSubject}
                  onChange={(e) => setNewClassSubject(e.target.value)}
                  className="w-28 px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="Grade"
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(e.target.value)}
                  className="w-20 px-3 py-2 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#3D172D] text-white text-xs font-bold hover:bg-[#FF319F] hover:text-[#3D172D] cursor-pointer"
                >
                  + Add {labels.cohort}
                </button>
              </form>
            </Can>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="p-4 rounded-2xl border border-[#E8DDE4] bg-[#FFF8F4] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-black text-[#3D172D]">{cls.name}</p>
                  <p className="text-xs text-[#756873]">
                    {cls.subject} • Grade {cls.gradeLevel} • {cls.roster?.length || 0} {labels.members.toLowerCase()}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E8DDE4] font-mono text-xs font-black text-[#3D172D]">
                    <Copy className="w-3 h-3 text-[#FF319F]" />
                    {cls.joinCode}
                  </span>
                </div>
              </div>
            ))}
            {classes.length === 0 && (
              <p className="text-xs text-[#756873]">No classes yet. Create one above to generate a student join code.</p>
            )}
          </div>
        </div>

        {/* School/Teacher Activities + Standards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#FF319F]" />
              <h2 className="text-base font-black text-[#3D172D]">Accessible Activities</h2>
            </div>
            <div className="space-y-2">
              {resources.slice(0, 6).map((res) => (
                <div
                  key={res.id}
                  className="p-3 rounded-xl border border-[#F5EFF2] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#3D172D] truncate">{res.title}</p>
                    <p className="text-[11px] text-[#756873]">
                      {res.ownerName} • {res.questions?.length || 0} items
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/teacher/editor/${res.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#3D172D] text-white text-[11px] font-bold"
                    >
                      Edit
                    </Link>
                    <Link
                      to={`/teacher/activity/${res.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#E8DDE4] text-[11px] font-bold text-[#3D172D]"
                    >
                      <Radio className="w-3 h-3 text-[#FF319F]" />
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF319F]" />
              <h2 className="text-base font-black text-[#3D172D]">CCSS &amp; NGSS Standards Catalog</h2>
            </div>
            <div className="space-y-2">
              {standards.map((std) => (
                <div key={std.id} className="p-3 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4]">
                  <div className="flex items-center justify-between text-[11px] font-black text-[#3D172D]">
                    <span>{std.code}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8DDE4]">
                      {std.framework} • Gr {std.gradeLevel}
                    </span>
                  </div>
                  <p className="text-xs text-[#756873] mt-1">{std.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
};
