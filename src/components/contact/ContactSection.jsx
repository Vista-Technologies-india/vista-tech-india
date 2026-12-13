import React, { useState, useRef } from 'react'
import { motion } from 'motion/react'
import { Send, CheckCircle2, AlertCircle } from 'lucide-react'
import { SERVICES_SECTION_CONTENT } from '../../data/servicesData'
import { WEBSITE_COPY } from '../../data/websiteContent'
import { submitContactEnquiry } from '../../lib/contactService'
import './ContactSection.css'

const EDITORIAL_EASE = [0.16, 1, 0.3, 1]
const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/
const PHONE_PATTERN = /^[+\d\s().-]+$/

const INITIAL_FORM_STATE = {
  name: '',
  email: '',
  phone: '',
  service: '',
  message: '',
  website: '',
}

export default function ContactSection({ services = SERVICES_SECTION_CONTENT.items, intro = WEBSITE_COPY.contact_intro.text }) {
  const [formState, setFormState] = useState(INITIAL_FORM_STATE)
  const [sending, setSending] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const submittingRef = useRef(false)
  const selectedService = services.find(({ id }) => id === formState.service) ?? services[0]

  const handleChange = (field) => (e) => {
    setFormState((prev) => ({ ...prev, [field]: e.target.value }))
    if (errorMsg) setErrorMsg('')
    if (successMsg) setSuccessMsg('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submittingRef.current) return

    setErrorMsg('')
    setSuccessMsg('')

    const cleanName = formState.name.trim()
    const cleanEmail = formState.email.trim()
    const cleanPhone = formState.phone.trim()
    const cleanService = selectedService?.title.trim() || 'General enquiry'
    const cleanMessage = formState.message.trim()

    if (cleanName.length < 2 || cleanName.length > 100) {
      setErrorMsg('Please enter your name (2 to 100 characters).')
      return
    }
    if (!EMAIL_PATTERN.test(cleanEmail) || cleanEmail.length > 160) {
      setErrorMsg('Please enter a valid email address.')
      return
    }
    if (cleanPhone && (cleanPhone.length > 30 || !PHONE_PATTERN.test(cleanPhone))) {
      setErrorMsg('Please enter a valid phone number or leave it blank.')
      return
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 3000) {
      setErrorMsg('Please include your enquiry message (10 to 3000 characters).')
      return
    }

    submittingRef.current = true
    setSending(true)

    const result = await submitContactEnquiry({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      service: cleanService,
      message: cleanMessage,
      website: formState.website,
    })

    submittingRef.current = false
    setSending(false)

    if (!result.ok) {
      // Preserve entered form inputs on failure
      setErrorMsg(result.error || 'Unable to send your enquiry. Please try again.')
      return
    }

    // Clear form only after verified delivery from Edge Function
    setFormState(INITIAL_FORM_STATE)
    setSuccessMsg(
      result.data?.message ||
        'Thank you. Your enquiry has been sent to the Vista Technologies team.'
    )
  }

  return (
    <section
      id="contact"
      className="contact-section"
      aria-labelledby="contact-heading"
    >
      <div className="vista-container">
        <div className="contact-grid">
          {/* Left Editorial Column */}
          <motion.div
            className="contact-copy-col"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
          >
            <span className="vista-eyebrow">CONTACT US</span>

            <h2 id="contact-heading" className="vista-section-title contact-heading">
              Let&apos;s Build Something <span className="vista-text-orange">Meaningful.</span>
            </h2>

            <p className="contact-lead">
              {intro}
            </p>

            <div className="contact-highlights">
              <div className="contact-highlight-card">
                <span className="contact-highlight-label">CAPABILITIES</span>
                <p className="contact-highlight-value">
                  Website Development · SEO · Digital Marketing · Social Page Management · Creative Solutions
                </p>
              </div>
              <div className="contact-highlight-card">
                <span className="contact-highlight-label">COLLABORATION</span>
                <p className="contact-highlight-value">
                  Structured scope review, transparent communication, and coordinated team execution.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Form Card */}
          <motion.div
            className="contact-form-col"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EDITORIAL_EASE }}
          >
            <div className="contact-card">
              <form className="contact-form" onSubmit={handleSubmit} noValidate>
                <div className="contact-form__header">
                  <h3 className="contact-form__title">Project Enquiry</h3>
                  <p className="contact-form__subtitle">
                    Tell us what you are building and how Vista Technologies can help.
                  </p>
                </div>

                {/* Hidden bot honeypot */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website">Leave this field blank</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formState.website}
                    onChange={handleChange('website')}
                  />
                </div>

                {successMsg && (
                  <div className="contact-success" role="status" aria-live="polite">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="contact-error" role="alert">
                    <AlertCircle size={17} aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="contact-form__row">
                  <div className="contact-field">
                    <label htmlFor="contact-name" className="contact-label">
                      Name <span className="vista-text-orange">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      className="contact-input"
                      placeholder="Your full name"
                      maxLength={100}
                      value={formState.name}
                      onChange={handleChange('name')}
                      disabled={sending}
                      required
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="contact-email" className="contact-label">
                      Email <span className="vista-text-orange">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      className="contact-input"
                      placeholder="you@company.com"
                      maxLength={160}
                      value={formState.email}
                      onChange={handleChange('email')}
                      disabled={sending}
                      required
                    />
                  </div>
                </div>

                <div className="contact-form__row">
                  <div className="contact-field">
                    <label htmlFor="contact-phone" className="contact-label">
                      Phone Number <span className="contact-optional">(Optional)</span>
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      className="contact-input"
                      placeholder="+91 ..."
                      maxLength={30}
                      value={formState.phone}
                      onChange={handleChange('phone')}
                      disabled={sending}
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="contact-service" className="contact-label">
                      Interested Service
                    </label>
                    <select
                      id="contact-service"
                      className="contact-input"
                      value={selectedService?.id || ''}
                      onChange={handleChange('service')}
                      disabled={sending}
                    >
                      {services.length === 0 && <option value="">General enquiry</option>}
                      {services.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-description" className="contact-label">
                    Project Description <span className="vista-text-orange">*</span>
                  </label>
                  <textarea
                    id="contact-description"
                    rows={4}
                    className="contact-input contact-textarea"
                    placeholder="Outline your website, marketing goals, or digital platform needs..."
                    maxLength={3000}
                    value={formState.message}
                    onChange={handleChange('message')}
                    disabled={sending}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="vista-btn vista-btn--orange contact-submit-btn"
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <span className="contact-spinner" aria-hidden="true" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} aria-hidden="true" />
                      <span>Send Enquiry</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
