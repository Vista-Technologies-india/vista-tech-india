import React from 'react'
import Navbar from '../components/navbar/Navbar'
import LandingHero from '../components/landing/LandingHero'
import AboutSection from '../components/about/AboutSection'
import WhyVistaSection from '../components/why-vista/WhyVistaSection'
import ServicesSection from '../components/services/ServicesSection'
import ProjectsSection from '../components/projects/ProjectsSection'
import TeamSection from '../components/team/TeamSection'
import ContactSection from '../components/contact/ContactSection'
import Footer from '../components/footer/Footer'

export default function HomePage() {
  return (
    <div className="vista-app">
      <Navbar />

      <main className="vista-main">
        <LandingHero />
        <AboutSection />
        <WhyVistaSection />
        <ServicesSection />
        <ProjectsSection />
        <TeamSection />
        <ContactSection />
      </main>

      <Footer />
    </div>
  )
}
