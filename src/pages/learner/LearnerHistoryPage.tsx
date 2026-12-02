import React from 'react';
import { Link } from 'react-router-dom';
import { useQuizbee } from '../../context/QuizbeeContext';
import { Logo } from '../../components/common/Logo';
import {
  Award,
  Download,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';

export const LearnerHistoryPage: React.FC = () => {
  const { currentUser, addToast } = useQuizbee();

  const completedCertificates = [
    {
      id: 'cert_1',
      title: 'SOC 2 Type II & Cybersecurity Fundamentals (2026)',
      score: '98%',
      date: 'Nov 10, 2026',
      badge: 'Security Champion 🛡️',
      code: 'QZ-SEC-9921',
    },
    {
      id: 'cert_2',
      title: 'Enterprise Solution Selling & Objection Handling',
      score: '92%',
      date: 'Oct 28, 2026',
      badge: 'Commercial Master ⚡',
      code: 'QZ-SLS-4412',
    },
    {
      id: 'cert_3',
      title: 'Acme Cultural Values & Global Asynchronous Guidelines',
      score: '100%',
      date: 'Sep 15, 2026',
      badge: 'Core Culture Leader 🐝',
      code: 'QZ-ONB-1082',
    },
  ];

  const handleDownload = (cert: { title: string; score: string; date: string; badge: string; code: string }) => {
    const content = `QUIZBEE ENTERPRISE CERTIFICATE OF COMPLETION\n\nAwarded To: ${currentUser?.name || 'Learner'}\nOrganization: ${currentUser?.organizationName || 'Quizbee'}\nCourse/Module: ${cert.title}\nScore: ${cert.score}\nBadge: ${cert.badge}\nCompleted: ${cert.date}\nVerification ID: ${cert.code}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cert.code}_Certificate.txt`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'Certificate Downloaded',
      message: `Downloaded verified diploma for "${cert.title}"`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] flex flex-col justify-between">
      <header className="h-16 bg-white border-b border-[#E8DDE4] px-4 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/learn" className="p-2 rounded-xl text-[#756873] hover:text-[#3D172D]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Logo size="sm" />
        </div>
        <Link to="/learn" className="text-xs font-bold text-[#FF319F] hover:underline">
          Back to Portal
        </Link>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-8">
        <div className="bg-white rounded-3xl border border-[#E8DDE4] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF319F]">
              Official Learner Transcript
            </span>
            <h1 className="text-2xl font-black text-[#3D172D] mt-1">{currentUser?.name || 'Learner'}</h1>
            <p className="text-xs text-[#756873]">
              {currentUser?.jobTitle || 'Enterprise Learner'} • {currentUser?.organizationName || 'Quizbee'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <p className="text-[10px] font-bold uppercase text-emerald-800">Earned Badges</p>
              <p className="text-xl font-black text-emerald-600 font-mono">3 Badges</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#FFC48A] text-center">
              <p className="text-[10px] font-bold uppercase text-[#3D172D]">Avg Accuracy</p>
              <p className="text-xl font-black text-[#FF319F] font-mono">96.6%</p>
            </div>
          </div>
        </div>

        {/* Certificates List */}
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold text-[#3D172D] uppercase tracking-wider">
            Verified Certifications
          </h2>

          <div className="space-y-3">
            {completedCertificates.map((cert) => (
              <div
                key={cert.id}
                className="bg-white rounded-3xl border border-[#E8DDE4] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#FF319F] transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                      Verified ✓
                    </span>
                    <span className="text-xs font-bold text-[#FF319F]">{cert.badge}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#3D172D]">{cert.title}</h3>
                  <p className="text-xs text-[#756873]">
                    Completed on {cert.date} • Score: <strong>{cert.score}</strong> • ID: <span className="font-mono">{cert.code}</span>
                  </p>
                </div>

                <button
                  onClick={() => handleDownload(cert)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#F5EFF2] hover:bg-[#E8DDE4] text-[#3D172D] shrink-0 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#FF319F]" />
                  <span>Download PDF Certificate</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-[#756873]">
        <p>© {new Date().getFullYear()} Quizbee Verified Credentials</p>
      </footer>
    </div>
  );
};

