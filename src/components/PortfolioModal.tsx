import React from 'react';
import { X, ExternalLink, Github, Linkedin, Mail, CheckCircle2, ChevronRight, ChevronLeft, Award, Briefcase, Cpu, User, FolderGit2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PORTFOLIO_SECTIONS, PortfolioSection } from '../data/portfolioData';

interface PortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeGateIndex: number;
  onSelectSection: (index: number) => void;
}

export function PortfolioModal({ isOpen, onClose, activeGateIndex, onSelectSection }: PortfolioModalProps) {
  const [currentIndex, setCurrentIndex] = React.useState(activeGateIndex);

  React.useEffect(() => {
    setCurrentIndex(activeGateIndex);
    if (isOpen) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    }
  }, [isOpen, activeGateIndex]);

  if (!isOpen) return null;

  const section: PortfolioSection = PORTFOLIO_SECTIONS[currentIndex] || PORTFOLIO_SECTIONS[0];

  const getIcon = (name: string) => {
    switch (name) {
      case 'User': return <User className="w-6 h-6 text-cyan-400" />;
      case 'Cpu': return <Cpu className="w-6 h-6 text-cyan-400" />;
      case 'FolderGit2': return <FolderGit2 className="w-6 h-6 text-cyan-400" />;
      case 'Briefcase': return <Briefcase className="w-6 h-6 text-cyan-400" />;
      case 'Award': return <Award className="w-6 h-6 text-cyan-400" />;
      case 'Mail': return <Mail className="w-6 h-6 text-cyan-400" />;
      default: return <User className="w-6 h-6 text-cyan-400" />;
    }
  };

  const handlePrev = () => {
    const nextIdx = (currentIndex - 1 + PORTFOLIO_SECTIONS.length) % PORTFOLIO_SECTIONS.length;
    setCurrentIndex(nextIdx);
    onSelectSection(nextIdx);
  };

  const handleNext = () => {
    const nextIdx = (currentIndex + 1) % PORTFOLIO_SECTIONS.length;
    setCurrentIndex(nextIdx);
    onSelectSection(nextIdx);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-gray-900 border border-cyan-500/40 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-950/60 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-950/60 border border-cyan-500/30 rounded-xl">
              {getIcon(section.iconName)}
            </div>
            <div>
              <span className="text-xs font-mono uppercase text-cyan-400 tracking-wider font-bold px-2 py-0.5 bg-cyan-950/80 rounded border border-cyan-500/30">
                {section.badge}
              </span>
              <h2 className="text-2xl font-bold text-white mt-1">{section.title}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-xl text-gray-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8 space-y-6 flex-1">
          <div>
            <h3 className="text-lg font-semibold text-cyan-300 mb-2">{section.subtitle}</h3>
            <p className="text-gray-300 leading-relaxed text-base">{section.description}</p>
          </div>

          {/* Metrics if any */}
          {section.metrics && section.metrics.length > 0 && (
            <div className="grid grid-cols-3 gap-4 my-6">
              {section.metrics.map((metric, i) => (
                <div key={i} className="bg-gray-950/60 border border-cyan-500/20 p-4 rounded-xl text-center">
                  <div className="text-2xl md:text-3xl font-black text-cyan-400 font-mono">{metric.value}</div>
                  <div className="text-xs text-gray-400 mt-1 uppercase tracking-wider">{metric.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Details / Bullet points */}
          {section.details && section.details.length > 0 && (
            <div className="space-y-3">
              {section.details.map((detail, i) => (
                <div key={i} className="flex items-start gap-3 bg-gray-950/40 p-3 rounded-xl border border-gray-800">
                  <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                  <span className="text-gray-300 text-sm">{detail}</span>
                </div>
              ))}
            </div>
          )}

          {/* Projects if any */}
          {section.projects && section.projects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {section.projects.map((proj, i) => (
                <div key={i} className="bg-gray-950/60 border border-gray-800 p-4 rounded-xl flex flex-col justify-between hover:border-cyan-500/50 transition">
                  <div>
                    <h4 className="font-bold text-white mb-1">{proj.title}</h4>
                    <p className="text-xs text-gray-400 mb-4">{proj.desc}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {proj.tech.map((t, idx) => (
                      <span key={idx} className="text-[10px] font-mono bg-cyan-950/80 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/20">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Contact Info if any */}
          {section.contactInfo && (
            <div className="bg-gray-950/60 border border-cyan-500/30 p-6 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Mail className="w-6 h-6 text-cyan-400" />
                <span className="text-white font-mono font-semibold">{section.contactInfo.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <a href={section.contactInfo.github} target="_blank" rel="noreferrer" className="p-3 bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-xl text-white transition flex items-center gap-2">
                  <Github className="w-4 h-4" /> GitHub
                </a>
                <a href={section.contactInfo.linkedin} target="_blank" rel="noreferrer" className="p-3 bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-xl text-white transition flex items-center gap-2">
                  <Linkedin className="w-4 h-4" /> LinkedIn
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="p-6 border-t border-gray-800 bg-gray-950/60 flex items-center justify-between">
          <button
            onClick={handlePrev}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-medium transition flex items-center gap-2 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          
          <div className="flex gap-2">
            {PORTFOLIO_SECTIONS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => { setCurrentIndex(idx); onSelectSection(idx); }}
                className={`w-3 h-3 rounded-full transition ${currentIndex === idx ? 'bg-cyan-400 scale-125' : 'bg-gray-700 hover:bg-gray-600'}`}
              />
            ))}
          </div>

          <button
            onClick={handleNext}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-medium transition flex items-center gap-2 cursor-pointer"
          >
            Siguiente <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
