import React from 'react';
import { X, ExternalLink, Github, Linkedin, Mail, ArrowLeft, CheckCircle2, Award, Briefcase, Cpu, User, FolderGit2 } from 'lucide-react';
import { PORTFOLIO_SECTIONS } from '../data/portfolioData';

interface ClassicPortfolioProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ClassicPortfolio({ isOpen, onClose }: ClassicPortfolioProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-950 text-gray-100 z-50 overflow-y-auto">
      {/* Navbar */}
      <nav className="sticky top-0 bg-gray-950/80 backdrop-blur-md border-b border-gray-800 px-6 py-4 flex justify-between items-center z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold font-mono">
            FPV
          </div>
          <div>
            <h1 className="font-bold text-lg text-white">Portafolio Profesional</h1>
            <p className="text-xs text-cyan-400 font-mono">Ingeniería 3D & Simulación Interactiva</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="px-4 py-2 bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-xl text-white font-medium transition flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al Simulador FPV
        </button>
      </nav>

      {/* Hero Section */}
      <header className="max-w-5xl mx-auto px-6 py-20 text-center space-y-6">
        <span className="px-3 py-1 bg-cyan-950 border border-cyan-500/30 text-cyan-400 font-mono text-xs uppercase tracking-widest rounded-full">
          Ingeniero de Software & Experto WebGL / 3D
        </span>
        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight">
          Creando Experiencias Inmersivas y Simuladores de Alta Precisión
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed">
          Especializado en el desarrollo de aplicaciones web de alto rendimiento, motores físicos en navegador con Rapier3D y visualización 3D interactiva con React Three Fiber.
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <a
            href="#contacto"
            className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition shadow-lg flex items-center gap-2"
          >
            <Mail className="w-5 h-5" /> Contactar Ahora
          </a>
          <a
            href="https://github.com/juadariasmar"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3 bg-gray-900 hover:bg-gray-800 border border-gray-700 text-white font-bold rounded-xl transition flex items-center gap-2"
          >
            <Github className="w-5 h-5" /> GitHub
          </a>
        </div>
      </header>

      {/* Sections */}
      <main className="max-w-5xl mx-auto px-6 py-12 space-y-24">
        {PORTFOLIO_SECTIONS.map((sec, index) => (
          <section key={sec.id} id={sec.id} className="bg-gray-900/60 border border-gray-800 p-8 rounded-3xl shadow-xl space-y-6">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono uppercase text-cyan-400 font-bold px-3 py-1 bg-cyan-950/80 rounded-full border border-cyan-500/30">
                {sec.badge}
              </span>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">{sec.title}</h2>
              <p className="text-cyan-300 font-medium">{sec.subtitle}</p>
            </div>
            <p className="text-gray-300 leading-relaxed text-base">{sec.description}</p>

            {sec.metrics && (
              <div className="grid grid-cols-3 gap-4 py-4">
                {sec.metrics.map((m, i) => (
                  <div key={i} className="bg-gray-950 p-4 rounded-2xl border border-gray-800 text-center">
                    <div className="text-3xl font-black text-cyan-400 font-mono">{m.value}</div>
                    <div className="text-xs text-gray-400 mt-1 uppercase">{m.label}</div>
                  </div>
                ))}
              </div>
            )}

            {sec.details && sec.details.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sec.details.map((d, i) => (
                  <div key={i} className="flex items-start gap-3 bg-gray-950/40 p-4 rounded-2xl border border-gray-800">
                    <CheckCircle2 className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="text-gray-300 text-sm">{d}</span>
                  </div>
                ))}
              </div>
            )}

            {sec.projects && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                {sec.projects.map((p, i) => (
                  <div key={i} className="bg-gray-950 border border-gray-800 p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/50 transition">
                    <div>
                      <h3 className="text-xl font-bold text-white mb-2">{p.title}</h3>
                      <p className="text-sm text-gray-400 mb-6">{p.desc}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.tech.map((t, idx) => (
                        <span key={idx} className="text-xs font-mono bg-cyan-950 text-cyan-300 px-2.5 py-1 rounded-lg border border-cyan-500/20">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sec.contactInfo && (
              <div className="bg-gray-950 border border-cyan-500/30 p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">¡Iniciemos una conversación!</h3>
                  <p className="text-gray-400 text-sm">{sec.contactInfo.email}</p>
                </div>
                <div className="flex gap-4">
                  <a href={sec.contactInfo.github} target="_blank" rel="noreferrer" className="px-6 py-3 bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-xl text-white font-bold transition flex items-center gap-2">
                    <Github className="w-5 h-5" /> GitHub
                  </a>
                  <a href={sec.contactInfo.linkedin} target="_blank" rel="noreferrer" className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition flex items-center gap-2">
                    <Linkedin className="w-5 h-5" /> LinkedIn
                  </a>
                </div>
              </div>
            )}
          </section>
        ))}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-12 text-center text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} Simulador FPV Portfolio 3D. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}
