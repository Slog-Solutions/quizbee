import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Users,
  Plus,
  Copy,
  UserPlus,
  Trash2,
  ClipboardCheck,
  BookOpen,
  ArrowLeft,
  CheckCircle2,
  Lock,
  QrCode,
  Download,
  Sparkles,
} from 'lucide-react';
import { QrCodeSvg, downloadQrPng } from '../../components/common/QrCodeSvg';
import { Sidebar } from '../../components/app/Sidebar';
import { AppHeader } from '../../components/app/AppHeader';
import { CreateModal } from '../../components/app/CreateModal';
import { AssignModal } from '../../components/app/AssignModal';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { apiRequest } from '../../utils/api';
import { useQueryClient } from '../../hooks/queries/useQuizbeeQueries';
import type { Resource, OrgSubscription } from '../../types';

export const TeacherClassesPage: React.FC = () => {
  const { classId } = useParams<{ classId: string }>();
  const {
    classes,
    addClass,
    assignments,
    resources,
    addToast,
    isPlanExhausted,
    refreshAuthSession,
    updateSubscriptionState,
  } = useQuizbee();
  const canManageClasses = usePermission('class.manage');
  const canAssignWork = usePermission('assignment.assign');
  const canUseAi = usePermission('ai.generate');
  const canCreate = usePermission('content.create');
  const queryClient = useQueryClient();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [showNewClassForm, setShowNewClassForm] = useState(false);
  const [assigningResource, setAssigningResource] = useState<Resource | null>(null);
  const [aiClassTopic, setAiClassTopic] = useState('');
  const [aiClassLoading, setAiClassLoading] = useState(false);

  const [className, setClassName] = useState('');
  const [subject, setSubject] = useState('Biology');
  const [gradeLevel, setGradeLevel] = useState('Grade 11');
  const [creatingClass, setCreatingClass] = useState(false);

  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [addingStudent, setAddingStudent] = useState(false);
  const [qrClass, setQrClass] = useState<{ name: string; joinCode: string } | null>(null);

  const selectedClass = classId ? classes.find((c) => c.id === classId) : undefined;

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    setCreatingClass(true);
    try {
      const created = await addClass({
        name: className.trim(),
        subject: subject.trim() || 'General',
        gradeLevel: gradeLevel.trim() || 'Campus',
      });
      if (created) {
        setClassName('');
        setShowNewClassForm(false);
      }
    } finally {
      setCreatingClass(false);
    }
  };

  const handleCopyJoinCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    addToast({
      title: 'Join Code Copied',
      message: `Students can join using code ${code}`,
      type: 'success',
    });
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !studentIdentifier.trim()) return;
    setAddingStudent(true);
    try {
      const { ok, data } = await apiRequest<{ class: any; error?: string }>(
        `/api/classes/${selectedClass.id}/roster`,
        {
          method: 'POST',
          body: JSON.stringify({ identifier: studentIdentifier.trim() }),
        }
      );
      if (!ok) {
        addToast({
          title: 'Could Not Add Student',
          message: data?.error || 'Verify student email or username.',
          type: 'error',
        });
        return;
      }
      setStudentIdentifier('');
      await queryClient.invalidateQueries({ queryKey: ['classes'] });
      addToast({
        title: 'Student Enrolled',
        message: 'Added student to class roster.',
        type: 'success',
      });
    } finally {
      setAddingStudent(false);
    }
  };

  const handleRemoveStudent = async (userId: string) => {
    if (!selectedClass) return;
    const { ok, data } = await apiRequest<{ error?: string }>(
      `/api/classes/${selectedClass.id}/roster/${userId}`,
      { method: 'DELETE' }
    );
    if (!ok) {
      addToast({
        title: 'Failed to Remove Student',
        message: data?.error || 'Request denied.',
        type: 'error',
      });
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['classes'] });
    addToast({
      title: 'Student Removed',
      message: 'Updated class roster.',
      type: 'info',
    });
  };

  const classAssignments = selectedClass
    ? assignments.filter((a) => a.classId === selectedClass.id)
    : [];

  return (
    <div className="flex h-screen bg-[#FFF8F4] text-[#21151E] overflow-hidden">
      <div className="hidden md:flex">
        <Sidebar openCreateModal={() => setCreateModalOpen(true)} />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 flex">
            <Sidebar
              onCloseMobile={() => setMobileSidebarOpen(false)}
              openCreateModal={() => setCreateModalOpen(true)}
            />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title={selectedClass ? selectedClass.name : 'Academic Classes'}
          subtitle={
            selectedClass
              ? `${selectedClass.subject} • ${selectedClass.gradeLevel} • Code: ${selectedClass.joinCode}`
              : 'Organize student sections, share 6-character join codes, and track class assignments.'
          }
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {selectedClass ? (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  to="/teacher/classes"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to All Classes
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopyJoinCode(selectedClass.joinCode)}
                    className="px-4 py-2 rounded-xl bg-white border border-[#E8DDE4] text-xs font-black text-[#3D172D] flex items-center gap-2 hover:bg-[#FCEFF7] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#FF319F]" />
                    <span>Join Code: {selectedClass.joinCode}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setQrClass({ name: selectedClass.name, joinCode: selectedClass.joinCode })}
                    className="px-4 py-2 rounded-xl bg-white border border-[#E8DDE4] text-xs font-black text-[#3D172D] flex items-center gap-2 hover:bg-[#FCEFF7] cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#FF319F]" />
                    <span>Class QR</span>
                  </button>

                  {canAssignWork && resources.length > 0 && (
                    <button
                      onClick={() => setAssigningResource(resources[0])}
                      className="px-4 py-2 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Assign Activity</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-black text-[#3D172D]">
                        Enrolled Roster ({selectedClass.roster.length})
                      </h2>
                      <p className="text-xs text-[#756873]">
                        Students can enroll themselves with join code {selectedClass.joinCode} or be added below.
                      </p>
                    </div>
                  </div>

                  {canManageClasses && (
                    <form onSubmit={handleAddStudent} className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={studentIdentifier}
                        onChange={(e) => setStudentIdentifier(e.target.value)}
                        placeholder="Add learner by email or username (e.g. learner@quizbee.com)"
                        className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-[#E8DDE4] text-xs focus:border-[#FF319F] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={addingStudent}
                        className="px-4 py-2 rounded-xl bg-[#3D172D] hover:bg-[#280D1D] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{addingStudent ? 'Adding...' : 'Enroll Student'}</span>
                      </button>
                    </form>
                  )}

                  {selectedClass.roster.length === 0 ? (
                    <div className="p-8 text-center bg-[#FFF8F4] rounded-2xl border border-dashed border-[#E8DDE4]">
                      <Users className="w-8 h-8 text-[#756873] mx-auto mb-2" />
                      <p className="text-xs font-bold text-[#3D172D]">No students enrolled yet</p>
                      <p className="text-[11px] text-[#756873] mt-1">
                        Share code <span className="font-black text-[#FF319F]">{selectedClass.joinCode}</span> with your class.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F5EFF2] border border-[#F5EFF2] rounded-2xl overflow-hidden">
                      {selectedClass.roster.map((student) => (
                        <div key={student.userId} className="px-4 py-3 flex items-center justify-between bg-white hover:bg-[#FFF8F4]">
                          <div>
                            <p className="text-xs font-bold text-[#3D172D]">{student.name}</p>
                            <p className="text-[11px] text-[#756873]">
                              {student.email || student.username || student.userId}
                            </p>
                          </div>
                          {canManageClasses && (
                            <button
                              onClick={() => handleRemoveStudent(student.userId)}
                              className="p-1.5 rounded-lg text-[#756873] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Remove from class"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-black text-[#3D172D]">
                      Class Assignments
                    </h2>
                    <Link to="/teacher/assignments" className="text-xs font-bold text-[#FF319F] hover:underline">
                      View All
                    </Link>
                  </div>

                  {canUseAi && canCreate && canAssignWork && !isPlanExhausted && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const chosenTopic = aiClassTopic.trim() || `${selectedClass.subject}: Class Warm-Up`;
                        setAiClassLoading(true);
                        try {
                          const { ok, status, data } = await apiRequest<{
                            success?: boolean;
                            assignedCount?: number;
                            error?: string;
                            subscription?: OrgSubscription;
                          }>('/api/ai/generate', {
                            method: 'POST',
                            body: JSON.stringify({
                              topic: chosenTopic,
                              gradeLevel: selectedClass.gradeLevel || 'High School & College',
                              questionCount: 5,
                              activityType: 'quiz',
                              autoSave: true,
                              status: 'published',
                              classId: selectedClass.id,
                            }),
                          });
                          if (data?.subscription) updateSubscriptionState(data.subscription);
                          else void refreshAuthSession();

                          if (!ok || !data?.success) {
                            addToast({
                              title: status === 402 ? 'Plan Limit Consumed' : 'AI Class Practice Failed',
                              message: data?.error || 'Could not generate class practice.',
                              type: 'error',
                            });
                            return;
                          }
                          await Promise.all([
                            queryClient.invalidateQueries({ queryKey: ['assignments'] }),
                            queryClient.invalidateQueries({ queryKey: ['resources'] }),
                          ]);
                          setAiClassTopic('');
                          addToast({
                            title: 'AI Practice Assigned to Class',
                            message: `Generated "${chosenTopic}" for ${data.assignedCount ?? 0} enrolled learner(s).`,
                            type: 'success',
                          });
                        } finally {
                          setAiClassLoading(false);
                        }
                      }}
                      className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] space-y-2"
                    >
                      <p className="text-[11px] font-black text-[#3D172D] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
                        <span>AI Quick Class Practice ({selectedClass.subject})</span>
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={aiClassTopic}
                          onChange={(e) => setAiClassTopic(e.target.value)}
                          placeholder={`Topic (e.g. ${selectedClass.subject} key concepts)`}
                          className="flex-1 px-3 py-1.5 rounded-xl border border-[#E8DDE4] bg-white text-xs"
                        />
                        <button
                          type="submit"
                          disabled={aiClassLoading}
                          className="px-3.5 py-1.5 rounded-xl bg-[#3D172D] hover:bg-[#561D3E] text-white text-[11px] font-extrabold shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          {aiClassLoading ? 'Generating...' : 'AI Generate & Assign'}
                        </button>
                      </div>
                    </form>
                  )}

                  {classAssignments.length === 0 ? (
                    <p className="text-xs text-[#756873]">
                      No assignments posted to this class yet. Open Library to assign a quiz or course module.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {classAssignments.slice(0, 8).map((asgn) => (
                        <div key={asgn.id} className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4]">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#3D172D] truncate">{asgn.resourceTitle}</p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                asgn.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {asgn.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#756873] mt-1">
                            {asgn.assigneeName} • Score: {asgn.scorePercent}%
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold text-[#756873]">
                  Showing {classes.length} active class section(s)
                </p>

                {canManageClasses ? (
                  <button
                    onClick={() => setShowNewClassForm((v) => !v)}
                    className="px-4 py-2.5 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Class</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                    <Lock className="w-3.5 h-3.5" />
                    Class creation requires Admin authorization
                  </span>
                )}
              </div>

              {showNewClassForm && canManageClasses && (
                <form
                  onSubmit={handleCreateClass}
                  className="bg-white rounded-3xl border border-[#E8DDE4] p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end shadow-xs"
                >
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Class Name</label>
                    <input
                      type="text"
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      required
                      placeholder="e.g., AP Biology Section A"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Subject</label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Biology"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Grade / Term</label>
                    <input
                      type="text"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      placeholder="Grade 11 / Fall 2026"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8DDE4] text-sm focus:border-[#FF319F] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creatingClass}
                    className="px-5 py-2.5 rounded-xl bg-[#3D172D] hover:bg-[#280D1D] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{creatingClass ? 'Creating...' : 'Create Class'}</span>
                  </button>
                </form>
              )}

              {classes.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-12 text-center space-y-2">
                  <BookOpen className="w-10 h-10 text-[#FF319F] mx-auto" />
                  <h3 className="font-display text-base font-black text-[#3D172D]">No Classes Yet</h3>
                  <p className="text-xs text-[#756873]">
                    Create your first academic class section to generate a student join code.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {classes.map((cls) => (
                    <div
                      key={cls.id}
                      className="bg-white rounded-3xl border border-[#E8DDE4] p-6 flex flex-col justify-between space-y-4 hover:border-[#FF319F]/60 transition-all shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {cls.subject}
                          </span>
                          <span className="text-[11px] font-bold text-[#756873]">{cls.gradeLevel}</span>
                        </div>
                        <h3 className="font-display text-base font-black text-[#3D172D]">{cls.name}</h3>
                        <p className="text-xs text-[#756873]">
                          Instructor: {cls.ownerName} • {cls.roster.length} student(s)
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#F5EFF2] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleCopyJoinCode(cls.joinCode)}
                            className="px-3 py-1.5 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] text-[11px] font-black text-[#3D172D] flex items-center gap-1.5 hover:border-[#FF319F] cursor-pointer"
                          >
                            <Copy className="w-3 h-3 text-[#FF319F]" />
                            <span>{cls.joinCode}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setQrClass({ name: cls.name, joinCode: cls.joinCode })}
                            className="p-1.5 rounded-xl bg-[#FFF8F4] border border-[#E8DDE4] text-[#3D172D] hover:border-[#FF319F] cursor-pointer"
                            title={`Show QR code for ${cls.name}`}
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#FF319F]" />
                          </button>
                        </div>

                        <Link
                          to={`/teacher/classes/${cls.id}`}
                          className="px-4 py-1.5 rounded-full bg-[#3D172D] hover:bg-[#280D1D] text-white text-xs font-bold"
                        >
                          Open Roster
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <CreateModal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} />
      {assigningResource && (
        <AssignModal
          isOpen={Boolean(assigningResource)}
          onClose={() => setAssigningResource(null)}
          resource={assigningResource}
        />
      )}
      {qrClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center text-[#3D172D] space-y-4 shadow-2xl border border-[#E8DDE4]">
            <div className="space-y-1">
              <h3 className="text-lg font-black">Join {qrClass.name}</h3>
              <p className="text-xs text-[#756873]">
                Students can scan this QR code to sign up or enroll in class.
              </p>
            </div>
            <div className="p-4 bg-[#FFF8F4] rounded-2xl border border-[#E8DDE4] inline-block mx-auto">
              <QrCodeSvg
                value={`${window.location.origin}/join/class/${qrClass.joinCode}`}
                label={`QR code to join class ${qrClass.name}`}
                className="w-48 h-48"
              />
            </div>
            <div>
              <p className="text-xl font-black tracking-widest text-[#FF319F] font-mono">
                {qrClass.joinCode}
              </p>
              <p className="text-[11px] text-[#756873] mt-1 break-all">
                {`${window.location.origin}/join/class/${qrClass.joinCode}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/join/class/${qrClass.joinCode}`;
                  navigator.clipboard?.writeText(url);
                  addToast({ title: 'Class Invite Link Copied', message: url, type: 'success' });
                }}
                className="py-2 px-3 rounded-full text-xs font-bold bg-[#FFF8F4] border border-[#E8DDE4] hover:bg-[#FCEFF7] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Copy Link</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void downloadQrPng(
                    `${window.location.origin}/join/class/${qrClass.joinCode}`,
                    `quizbee-class-${qrClass.joinCode}-qr.png`
                  )
                }
                className="py-2 px-3 rounded-full text-xs font-bold bg-[#FFF8F4] border border-[#E8DDE4] hover:bg-[#FCEFF7] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#FF319F]" />
                <span>Download QR</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setQrClass(null)}
              className="w-full py-2.5 rounded-full text-xs font-bold bg-[#3D172D] text-white hover:bg-[#21151E] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
