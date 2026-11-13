import React, { useState } from 'react';
import { useQuizbee } from '../../context/QuizbeeContext';
import { AppHeader } from '../../components/app/AppHeader';
import { Sidebar } from '../../components/app/Sidebar';
import { RoleplayScenario } from '../../types';
import {
  Bot,
  Sparkles,
  Send,
  Award,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

export const RoleplayPage: React.FC = () => {
  const { roleplayScenarios, addToast } = useQuizbee();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [selectedScenario, setSelectedScenario] = useState<RoleplayScenario>(roleplayScenarios[0]);
  const [messages, setMessages] = useState<{ sender: 'persona' | 'user'; text: string; time: string }[]>([
    {
      sender: 'persona',
      text: roleplayScenarios[0].initialMessage,
      time: '10:02 AM',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [evaluated, setEvaluated] = useState(false);

  const handleSelectScenario = (sc: RoleplayScenario) => {
    setSelectedScenario(sc);
    setMessages([
      {
        sender: 'persona',
        text: sc.initialMessage,
        time: '10:00 AM',
      },
    ]);
    setEvaluated(false);
    setInputText('');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isThinking) return;

    const userMsg = inputText.trim();
    const newMsgList = [
      ...messages,
      {
        sender: 'user' as const,
        text: userMsg,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];

    setMessages(newMsgList);
    setInputText('');
    setIsThinking(true);

    setTimeout(() => {
      // Persona replies realistically
      let reply = '';
      if (selectedScenario.category === 'sales') {
        reply = `That makes sense regarding the ephemeral processing. Could you share your SOC 2 Type II audit report with our procurement lead Clara, and what is your uptime SLA for EMEA?`;
      } else {
        reply = `I appreciate you listening instead of just pushing more tickets on me. If we can defer the non-critical data pipeline to sprint 4, I can stabilize the Kubernetes cluster.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'persona',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsThinking(false);
      setEvaluated(true);
      addToast({
        type: 'success',
        title: 'Competency Rubric Evaluated',
        message: 'AI analyzed your response against learning objectives.',
      });
    }, 1200);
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
          title="AI Conversational Roleplay & Simulations"
          subtitle="Real-world scenario practice with simulated buyers, direct reports, and angry customers."
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Scenario Chooser Chips */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {roleplayScenarios.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => handleSelectScenario(sc)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    selectedScenario.id === sc.id
                      ? 'border-[#FF319F] bg-[#FFF8F4] text-[#3D172D] shadow-xs ring-2 ring-[#FF319F]/20'
                      : 'border-[#E8DDE4] bg-white text-[#756873] hover:bg-[#F5EFF2]'
                  }`}
                >
                  <img src={sc.personaAvatar} alt="" className="w-5 h-5 rounded-full object-cover" />
                  <span>{sc.title}</span>
                </button>
              ))}
            </div>

            {/* Split Screen: Left Chat Simulator | Right Real-Time Coaching Rubric */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Chat Simulator Canvas */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E8DDE4] shadow-xs flex flex-col h-[600px] overflow-hidden">
                {/* Simulator Persona Top Bar */}
                <div className="p-4 border-b border-[#F5EFF2] flex items-center justify-between bg-[#F5EFF2]/40">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedScenario.personaAvatar}
                      alt={selectedScenario.personaName}
                      className="w-10 h-10 rounded-full object-cover border-2 border-[#FFC48A]"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-[#3D172D] flex items-center gap-1.5">
                        <span>{selectedScenario.personaName}</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      </h4>
                      <p className="text-[11px] text-[#756873]">{selectedScenario.personaRole}</p>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-purple-100 text-purple-800">
                    Live Simulation
                  </span>
                </div>

                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  <div className="p-3.5 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] text-xs text-[#756873]">
                    <strong className="text-[#3D172D]">Scenario Context: </strong>
                    {selectedScenario.scenarioContext}
                  </div>

                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex gap-3 max-w-[85%] ${m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                    >
                      <div
                        className={`p-4 rounded-3xl text-xs leading-relaxed ${
                          m.sender === 'user'
                            ? 'bg-[#FF319F] text-[#3D172D] font-semibold rounded-tr-none'
                            : 'bg-[#F5EFF2] text-[#21151E] font-medium rounded-tl-none border border-[#E8DDE4]'
                        }`}
                      >
                        <p>{m.text}</p>
                        <span className="text-[10px] opacity-70 block text-right mt-1">{m.time}</span>
                      </div>
                    </div>
                  ))}

                  {isThinking && (
                    <div className="flex items-center gap-2 text-xs text-[#756873] italic">
                      <span className="w-2 h-2 rounded-full bg-[#FF319F] animate-ping" />
                      <span>{selectedScenario.personaName} is thinking...</span>
                    </div>
                  )}
                </div>

                {/* Input Field */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-[#F5EFF2] flex items-center gap-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type your response to handle the objection..."
                    className="flex-1 px-4 py-2.5 text-xs font-semibold rounded-2xl bg-[#F5EFF2] border border-[#E8DDE4] focus:outline-none focus:border-[#FF319F] focus:bg-white text-[#21151E]"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim() || isThinking}
                    className="p-3 rounded-2xl bg-[#FF319F] text-[#3D172D] hover:bg-[#ff4aa8] transition-all disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Right Col: AI Feedback & Competency Rubric */}
              <div className="space-y-4">
                <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FF319F]" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3D172D]">
                      AI Coaching Rubric
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {selectedScenario.evaluationRubric.map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-2xl border text-xs space-y-1 transition-all ${
                          evaluated
                            ? 'bg-emerald-50/50 border-emerald-300'
                            : 'bg-[#F5EFF2] border-[#E8DDE4]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#3D172D]">{item.criteria}</span>
                          <span className="font-mono text-[11px] font-bold text-[#FF319F]">
                            {evaluated ? '92%' : `${item.weight} pts`}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#756873] leading-snug">
                          {item.description}
                        </p>
                        {evaluated && (
                          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 pt-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Demonstrated successfully in message</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#F5EFF2] text-xs text-[#756873]">
                    <span className="font-bold text-[#3D172D]">Trainer Tip: </span>
                    Keep dialogue natural, acknowledge objections first, and avoid defensive phrasing.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

