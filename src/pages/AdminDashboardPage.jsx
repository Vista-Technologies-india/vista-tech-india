
import React from 'react'
import { Navigate, useParams } from 'react-router-dom'
import {
  ClipboardCheck, FileText, FolderKanban, Inbox, Layers, LayoutDashboard, Settings, Users,
} from 'lucide-react'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import AdminOverview from '../components/dashboard/AdminOverview'
import CrmEnquiries from '../components/dashboard/CrmEnquiries'
import CrmProjects from '../components/dashboard/CrmProjects'
import CrmSettings from '../components/dashboard/CrmSettings'
import CrmSubmissions from '../components/dashboard/CrmSubmissions'
import { CrmContent, CrmServices } from '../components/dashboard/CrmWebsite'
import TeamManagementPanel from '../components/dashboard/TeamManagementPanel'

const ADMIN_NAV_ITEMS = [
  { id: 'overview', to: '/dashboard', label: 'Overview', icon: LayoutDashboard, Component: AdminOverview },
  { id: 'enquiries', to: '/dashboard/enquiries', label: 'Enquiries', icon: Inbox, Component: CrmEnquiries },
  { id: 'projects', to: '/dashboard/projects', label: 'Projects', icon: FolderKanban, Component: CrmProjects },
  { id: 'submissions', to: '/dashboard/submissions', label: 'Submissions', icon: ClipboardCheck, Component: CrmSubmissions },
  { id: 'services', to: '/dashboard/services', label: 'Services', icon: Layers, Component: CrmServices },
  { id: 'content', to: '/dashboard/content', label: 'Website Content', icon: FileText, Component: CrmContent },
  { id: 'team', to: '/dashboard/team', label: 'Team', icon: Users, Component: TeamManagementPanel },
  { id: 'settings', to: '/dashboard/settings', label: 'Settings', icon: Settings, Component: CrmSettings },
]

export default function AdminDashboardPage() {
  const { '*': section } = useParams()
  const path = section ? '/dashboard/' + section.replace(/\/+$/, '') : '/dashboard'
  const current = ADMIN_NAV_ITEMS.find(({ to }) => to === path)

  if (!current) return <Navigate to="/dashboard" replace />

  const { Component } = current
  return (
    <DashboardLayout roleLabel="Admin" heading={current.label} subheading="Vista Technologies CRM" navItems={ADMIN_NAV_ITEMS}>
      <Component />
    </DashboardLayout>
  )
}
