import React, { useState } from 'react';
import { ClipboardCheck, Plus, Trash2, CheckCircle2, Clock, Lock, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { OrgSubscription } from '../../types';
import { Sidebar } from '../../components/app/Sidebar';
import { AppHeader } from '../../components/app/AppHeader';
import { CreateModal } from '../../components/app/CreateModal';
import { useQuizbee } from '../../context/QuizbeeContext';
import { usePermission } from '../../hooks/usePermission';
import { apiRequest } from '../../utils/api';
import { useQueryClient } from '../../hooks/queries/useQuizbeeQueries';

export const TeacherAssignmentsPage: React.FC = () => {
  const {
    assignments,
    classes,
    resources,
    courses,
    createAssignment,
    addToast,
    isPlanExhausted,
    refreshAuthSession,
    updateSubscriptionState,
  } = useQuizbee();
  const canAssign = usePermission('assignment.assign');
  const canUseAi = usePermission('ai.generate');
  const canCreate = usePermission('content.create');

  const queryClient = useQueryClient();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [showAiAssignForm, setShowAiAssignForm] = useState(false);

  const [aiTopic, setAiTopic] = useState('');
  const [aiType, setAiType] = useState<'quiz' | 'worksheet' | 'flashcards' | 'lesson'>('quiz');
  const [aiCount, setAiCount] = useState(5);
  const [aiClassId, setAiClassId] = useState(classes[0]?.id || '');
  const [aiGenerating, setAiGenerating] = useState(false);

  const [resourceId, setResourceId] = useState(resources[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || 'ALL_CAMPUS');
  const [courseId, setCourseId] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 16));
  const [passingScore, setPassingScore] = useState(70);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [submitting, setSubmitting] = useState(false);

  const filtered = assignments.filter((a) =>
    statusFilter === 'all' ? true : a.status === statusFilter
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetResourceId = resourceId || resources[0]?.id;
    if (!targetResourceId) {
      addToast({ title: 'No Resource Selected', message: 'Create a quiz first.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAssignment({
        resourceId: targetResourceId,
        classId: classId === 'ALL_CAMPUS' ? undefined : classId,
        courseId: courseId || undefined,
        dueDate: new Date(dueDate).toISOString(),
        mandatory: true,
        passingScorePercent: passingScore,
      });
      if (res) {
        addToast({
          title: 'Homework Assigned',
          message: `Assigned to ${res.assignedCount} student(s).`,
          type: 'success',
        });
        setShowAssignForm(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { ok } = await apiRequest(`/api/assignments/${id}`, { method: 'DELETE' });
    if (ok) {
      await queryClient.invalidateQueries({ queryKey: ['assignments'] });
      addToast({ title: 'Assignment Removed', message: 'Deleted assignment record.', type: 'info' });
    }
  };

  const handleAiGenerateAndAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCls = aiClassId || classes[0]?.id;
    if (!aiTopic.trim() || !targetCls) {
      addToast({
        title: 'Topic & Class Required',
        message: 'Enter a homework topic and select an active class.',
        type: 'error',
      });
      return;
    }
    setAiGenerating(true);
    try {
      const { ok, status, data } = await apiRequest<{
        success?: boolean;
        error?: string;
        assignedCount?: number;
        subscription?: OrgSubscription;
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          topic: aiTopic.trim(),
          sourceType: 'prompt',
          activityType: aiType,
          questionCount: aiCount,
          autoSave: true,
          status: 'published',
          classId: targetCls,
          dueDate: new Date(dueDate).toISOString(),
        }),
      });
      if (data?.subscription) updateSubscriptionState(data.subscription);
      else void refreshAuthSession();

      if (!ok || !data?.success) {
        addToast({
          title: status === 402 ? 'Plan Limit Consumed' : 'AI Assignment Failed',
          message: data?.error || 'Could not generate and assign homework.',
          type: 'error',
        });
        return;
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['assignments'] }),
        queryClient.invalidateQueries({ queryKey: ['resources'] }),
      ]);
      addToast({
        title: 'AI Homework Generated & Assigned',
        message: `Assigned "${aiTopic.trim()}" to ${data.assignedCount ?? 0} student(s).`,
        type: 'success',
      });
      setAiTopic('');
      setShowAiAssignForm(false);
    } finally {
      setAiGenerating(false);
    }
  };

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
          title="Assignments & Homework"
          subtitle="Assign quizzes and course modules to classes with due dates and mastery thresholds."
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {['all', 'pending', 'in_progress', 'completed', 'overdue'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#3D172D] text-white'
                        : 'bg-white border border-[#E8DDE4] text-[#756873] hover:text-[#3D172D]'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>

              {canAssign && !isPlanExhausted ? (
                <div className="flex flex-wrap items-center gap-2">
                  {canUseAi && canCreate && classes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAiAssignForm((v) => !v);
                        setShowAssignForm(false);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#3D172D] hover:bg-[#561D3E] text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#FF319F]" />
                      <span>AI Generate Homework</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowAssignForm((v) => !v);
                      setShowAiAssignForm(false);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#FF319F] hover:bg-[#E01C86] text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Assignment</span>
                  </button>
                </div>
              ) : isPlanExhausted ? (
                <Link
                  to="/teacher/billing"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-extrabold"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Plan Limit Reached — Buy Plan Again</span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                  <Lock className="w-3.5 h-3.5" />
                  Assigning work requires Admin authorization
                </span>
              )}
            </div>

            {showAiAssignForm && canAssign && canUseAi && canCreate && (
              <form
                onSubmit={handleAiGenerateAndAssign}
                className="bg-white rounded-3xl border-2 border-[#3D172D] p-6 space-y-4 shadow-md"
              >
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#3D172D]">
                  <Sparkles className="w-4 h-4 text-[#FF319F]" />
                  <span>AI Generate &amp; Auto-Assign Class Homework</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Homework Topic</label>
                    <input
                      type="text"
                      value={aiTopic}
                      onChange={(e) => setAiTopic(e.target.value)}
                      required
                      placeholder="e.g. Newton's Laws of Motion & Friction"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Target Class</label>
                    <select
                      value={aiClassId || classes[0]?.id || ''}
                      onChange={(e) => setAiClassId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] text-sm bg-white"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.roster.length})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Format &amp; Items</label>
                    <div className="flex gap-2">
                      <select
                        value={aiType}
                        onChange={(e) => setAiType(e.target.value as typeof aiType)}
                        className="flex-1 px-2.5 py-2.5 rounded-xl border border-[#E8DDE4] text-xs bg-white font-semibold"
                      >
                        <option value="quiz">Quiz</option>
                        <option value="worksheet">Worksheet</option>
                        <option value="lesson">Lesson</option>
                        <option value="flashcards">Flashcards</option>
                      </select>
                      <select
                        value={aiCount}
                        onChange={(e) => setAiCount(Number(e.target.value))}
                        className="w-16 px-2 py-2.5 rounded-xl border border-[#E8DDE4] text-xs bg-white font-semibold"
                      >
                        <option value={3}>3</option>
                        <option value={5}>5</option>
                        <option value={8}>8</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[#756873]">Due Date:</span>
                    <input
                      type="datetime-local"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-[#E8DDE4] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={aiGenerating}
                    className="px-5 py-2.5 rounded-full bg-[#FF319F] hover:bg-[#ff4aa8] text-[#3D172D] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiGenerating ? 'Generating & Assigning...' : 'Generate & Assign Class'}</span>
                  </button>
                </div>
              </form>
            )}

            {showAssignForm && canAssign && (
              <form
                onSubmit={handleCreate}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-6 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-xs"
              >
                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Quiz / Lesson</label>
                  <select
                    value={resourceId || resources[0]?.id || ''}
                    onChange={(e) => setResourceId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] text-sm bg-white"
                  >
                    {resources.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Class</label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] text-sm bg-white"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.roster.length} students)
                      </option>
                    ))}
                    <option value="ALL_CAMPUS">All Campus Learners</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Course (Optional)</label>
                  <select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E8DDE4] text-sm bg-white"
                  >
                    <option value="">None</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Due Date</label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3D172D] mb-1">Passing Score (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={passingScore}
                    onChange={(e) => setPassingScore(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DDE4] text-sm"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full px-5 py-2.5 rounded-xl bg-[#3D172D] hover:bg-[#280D1D] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? 'Publishing...' : 'Publish Assignment'}</span>
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-3xl border border-[#E8DDE4] overflow-hidden shadow-xs">
              {filtered.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <ClipboardCheck className="w-10 h-10 text-[#FF319F] mx-auto" />
                  <h3 className="font-display text-base font-black text-[#3D172D]">No Assignments Found</h3>
                  <p className="text-xs text-[#756873]">
                    Assign a quiz from Library or click New Assignment above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFF8F4] border-b border-[#E8DDE4] text-[#756873] uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="p-4">Activity</th>
                        <th className="p-4">Student</th>
                        <th className="p-4">Class</th>
                        <th className="p-4">Due Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Score</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F5EFF2]">
                      {filtered.map((a) => (
                        <tr key={a.id} className="hover:bg-[#FFF8F4]">
                          <td className="p-4 font-bold text-[#3D172D]">{a.resourceTitle}</td>
                          <td className="p-4 text-[#756873]">{a.assigneeName}</td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5EFF2] text-[#3D172D]">
                              {a.className || a.department || 'Campus'}
                            </span>
                          </td>
                          <td className="p-4 text-[#756873] flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{new Date(a.dueDate).toLocaleDateString()}</span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                a.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : a.status === 'overdue'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {a.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="p-4 font-black text-[#3D172D]">{a.scorePercent}%</td>
                          <td className="p-4 text-right">
                            {canAssign && (
                              <button
                                onClick={() => handleDelete(a.id)}
                                className="p-1.5 rounded-lg text-[#756873] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Delete assignment"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      <CreateModal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} />
    </div>
  );
};
