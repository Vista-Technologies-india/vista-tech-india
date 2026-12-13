
import React from 'react'
import { FolderGit2 } from 'lucide-react'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import CrmSubmissions from '../components/dashboard/CrmSubmissions'

const EDITOR_NAV_ITEMS = [
  { id: 'submissions', to: '/team/editor', label: 'My submissions', icon: FolderGit2 },
]

export default function EditorDashboardPage() {
  return (
    <DashboardLayout roleLabel="Editor" heading="Editor Workspace" subheading="Vista Technologies CRM"
      navItems={EDITOR_NAV_ITEMS}>
      <CrmSubmissions editor />
    </DashboardLayout>
  )
}
