export const NAVIGATION_DATA = {
  links: [
    { id: 'home', label: 'Home', href: '#' },
    { id: 'services', label: 'Services', href: '#services', hasDropdown: true, dropdownType: 'services' },
    { id: 'work', label: 'Work', href: '#work', hasDropdown: true, dropdownType: 'work' },
    { id: 'about', label: 'About', href: '#about' },
    { id: 'contact', label: 'Contact', href: '#contact' },
  ],
  services: [
    {
      id: 'web-design-dev',
      title: 'Web Design & Development',
      description: 'Bespoke, high-performance web experiences engineered for speed and conversion.',
      icon: 'Globe',
      href: '#services-web',
    },
    {
      id: 'ui-ux-branding',
      title: 'UI/UX & Branding',
      description: 'Distinctive visual identities, design systems, and intuitive user experiences.',
      icon: 'Palette',
      href: '#services-design',
    },
    {
      id: 'digital-marketing-seo',
      title: 'Digital Marketing & SEO',
      description: 'Data-driven organic growth, technical SEO, and targeted search campaigns.',
      icon: 'TrendingUp',
      href: '#services-marketing',
    },
    {
      id: 'web-apps-automation',
      title: 'Web Applications & Automation',
      description: 'Custom cloud applications, API architectures, and automated workflows.',
      icon: 'Cpu',
      href: '#services-apps',
    },
    {
      id: 'maintenance-support',
      title: 'Maintenance & Support',
      description: 'Proactive uptime monitoring, security updates, and performance tuning.',
      icon: 'ShieldCheck',
      href: '#services-support',
    },
    {
      id: 'ai-solutions',
      title: 'AI Solutions',
      description: 'Tailored generative AI integrations, intelligent agents, and smart workflows.',
      icon: 'Sparkles',
      href: '#services-ai',
    },
  ],
  work: [
    {
      id: 'portfolio-case-studies',
      title: 'Portfolio & Case Studies',
      description: 'Featured client projects, technical breakthroughs, and digital transformations.',
      icon: 'Briefcase',
      href: '#work-portfolio',
    },
    {
      id: 'insights-resources',
      title: 'Insights & Resources',
      description: 'Thought leadership, architectural case studies, and engineering perspectives.',
      icon: 'BookOpen',
      href: '#work-insights',
    },
  ],
  cta: {
    label: "Let's Connect",
    href: '#contact',
  },
}

