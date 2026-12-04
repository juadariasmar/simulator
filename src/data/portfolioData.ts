export interface PortfolioSection {
  id: string;
  gateIndex: number;
  title: string;
  subtitle: string;
  iconName: string;
  badge: string;
  description: string;
  details: string[];
  metrics?: { label: string; value: string }[];
  projects?: { title: string; desc: string; tech: string[]; link?: string }[];
  contactInfo?: { email: string; github: string; linkedin: string; twitter: string };
}

export const PORTFOLIO_SECTIONS: PortfolioSection[] = [
  {
    id: 'about',
    gateIndex: 0,
    title: '01. Sobre Mí & Filosofía',
    subtitle: 'Ingeniero de Software Senior & Especialista en Simulación 3D / Realidad Interactiva',
    iconName: 'User',
    badge: 'Perfil Profesional',
    description: 'Apasionado por unir la ingeniería de precisión, las matemáticas aplicadas y el desarrollo web creativo. Con más de 6 años creando experiencias inmersivas de alto rendimiento, simuladores físicos y arquitecturas web escalables.',
    details: [
      'Especialista en WebGL, React Three Fiber, Rapier3D y Web Audio API.',
      'Enfoque obsesivo en optimización de rendimiento (60-120 FPS estables).',
      'Arquitectura limpia, tipado estricto en TypeScript y diseño UX moderno.',
      'Entusiasta del pilotaje FPV real, robótica y sistemas embebidos.'
    ],
    metrics: [
      { label: 'Años de Experiencia', value: '6+' },
      { label: 'Proyectos Entregados', value: '45+' },
      { label: 'Precisión de Simulación', value: '120Hz' }
    ]
  },
  {
    id: 'stack',
    gateIndex: 1,
    title: '02. Stack Técnico & Herramientas',
    subtitle: 'Ecosistema tecnológico de alto rendimiento',
    iconName: 'Cpu',
    badge: 'Tecnologías',
    description: 'Dominio avanzado de herramientas modernas para desarrollo frontend 3D, backend resiliente y computación gráfica en tiempo real.',
    details: [
      'Frontend & 3D: React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Rapier Physics, GSAP, Framer Motion.',
      'Backend & APIs: Node.js, Express, Python, WebSockets, Firebase, PostgreSQL, REST/GraphQL.',
      'Herramientas & DevOps: Git, Docker, Vite, Web Audio API, Gamepad API, CI/CD pipelines.'
    ],
    metrics: [
      { label: 'TypeScript / JS', value: 'Expert' },
      { label: 'R3F / WebGL', value: 'Advanced' },
      { label: 'Físicas & Math', value: 'Advanced' }
    ]
  },
  {
    id: 'projects',
    gateIndex: 2,
    title: '03. Proyectos Destacados',
    subtitle: 'Innovación en gráficos 3D, simuladores y aplicaciones web',
    iconName: 'FolderGit2',
    badge: 'Portafolio',
    description: 'Selección de trabajos destacados donde la ingeniería se encuentra con la creatividad visual.',
    details: [],
    projects: [
      {
        title: 'Simulador FPV WebGL Pro',
        desc: 'Simulador aerodinámico con motor físico Rapier3D, curvas Betaflight Rate y sonido procedural de motores brushless.',
        tech: ['React', 'R3F', 'Rapier3D', 'Web Audio API']
      },
      {
        title: 'Visor CAD & Gemelo Digital 3D',
        desc: 'Plataforma interactiva para inspección de piezas industriales en tiempo real con telemetría IoT integrada.',
        tech: ['Three.js', 'TypeScript', 'WebSockets', 'Tailwind']
      },
      {
        title: 'Dashboard Analítico Inmersivo',
        desc: 'Interfaz de control en tiempo real para flotas de drones autónomos con visualización cartográfica 3D.',
        tech: ['React', 'WebGL', 'Node.js', 'Mapbox GL']
      }
    ]
  },
  {
    id: 'experience',
    gateIndex: 3,
    title: '04. Experiencia Laboral',
    subtitle: 'Historial de liderazgo técnico y desarrollo de software',
    iconName: 'Briefcase',
    badge: 'Trayectoria',
    description: 'Experiencia colaborando con equipos internacionales en el desarrollo de plataformas web interactivas y motores de simulación.',
    details: [
      'Lead 3D Engineer @ AeroSim Interactive (2023 - Presente): Liderazgo en el desarrollo de simuladores de vuelo basados en navegador y optimización de pipelines WebGL.',
      'Senior Frontend Developer @ NexaTech Solutions (2021 - 2023): Arquitectura de aplicaciones SaaS de alta concurrencia y experiencias inmersivas para marketing digital.',
      'Software Engineer @ Innotech Labs (2019 - 2021): Desarrollo de interfaces responsivas y visualización de datos geoespaciales.'
    ]
  },
  {
    id: 'certifications',
    gateIndex: 4,
    title: '05. Certificaciones & Educación',
    subtitle: 'Formación académica continua y acreditaciones',
    iconName: 'Award',
    badge: 'Formación',
    description: 'Compromiso constante con la actualización técnica y el dominio de nuevas tecnologías.',
    details: [
      'Ingeniería en Sistemas Computacionales (Universidad Politécnica)',
      'Certificación Avanzada en WebGL & Shaders (Shader School)',
      'Piloto Certificado de UAS / Drones (Categoría Abierta A1/A3)',
      'AWS Certified Developer Associate'
    ]
  },
  {
    id: 'contact',
    gateIndex: 5,
    title: '06. Contacto & Colaboración',
    subtitle: '¡Construyamos algo extraordinario juntos!',
    iconName: 'Mail',
    badge: 'Contacto',
    description: '¿Tienes un proyecto desafiante, una oportunidad de colaboración o deseas charlar sobre tecnología 3D e ingeniería?',
    details: [
      'Disponible para proyectos freelance, consultoría en 3D/WebGL y posiciones de liderazgo técnico.',
    ],
    contactInfo: {
      email: 'contacto@ejemplo-portfolio.dev',
      github: 'https://github.com/juadariasmar',
      linkedin: 'https://linkedin.com/in/juadariasmar',
      twitter: 'https://twitter.com/fpv_dev'
    }
  }
];
