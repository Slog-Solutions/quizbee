import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { Session } from '../../types';
import {
  Radio,
  Clock,
  Play,
  ArrowRight,
  ExternalLink,
  Users,
  CheckCircle,
  Copy,
  Check,
  Calendar,
} from 'lucide-react';

export const SessionsPage: React.FC = () => {
  const { sessions, addToast } = useQuizbee();
  const navigate = useNavigate();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'live' | 'completed'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const sessionsList = Object.values(sessions).filter((s) => {
    if (filter === 'live') return s.status !== 'completed';
    if (filter === 'completed') return s.status === 'completed';
    return true;
  });

  const handleCopyLink = (code: string) => {
    const url = `${window.location.origin}/join/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
    addToast({ type: 'success', title: 'Join Link Copied', message: url });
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
          title="Sessions & Delivery"
          subtitle="Manage active live control rooms, scheduled assignments, and participant access."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Filter Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {[
                  { id: 'all', label: 'All Sessions' },
                  { id: 'live', label: 'Active & In-Progress' },
                  { id: 'completed', label: 'Completed History' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setFilter(item.id as typeof filter)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      filter === item.id
                        ? 'bg-[#3D172D] text-white shadow-xs'
                        : 'bg-white text-[#756873] border border-[#E8DDE4] hover:bg-[#F5EFF2]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <Link
                to="/trainer/library"
                className="px-4 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8]"
              >
                + Launch from Library
              </Link>
            </div>

            {/* Sessions Cards */}
            <div className="space-y-4">
              {sessionsList.map((session) => {
                const isLive = session.status !== 'completed';
                const participantsCount = Object.keys(session.participants || {}).length;

                return (
                  <div
                    key={session.id}
                    className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {isLive ? (
                          <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800">
                            <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                            Live Now
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                            Completed
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-[#756873]">
                          PIN: <strong className="text-[#3D172D]">{session.joinCode}</strong>
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-[#3D172D]">
                        {session.resourceTitle}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#756873]">
                        <span>Host: {session.hostName}</span>
                        <span>•</span>
                        <span>Mode: {session.mode.replace('_', ' ')}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {participantsCount} participants
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        onClick={() => handleCopyLink(session.joinCode)}
                        className="p-2.5 rounded-xl border border-[#E8DDE4] hover:bg-[#F5EFF2] text-[#756873]"
                        title="Copy participant link"
                      >
                        {copiedCode === session.joinCode ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      {isLive ? (
                        <>
                          <a
                            href={`/join/${session.joinCode}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl border border-[#E8DDE4] hover:bg-[#F5EFF2] text-xs font-semibold text-[#756873]"
                          >
                            Player Tab ↗
                          </a>
                          <Link
                            to={`/host/${session.joinCode}`}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold text-[#3D172D] bg-[#FF319F] hover:bg-[#ff4aa8] shadow-xs"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>Host Control</span>
                          </Link>
                        </>
                      ) : (
                        <Link
                          to="/trainer/reports"
                          className="px-4 py-2 rounded-full text-xs font-bold bg-[#F5EFF2] text-[#3D172D] hover:bg-[#E8DDE4]"
                        >
                          View Report
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

