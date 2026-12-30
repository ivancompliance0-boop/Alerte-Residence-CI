'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import {
  Building2,
  CalendarCheck,
  ChevronRight,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Star,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { TodoProvider, useTodo, type TodoCounts } from '../../lib/todo';
import { Avatar } from '../../components/ui';
import { Sheet } from '../../components/Sheet';

interface NavItem {
  href: string;
  label: string;
  /** Libellé court de la barre d'onglets du téléphone. */
  short?: string;
  icon: LucideIcon;
  badge?: keyof TodoCounts;
}

const OVERVIEW: NavItem = { href: '/', label: "Vue d'ensemble", short: 'Accueil', icon: LayoutDashboard };
const USERS: NavItem = { href: '/utilisateurs', label: 'Utilisateurs', short: 'Comptes', icon: Users };
const AGENCIES: NavItem = { href: '/agences', label: 'Agences', icon: Building2 };
const LISTINGS: NavItem = { href: '/annonces', label: 'Annonces', icon: Home };
const BOOKINGS: NavItem = { href: '/reservations', label: 'Réservations', icon: CalendarCheck };
const PAYMENTS: NavItem = { href: '/paiements', label: 'Paiements', icon: Wallet };
const RATINGS: NavItem = { href: '/avis', label: 'Avis à valider', short: 'Avis', icon: Star, badge: 'pendingRatings' };
const MESSAGES: NavItem = { href: '/messages', label: 'Messages', icon: Mail, badge: 'unhandledMessages' };

/** Ordinateur : tout le menu, rangé par thème, dans la colonne de gauche. */
const SIDEBAR: { title?: string; items: NavItem[] }[] = [
  { items: [OVERVIEW] },
  { title: 'Communauté', items: [USERS, AGENCIES] },
  { title: 'Activité', items: [LISTINGS, BOOKINGS, PAYMENTS] },
  { title: 'À traiter', items: [RATINGS, MESSAGES] },
];

/** Téléphone : quatre onglets en bas, le reste une seule fois derrière « Plus ». */
const TABS: NavItem[] = [OVERVIEW, USERS, LISTINGS, RATINGS];
const MORE: NavItem[] = [AGENCIES, BOOKINGS, PAYMENTS, MESSAGES];

const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

function Badge({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={clsx('min-w-[1.25rem] h-5 px-1.5 rounded-full bg-ivory-400 text-slate-900 text-[11px] font-medium tabular-nums flex items-center justify-center', className)}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { operator, logout } = useAuth();
  const { todo } = useTodo();
  const router = useRouter();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => setMoreOpen(false), [pathname]);

  const signOut = () => {
    logout();
    router.replace('/connexion');
  };

  const moreActive = MORE.some((item) => isActive(pathname, item.href));
  const moreBadge = MORE.reduce((sum, item) => sum + (item.badge ? todo[item.badge] : 0), 0);

  return (
    <div className="min-h-screen">
      {/* Ordinateur : colonne de navigation */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white border-r border-slate-200/80">
        <Link href="/" className="block px-6 pt-7 pb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="Alerte Résidence CI" className="h-9 w-auto" />
          <span className="mt-2.5 block text-[11px] tracking-[0.16em] uppercase text-slate-400">Administration</span>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-5" aria-label="Menu principal">
          {SIDEBAR.map((group, i) => (
            <div key={group.title ?? i}>
              {group.title && <p className="px-3 mb-1.5 text-xs text-slate-400">{group.title}</p>}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={clsx(
                          'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors',
                          active ? 'bg-brand-50 text-brand-800 font-medium' : 'text-slate-600 hover:bg-sand-100 hover:text-slate-900',
                        )}
                      >
                        <item.icon className={clsx('w-[18px] h-[18px] shrink-0', active ? 'text-brand-700' : 'text-slate-400')} strokeWidth={1.75} aria-hidden />
                        <span className="flex-1">{item.label}</span>
                        {item.badge && <Badge count={todo[item.badge]} />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-200/80 flex items-center gap-3">
          <Avatar name={operator?.fullName} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-900 truncate">{operator?.fullName}</p>
            <p className="text-xs text-slate-500 truncate">{operator?.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            title="Se déconnecter"
            aria-label="Se déconnecter"
            className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-sand-100 hover:text-slate-900 transition-colors"
          >
            <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </aside>

      {/* Téléphone : bandeau du haut */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-white/95 backdrop-blur border-b border-slate-200/80">
        <Link href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="Alerte Résidence CI" className="h-7 w-auto" />
        </Link>
        <span className="text-[11px] tracking-[0.14em] uppercase text-slate-400">Administration</span>
      </header>

      <main className="lg:pl-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 lg:pt-10 pb-28 lg:pb-14 animate-enter" key={pathname}>
          {children}
        </div>
      </main>

      {/* Téléphone : barre d'onglets, comme dans une application */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200/80 pb-[env(safe-area-inset-bottom)]"
        aria-label="Menu principal"
      >
        <ul className="grid grid-cols-5 h-16">
          {TABS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={clsx('h-full flex flex-col items-center justify-center gap-1 text-[11px]', active ? 'text-brand-700 font-medium' : 'text-slate-500')}
                >
                  <span className="relative">
                    <item.icon className="w-[22px] h-[22px]" strokeWidth={active ? 2 : 1.75} aria-hidden />
                    {item.badge && <Badge count={todo[item.badge]} className="absolute -top-2 -right-3" />}
                  </span>
                  {item.short ?? item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              className={clsx('w-full h-full flex flex-col items-center justify-center gap-1 text-[11px]', moreActive ? 'text-brand-700 font-medium' : 'text-slate-500')}
            >
              <span className="relative">
                <Menu className="w-[22px] h-[22px]" strokeWidth={moreActive ? 2 : 1.75} aria-hidden />
                <Badge count={moreBadge} className="absolute -top-2 -right-3" />
              </span>
              Plus
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Plus">
        <ul className="divide-y divide-slate-100 -mt-1">
          {MORE.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="flex items-center gap-3.5 py-3.5 text-[15px] text-slate-800">
                <span className="w-10 h-10 rounded-xl bg-sand-100 text-brand-700 flex items-center justify-center">
                  <item.icon className="w-5 h-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="flex-1">{item.label}</span>
                {item.badge && <Badge count={todo[item.badge]} />}
                <ChevronRight className="w-4 h-4 text-slate-300" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 p-3.5 rounded-2xl bg-sand-50 border border-sand-200/70 flex items-center gap-3">
          <Avatar name={operator?.fullName} className="bg-white" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-900 truncate">{operator?.fullName}</p>
            <p className="text-xs text-slate-500 truncate">{operator?.email}</p>
          </div>
        </div>
        <button type="button" onClick={signOut} className="btn-secondary w-full mt-3">
          <LogOut className="w-4 h-4" aria-hidden /> Se déconnecter
        </button>
      </Sheet>
    </div>
  );
}

export default function EspaceLayout({ children }: { children: React.ReactNode }) {
  const { operator, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !operator) router.replace('/connexion');
  }, [isLoading, operator, router]);

  if (isLoading || !operator) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <TodoProvider>
      <Shell>{children}</Shell>
    </TodoProvider>
  );
}
