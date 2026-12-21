import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Resource, ResourceType } from '../../types';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { CreateModal } from '../../components/app/CreateModal';
import { AssignModal } from '../../components/app/AssignModal';
import {
  Search,
  Filter,
  Plus,
  Play,
  Edit3,
  Copy,
  Trash2,
  Clock,
  HelpCircle,
  BookOpen,
  Sparkles,
  LayoutGrid,
  List,
  ShieldCheck,
  MoreVertical,
  Radio,
} from 'lucide-react';

export const LibraryPage: React.FC = () => {
  const { resources, deleteResource, duplicateResource } = useQuizbee();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [assigningResource, setAssigningResource] = useState<Resource | null>(null);

  const filteredResources = resources.filter((res) => {
    const matchesSearch =
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = selectedType === 'all' || res.type === selectedType;
    const matchesStatus = selectedStatus === 'all' || res.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  const getTypeIcon = (type: ResourceType) => {
    switch (type) {
      case 'quiz':
        return <HelpCircle className="w-4 h-4 text-emerald-600" />;
      case 'lesson':
        return <BookOpen className="w-4 h-4 text-indigo-600" />;
      case 'presentation':
        return <Sparkles className="w-4 h-4 text-purple-600" />;
      case 'flashcards':
        return <BookOpen className="w-4 h-4 text-amber-600" />;
      default:
        return <HelpCircle className="w-4 h-4 text-[#FF319F]" />;
    }
  };

  return (
    <div className="flex h-screen bg-[#FFF8F4] overflow-hidden">
      {/* Workspace Sidebar */}
      <div className="hidden md:block">
        <Sidebar openCreateModal={() => setCreateModalOpen(true)} />
      </div>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar
              onCloseMobile={() => setMobileSidebarOpen(false)}
              openCreateModal={() => setCreateModalOpen(true)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppHeader
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          title="Content Library"
          subtitle="Explore, organize, and assign school & college quizzes, lessons, and flashcards."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Top Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#756873] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by title, tag, or topic..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#E8DDE4] text-xs font-semibold text-[#21151E] placeholder:text-[#756873] focus:outline-none focus:border-[#FF319F] shadow-xs"
                />
              </div>

              {/* Action Buttons & View Mode */}
              <div className="flex items-center gap-2.5">
                {/* View Mode Toggle */}
                <div className="flex items-center bg-white border border-[#E8DDE4] rounded-xl p-0.5">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-[#F5EFF2] text-[#3D172D]' : 'text-[#756873]'}`}
                    title="Grid view"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-lg ${viewMode === 'list' ? 'bg-[#F5EFF2] text-[#3D172D]' : 'text-[#756873]'}`}
                    title="List view"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>

                {/* Create Trigger */}
                <button
                  onClick={() => setCreateModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-sm shadow-[#FF319F]/20 hover:scale-105 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#3D172D]" />
                  <span>Create Content</span>
                </button>
              </div>
            </div>

            {/* Filter Category Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
              {[
                { id: 'all', label: 'All Items' },
                { id: 'quiz', label: 'Quizzes & Assessments' },
                { id: 'lesson', label: 'Guided Lessons' },
                { id: 'presentation', label: 'Presentations' },
                { id: 'flashcards', label: 'Flashcards' },
                { id: 'worksheet', label: 'Worksheets' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => setSelectedType(chip.id)}
                  className={`px-3.5 py-1.5 rounded-full font-bold transition-colors cursor-pointer shrink-0 ${
                    selectedType === chip.id
                      ? 'bg-[#3D172D] text-white shadow-xs'
                      : 'bg-white text-[#756873] border border-[#E8DDE4] hover:bg-[#F5EFF2]'
                  }`}
                >
                  {chip.label}
                </button>
              ))}

              <div className="h-4 w-px bg-[#E8DDE4] mx-1 shrink-0" />

              {/* Status filter */}
              {[
                { id: 'all', label: 'All Status' },
                { id: 'published', label: 'Published' },
                { id: 'draft', label: 'Drafts' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => setSelectedStatus(chip.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                    selectedStatus === chip.id
                      ? 'bg-[#FF319F]/20 text-[#3D172D] border border-[#FF319F]'
                      : 'bg-white text-[#756873] border border-[#E8DDE4] hover:bg-[#F5EFF2]'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Empty State */}
            {filteredResources.length === 0 && (
              <div className="bg-white rounded-3xl border border-[#E8DDE4] p-12 text-center max-w-lg mx-auto shadow-xs space-y-4">
                <HelpCircle className="w-12 h-12 text-[#FF319F] mx-auto opacity-70" />
                <h3 className="text-lg font-bold text-[#3D172D]">No learning resources found</h3>
                <p className="text-xs text-[#756873]">
                  Try adjusting your search filters or generate a new activity using our AI Studio.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedType('all');
                    setSelectedStatus('all');
                  }}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#3D172D] bg-[#F5EFF2] hover:bg-[#E8DDE4]"
                >
                  Clear All Filters
                </button>
              </div>
            )}

            {/* Grid View */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredResources.map((res) => (
                  <div
                    key={res.id}
                    className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs hover:shadow-md hover:border-[#FF319F]/50 transition-all flex flex-col overflow-hidden group"
                  >
                    {/* Cover Image or Gradient Top */}
                    <div className="relative h-40 bg-gradient-to-tr from-[#3D172D] to-[#5C2344] overflow-hidden">
                      {res.coverImage ? (
                        <img
                          src={res.coverImage}
                          alt={res.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/30">
                          {getTypeIcon(res.type)}
                        </div>
                      )}

                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/95 text-[#3D172D] shadow-xs flex items-center gap-1">
                          {getTypeIcon(res.type)}
                          <span>{res.type}</span>
                        </span>
                        {res.complianceRequired && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-600 text-white flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Required</span>
                          </span>
                        )}
                      </div>

                      <div className="absolute top-3 right-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            res.status === 'published'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-amber-400 text-[#3D172D]'
                          }`}
                        >
                          {res.status}
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#3D172D] line-clamp-1 group-hover:text-[#FF319F] transition-colors">
                          {res.title}
                        </h3>
                        <p className="text-xs text-[#756873] line-clamp-2 mt-1 leading-relaxed">
                          {res.description}
                        </p>
                      </div>

                      {/* Tags & Metadata */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1">
                          {res.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#F5EFF2] text-[#756873]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#756873] pt-2 border-t border-[#F5EFF2]">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#FF319F]" />
                            <span>{res.estimatedMinutes} min • {res.questions.length} items</span>
                          </span>
                          <span>Author: {res.ownerName.split(' ')[0]}</span>
                        </div>
                      </div>

                      {/* Card Action Row */}
                      <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#F5EFF2]">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => navigate(`/teacher/editor/${res.id}`)}
                            className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
                            title="Edit in Studio"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => duplicateResource(res.id)}
                            className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
                            title="Duplicate"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteResource(res.id)}
                            className="p-2 rounded-xl text-[#756873] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          onClick={() => setAssigningResource(res)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs cursor-pointer transition-all"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Assign / Host</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <div className="bg-white rounded-3xl border border-[#E8DDE4] shadow-xs overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5EFF2] border-b border-[#E8DDE4] text-[#756873] uppercase font-bold text-[10px] tracking-wider">
                      <th className="p-4">Activity Name</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Questions</th>
                      <th className="p-4">Duration</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5EFF2]">
                    {filteredResources.map((res) => (
                      <tr key={res.id} className="hover:bg-[#FFF8F4] transition-colors">
                        <td className="p-4 font-bold text-[#3D172D]">
                          <div className="flex items-center gap-3">
                            {getTypeIcon(res.type)}
                            <div>
                              <p className="hover:text-[#FF319F] cursor-pointer" onClick={() => navigate(`/teacher/editor/${res.id}`)}>
                                {res.title}
                              </p>
                              <span className="text-[10px] text-[#756873] font-normal">{res.ownerName}</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 uppercase font-semibold text-[11px] text-[#756873]">{res.type}</td>
                        <td className="p-4 font-semibold">{res.questions.length} items</td>
                        <td className="p-4 font-semibold">{res.estimatedMinutes} mins</td>
                        <td className="p-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                              res.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {res.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => navigate(`/teacher/editor/${res.id}`)}
                              className="px-3 py-1.5 rounded-lg border border-[#E8DDE4] hover:bg-[#F5EFF2] font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setAssigningResource(res)}
                              className="px-3.5 py-1.5 rounded-full bg-[#FF319F] text-[#3D172D] font-extrabold hover:bg-[#ff4aa8]"
                            >
                              Deliver
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Creation Modal */}
      <CreateModal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} />

      {/* Delivery Assignment Modal */}
      {assigningResource && (
        <AssignModal
          isOpen={Boolean(assigningResource)}
          onClose={() => setAssigningResource(null)}
          resource={assigningResource}
        />
      )}
    </div>
  );
};

