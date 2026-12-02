import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import {
  X,
  Sparkles,
  HelpCircle,
  BookOpen,
  GraduationCap,
  Bot,
  Video,
  ArrowRight,
} from 'lucide-react';
import { ResourceType } from '../../types';

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateModal: React.FC<CreateModalProps> = ({ isOpen, onClose }) => {
  const { addResource, currentUser } = useQuizbee();
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState<ResourceType | 'ai' | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const creationOptions = [
    {
      id: 'ai',
      title: 'AI Studio Generator',
      badge: 'Fastest (60s)',
      desc: 'Generate a complete quiz or lesson from a PDF, slide deck, URL, or natural language prompt.',
      icon: <Sparkles className="w-5 h-5 text-[#FF319F]" />,
      action: () => {
        onClose();
        navigate('/trainer/ai-studio');
      },
    },
    {
      id: 'quiz',
      title: 'Interactive Assessment / Quiz',
      badge: 'Scored & Live',
      desc: 'Multiple choice, true/false, matching, reorder, poll, and speed-scored questions.',
      icon: <HelpCircle className="w-5 h-5 text-emerald-600" />,
      action: () => handleCreateResource('quiz'),
    },
    {
      id: 'lesson',
      title: 'Microlearning Lesson & Slides',
      badge: 'Self-Paced',
      desc: 'Combines instructional content slides with embedded knowledge-check questions.',
      icon: <BookOpen className="w-5 h-5 text-indigo-600" />,
      action: () => handleCreateResource('lesson'),
    },
    {
      id: 'course',
      title: 'Course Learning Pathway',
      badge: 'Structured Track',
      desc: 'Bundle multiple quizzes and lessons into a sequential curriculum with unlock criteria.',
      icon: <GraduationCap className="w-5 h-5 text-purple-600" />,
      action: () => {
        onClose();
        navigate('/trainer/courses');
      },
    },
    {
      id: 'roleplay',
      title: 'AI Conversational Roleplay',
      badge: 'Simulation',
      desc: 'Simulated customer, sales, or management dialogue with real-time competency feedback.',
      icon: <Bot className="w-5 h-5 text-amber-600" />,
      action: () => {
        onClose();
        navigate('/trainer/roleplay');
      },
    },
    {
      id: 'interactive_video',
      title: 'Interactive Video',
      badge: 'Time-stamped',
      desc: 'Video training that automatically pauses at key timestamps to evaluate learner focus.',
      icon: <Video className="w-5 h-5 text-cyan-600" />,
      action: () => handleCreateResource('interactive_video'),
    },
  ];

  const handleCreateResource = async (type: ResourceType) => {
    if (!currentUser) return;
    const defaultTitle = title.trim() || `New Untitled ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    const newRes = await addResource({
      title: defaultTitle,
      description: description.trim() || 'Created in Quizbee Enterprise Authoring Studio.',
      type,
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      organizationId: currentUser.organizationId,
      status: 'draft',
      tags: ['New', type.toUpperCase()],
      estimatedMinutes: 10,
      questions: [
        {
          id: 'q_' + Math.random().toString(36).substring(2, 9),
          type: 'multiple_choice',
          prompt: 'Enter your first question prompt here...',
          points: 100,
          timeLimitSeconds: 30,
          options: [
            { id: 'opt_1', text: 'Correct Answer Option', isCorrect: true },
            { id: 'opt_2', text: 'Second Option' },
            { id: 'opt_3', text: 'Third Option' },
            { id: 'opt_4', text: 'Fourth Option' },
          ],
        },
      ],
    });

    onClose();
    if (newRes) {
      navigate(`/trainer/editor/${newRes.id}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-[#E8DDE4] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#F5EFF2] flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-[#3D172D]">Create Learning Content</h2>
            <p className="text-xs text-[#756873]">
              Choose the learning activity format to author or generate with AI.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D] hover:bg-[#F5EFF2] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto">
          {creationOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={opt.action}
              className="flex flex-col text-left p-4 rounded-2xl border border-[#E8DDE4] hover:border-[#FF319F] hover:bg-[#FFF8F4] transition-all group relative cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-[#F5EFF2] group-hover:bg-white border border-[#E8DDE4] group-hover:border-[#FF319F]/30 transition-colors">
                  {opt.icon}
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFC48A]/30 text-[#3D172D]">
                  {opt.badge}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#3D172D] group-hover:text-[#FF319F] transition-colors mb-1">
                {opt.title}
              </h3>
              <p className="text-xs text-[#756873] leading-relaxed flex-1">
                {opt.desc}
              </p>
              <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-[#FF319F] opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Configure & Start</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F5EFF2] border-t border-[#E8DDE4] flex items-center justify-between text-xs text-[#756873]">
          <span>All created content is saved automatically to your Organization Library.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 font-bold text-[#3D172D] hover:underline"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

