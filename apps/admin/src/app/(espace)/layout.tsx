'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import clsx from 'clsx';
import { LayoutDashboard, Users, Building2, Star, Mail, LogOut, Loader2 } from 'lucide-react';
import { useAuth } from '../../lib/auth';

const NAV = [
  { href: '/', label: 'Vue d\'ensemble', icon: LayoutDashboard },
  { href: '/utilisateurs', label: 'Utilisateurs', icon: Users },
  { href: '/agences', label: 'Agences', icon: Building2 },
  { href: '/avis', label: 'Modération des avis', icon: Star },
  { href: '/messages', label: 'Messages de contact', icon: Mail },
];

export default function EspaceLayout({ children }: { children: React.ReactNode }) {
  const { operator, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !operator) router.replace('/connexion');
  }, [isLoading, operator, router]);

  if (isLoading || !operator) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="md:w-60 md:min-h-screen bg-brand-900 text-brand-100 flex md:flex-col">
        <div className="hidden md:block px-5 py-5 border-b border-white/10">
          <p className="text-sm font-extrabold text-white">Alerte Résidence</p>
          <p className="text-[11px] text-brand-300">Administration</p>
        </div>
        <nav className="flex md:flex-col gap-1 p-2 md:p-3 overflow-x-auto flex-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors',
                  active ? 'bg-white/15 text-white' : 'hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-2 md:p-3 md:border-t border-white/10 flex md:flex-col items-center md:items-stretch gap-2">
          <p className="hidden md:block text-[11px] text-brand-300 truncate px-1">{operator.email}</p>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace('/connexion');
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-white/10 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </button>
        </div>
      </aside>
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">{children}</main>
    </div>
  );
}
