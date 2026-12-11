'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import {
  AddressBook, ArrowSquareOut, ChartLine, DotsThreeOutline, FileText, Gear, House,
  Images, List, MagnifyingGlass, Quotes, SignOut, TextAa, Tray, Wrench, X,
} from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'
import NousLogo from './NousLogo'
import CommandSearch from './CommandSearch'
import { QuickCreate } from './QuickCreate'
import { SITE_URL, UIProvider } from './ui'
import './shell.css'

export type NavItem = { href: string; label: string; icon: React.ElementType; hint: string }

const GROUPS: { label: string | null; items: NavItem[] }[] = [
  { label: null, items: [
    { href: '/dashboard', label: 'Today', icon: House, hint: 'What needs you now' },
  ] },
  { label: 'Business', items: [
    { href: '/dashboard/contacts',  label: 'Leads',     icon: Tray,        hint: 'Briefs from the website' },
    { href: '/dashboard/clients',   label: 'Clients',   icon: AddressBook, hint: 'Clients, projects, partners' },
    { href: '/dashboard/documents', label: 'Documents', icon: FileText,    hint: 'Quotes and invoices' },
  ] },
  { label: 'Website', items: [
    { href: '/dashboard/content',      label: 'Page text',    icon: TextAa,  hint: 'Homepage and contact copy' },
    { href: '/dashboard/services',     label: 'Services',     icon: Wrench,  hint: 'What we offer' },
    { href: '/dashboard/projects',     label: 'Work',         icon: Images,  hint: 'Portfolio and case studies' },
    { href: '/dashboard/testimonials', label: 'Testimonials', icon: Quotes,  hint: 'Client quotes' },
  ] },
  { label: null, items: [
    { href: '/dashboard/analytics', label: 'Insights', icon: ChartLine, hint: 'Visitors, briefs, money' },
    { href: '/dashboard/settings',  label: 'Settings', icon: Gear,      hint: 'Company, contact, footer' },
  ] },
]

const ALL = GROUPS.flatMap(g => g.items)
const MOBILE = ['/dashboard', '/dashboard/contacts', '/dashboard/documents', '/dashboard/clients']

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [signing, setSigning] = useState(false)
  const [newLeads, setNewLeads] = useState(0)

  const isActive = (href: string) => href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href)
  const current = ALL.find(n => isActive(n.href))

  // Close the mobile menu after navigating, and refresh the new-lead badge.
  useEffect(() => {
    setMenuOpen(false)
    supabase.from('contacts').select('id', { count: 'exact', head: true }).eq('status', 'new')
      .then(({ count }) => setNewLeads(count ?? 0))
  }, [pathname])

  // Ctrl/Cmd + K opens search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(o => !o) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const signOut = useCallback(async () => {
    setSigning(true)
    await supabase.auth.signOut()
    window.location.href = '/login'
  }, [])

  const nav = (withNew: boolean) => (
    <>
      <a href="/dashboard" className="sh-logo" aria-label="Nous admin home">
        <NousLogo size={96} />
        <span>Admin</span>
      </a>
      <button type="button" className="sh-search-btn" onClick={() => setSearchOpen(true)}>
        <MagnifyingGlass size={16} aria-hidden="true" />
        <span>Search</span>
        <kbd>⌘K</kbd>
      </button>
      {withNew && <QuickCreate />}
      <nav className="sh-nav" aria-label="Main">
        {GROUPS.map((g, gi) => (
          <div key={gi} className="sh-group">
            {g.label && <p className="sh-group__label">{g.label}</p>}
            {g.items.map(item => {
              const active = isActive(item.href)
              const Icon = item.icon
              return (
                <a key={item.href} href={item.href} className="sh-link" aria-current={active ? 'page' : undefined} title={item.hint}>
                  <Icon size={19} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.href === '/dashboard/contacts' && newLeads > 0 && (
                    <span className="sh-count"><span className="sr-only">New: </span>{newLeads}</span>
                  )}
                </a>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="sh-foot">
        <a href={SITE_URL} target="_blank" rel="noreferrer" className="sh-link">
          <ArrowSquareOut size={19} aria-hidden="true" /><span>View website</span>
        </a>
        <button type="button" onClick={signOut} disabled={signing} className="sh-link">
          <SignOut size={19} aria-hidden="true" /><span>{signing ? 'Signing out…' : 'Sign out'}</span>
        </button>
      </div>
    </>
  )

  return (
    <UIProvider>
      <div className="sh">
        <aside className="sh-side">{nav(true)}</aside>

        {menuOpen && <div className="sh-scrim" onClick={() => setMenuOpen(false)} />}
        <aside className="sh-drawer" data-open={menuOpen} inert={!menuOpen}>
          <button type="button" className="sh-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
          {nav(false)}
        </aside>

        <div className="sh-main">
          <header className="sh-top">
            <button type="button" className="sh-burger" onClick={() => setMenuOpen(true)} aria-label="Open menu"><List size={22} /></button>
            <span className="sh-top__title">{current?.label ?? 'Admin'}</span>
            <QuickCreate compact />
            <button type="button" className="sh-icon" onClick={() => setSearchOpen(true)} aria-label="Search"><MagnifyingGlass size={20} /></button>
          </header>
          <main className="sh-content">{children}</main>
        </div>

        <nav className="sh-tabbar" aria-label="Quick">
          {MOBILE.map(href => {
            const item = ALL.find(i => i.href === href)!
            const active = isActive(href)
            const Icon = item.icon
            return (
              <a key={href} href={href} className="sh-tab" aria-current={active ? 'page' : undefined}>
                <span className="sh-tab__icon">
                  <Icon size={22} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                  {href === '/dashboard/contacts' && newLeads > 0 && <span className="sh-dot">{newLeads}</span>}
                </span>
                <span>{item.label}</span>
              </a>
            )
          })}
          <button type="button" className="sh-tab" onClick={() => setMenuOpen(true)}>
            <span className="sh-tab__icon"><DotsThreeOutline size={22} aria-hidden="true" /></span>
            <span>More</span>
          </button>
        </nav>

        <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} pages={ALL} />
      </div>
    </UIProvider>
  )
}
