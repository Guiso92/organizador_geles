'use client'

import { useEffect, useRef } from 'react'
import { PageFooter } from '@/components/layout/page-footer'
import { PageHeading } from '@/components/layout/page-heading'
import { Sidebar } from '@/components/layout/sidebar'
import { TabNav } from '@/components/layout/tab-nav'
import { Topbar } from '@/components/layout/topbar'
import type { TabId } from '@/lib/types'

type AppShellProps = {
  activeTab: TabId
  sampleCount: number
  onNavigate: (tab: TabId) => void
  children: React.ReactNode
}

export function AppShell({ activeTab, sampleCount, onNavigate, children }: AppShellProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [activeTab])

  return (
    <div className="app-shell">
      <Sidebar activeTab={activeTab} sampleCount={sampleCount} onNavigate={onNavigate} />
      <main className="main-area" id="inicio">
        <Topbar />
        <div className="page-head">
          <div className="page-wrap">
            <PageHeading />
            <TabNav activeTab={activeTab} onChange={onNavigate} />
          </div>
        </div>
        <div className="page-scroll" ref={scrollRef}>
          <div className="page-wrap">
            {children}
            <PageFooter />
          </div>
        </div>
      </main>
    </div>
  )
}
