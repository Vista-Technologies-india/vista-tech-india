export const FOOTER_DATA = {
  brand: {
    title: 'VISTA',
    subtitle: 'TECHNOLOGIES',
    description:
      'A digital solutions company helping businesses strengthen their online presence across web development, SEO, digital marketing, and social channels.',
  },
  navigation: [
    { id: 'home', label: 'Home', href: '#home' },
    { id: 'about', label: 'About', href: '#about' },
    { id: 'services', label: 'Services', href: '#services' },
    { id: 'projects', label: 'Projects', href: '#projects' },
    { id: 'contact', label: 'Contact', href: '#contact' },
  ],
  services: [
    { id: 'srv-web', label: 'Website Development', href: '#services' },
    { id: 'srv-seo', label: 'Search Engine Optimization', href: '#services' },
    { id: 'srv-mkt', label: 'Digital Marketing', href: '#services' },
    { id: 'srv-social', label: 'Account & Page Management', href: '#services' },
    { id: 'srv-creative', label: 'Creative Digital Solutions', href: '#services' },
  ],
  contactDetails: [
    {
      id: 'enquiry',
      label: 'Project Enquiries',
      value: 'Submit enquiry via Contact section',
      href: '#contact',
    },
    {
      id: 'region',
      label: 'Region',
      value: 'India',
      href: '',
    },
  ],
  /**
   * Configurable Social Media Links:
   * Add official Vista Technologies URLs when ready.
   * Empty strings safely render as inactive labels without dead or fake URLs.
   */
  socials: [
    { id: 'linkedin', label: 'LinkedIn', href: '' },
    { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/vistatech.india?bqrl=MXFmNWRvaWN3a28wNA==' },
    { id: 'youtube', label: 'YouTube', href: '' },
  ],
  copyright: '2026 VISTA. ALL RIGHTS RESERVED',
}
