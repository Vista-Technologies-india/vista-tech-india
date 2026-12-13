import React, { useEffect, useState } from 'react'

import Navbar from '../components/navbar/Navbar'
import BrandJourney from '../components/landing/BrandJourney'

import AboutSection from '../components/about/AboutSection'
import WhyVistaSection from '../components/why-vista/WhyVistaSection'
import ServicesSection from '../components/services/ServicesSection'
import ProjectsSection from '../components/projects/ProjectsSection'
import TeamSection from '../components/team/TeamSection'
import ContactSection from '../components/contact/ContactSection'
import Footer from '../components/footer/Footer'
import { getPublicWebsite, resolvePublicServices } from '../lib/publicWebsiteService'


export default function HomePage() {
  const [website, setWebsite] = useState(null)
  const [websiteLoading, setWebsiteLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    getPublicWebsite(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted && data) setWebsite(data)
      })
      .catch(() => { /* The bundled public content remains available on network errors. */ })
      .finally(() => {
        if (!controller.signal.aborted) setWebsiteLoading(false)
      })
    return () => controller.abort()
  }, [])

  const services = resolvePublicServices(website?.services)
  return (
    <div className="vista-app">

      <Navbar />


      <main className="vista-main">

        {/* ==============================================================
            CINEMATIC BRAND JOURNEY

            BrandJourney owns:

            Intro
              ↓
            shared VT dissolve
              ↓
            particle travel
              ↓
            Hero
              ↓
            shared VT reform
              ↓
            second dissolve
              ↓
            About
            ============================================================== */}

        <BrandJourney />


        <AboutSection />

        <WhyVistaSection />

        <ServicesSection services={services} />

        <ProjectsSection publishedProjects={website?.projects} loading={websiteLoading} />

        <TeamSection />

        <ContactSection services={services} intro={website?.content?.contact_intro} />

      </main>


      <Footer companyDescription={website?.content?.footer_description} services={website?.services?.length ? services : undefined} />

    </div>
  )
}