import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { Course } from '../../types';
import {
  GraduationCap,
  Plus,
  ArrowRight,
  Clock,
  Layers,
  Users2,
  CheckCircle,
  Lock,
} from 'lucide-react';

export const CoursesPage: React.FC = () => {
  const { courses, addCourse, currentUser } = useQuizbee();
  const navigate = useNavigate();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !currentUser) return;

    const newCourse = await addCourse({
      title: title.trim(),
      description: description.trim() || 'Enterprise curriculum learning track.',
      coverImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80',
      organizationId: currentUser.organizationId,
      targetDepartments: ['All Employees'],
      status: 'draft',
      modules: [
        {
          id: 'mod_init',
          title: 'Module 1: Orientation & Core Fundamentals',
          resourceId: 'res_sec_2026',
          resourceType: 'quiz',
          order: 1,
          minScoreToUnlock: 80,
          estimatedMinutes: 15,
        },
      ],
    });

    setIsCreating(false);
    if (newCourse) {
      navigate(`/trainer/courses/${newCourse.id}`);
    }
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
          title="Course Learning Pathways"
          subtitle="Sequential multi-module curricula with prerequisite score locking and compliance gates."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Header & Create Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#3D172D]">Organization Pathways</h2>
                <p className="text-xs text-[#756873]">
                  Combine existing quizzes, microlearning modules, and simulations into certified tracks.
                </p>
              </div>

              <button
                onClick={() => setIsCreating(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm hover:scale-105 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#3D172D]" />
                <span>Create Learning Track</span>
              </button>
            </div>

            {/* Create Modal / Form */}
            {isCreating && (
              <div className="bg-white rounded-3xl border border-[#FF319F] p-6 shadow-xl space-y-4 animate-in fade-in">
                <h3 className="text-sm font-extrabold text-[#3D172D] uppercase tracking-wider">
                  New Learning Pathway
                </h3>
                <form onSubmit={handleCreateCourse} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Track Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. 2026 Commercial Deal Mastery Pathway"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E8DDE4] text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#3D172D] mb-1">Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the track objectives and target competencies..."
                      rows={2}
                      className="w-full px-4 py-2 rounded-xl border border-[#E8DDE4] text-xs font-medium"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="px-4 py-2 rounded-full text-xs font-bold text-[#756873]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F]"
                    >
                      Save & Configure Modules →
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Course Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs hover:shadow-md hover:border-[#FF319F]/50 transition-all overflow-hidden flex flex-col justify-between group"
                >
                  <div className="relative h-44 bg-[#3D172D] overflow-hidden">
                    <img
                      src={course.coverImage}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white text-[#3D172D] flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-[#FF319F]" />
                        <span>{course.modules.length} Modules</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#3D172D] group-hover:text-[#FF319F] transition-colors">
                        {course.title}
                      </h3>
                      <p className="text-xs text-[#756873] mt-1 line-clamp-2">
                        {course.description}
                      </p>
                    </div>

                    {/* Modules Checklist */}
                    <div className="space-y-1.5 pt-2 border-t border-[#F5EFF2]">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#756873]">
                        Curriculum Syllabus:
                      </p>
                      {course.modules.map((mod, idx) => (
                        <div key={mod.id} className="flex items-center justify-between text-xs text-[#21151E]">
                          <span className="flex items-center gap-2 truncate">
                            <span className="w-4 h-4 rounded-full bg-[#F5EFF2] text-[10px] font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <span className="truncate">{mod.title}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-[#756873] shrink-0">
                            Min {mod.minScoreToUnlock}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#F5EFF2] flex items-center justify-between">
                      <span className="text-[11px] text-[#756873]">
                        Target: {course.targetDepartments.join(', ')}
                      </span>
                      <Link
                        to={`/trainer/courses/${course.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] transition-all"
                      >
                        <span>Manage Syllabus</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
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

