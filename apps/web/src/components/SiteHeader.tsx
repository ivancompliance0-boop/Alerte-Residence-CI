'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth/context';
import { UserRole } from '@alerte-residence/shared';
import {
  ShieldAlert,
  PlusCircle,
  ListFilter,
  BarChart3,
  SlidersHorizontal,
  CreditCard,
  User,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { cn } from '../lib/utils';

export function SiteHeader() {
  const pathname = usePathname();
  const { user, logout, isPremiumOrOrg } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Accueil' },
    { href: '/signaler', label: 'Signaler', icon: PlusCircle, highlight: true },
    { href: '/mes-signalements', label: 'Mes Signalements', icon: ListFilter, authOnly: false },
    ...(user?.role === UserRole.MODERATOR || user?.role === UserRole.ADMIN
      ? [{ href: '/moderation', label: 'Modération', icon: SlidersHorizontal }]
      : []),
    ...(user?.role === UserRole.ORG_MEMBER || user?.role === UserRole.ADMIN || user?.role === UserRole.MODERATOR
      ? [{ href: '/tableau-de-bord', label: 'Tableau de bord', icon: BarChart3 }]
      : []),
    { href: '/abonnement', label: 'Tarifs & Pro', icon: CreditCard },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-brand-400 flex items-center justify-center text-white shadow-glow group-hover:scale-105 transition-transform">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-brand-900 to-brand-700 dark:from-white dark:via-brand-200 dark:to-brand-400 bg-clip-text text-transparent">
                Alerte Résidence
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-brand-100 text-brand-800 dark:bg-brand-950/80 dark:text-brand-300 border border-brand-300 dark:border-brand-800">
                360 CI
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">
              Résidences meublées &amp; gestion locative
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all',
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-900/60',
                  link.highlight && !isActive && 'text-brand-600 dark:text-brand-400 font-bold',
                )}
              >
                {Icon && <Icon className="w-4 h-4" />}
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions & User Account */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden lg:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                  {user.fullName}
                </span>
                <span className="text-[10px] text-slate-500 capitalize">
                  {user.role === UserRole.ADMIN
                    ? 'Administrateur'
                    : user.role === UserRole.MODERATOR
                    ? 'Modérateur'
                    : user.role === UserRole.ORG_MEMBER
                    ? 'Syndic / Pro'
                    : isPremiumOrOrg
                    ? 'Citoyen Premium ⭐'
                    : 'Citoyen / Résident'}
                </span>
              </div>

              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/80 text-brand-800 dark:text-brand-200 font-bold text-xs flex items-center justify-center border border-brand-300 dark:border-brand-700">
                {user.fullName.charAt(0).toUpperCase()}
              </div>

              <button
                onClick={logout}
                title="Se déconnecter"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/connexion"
                className="hidden sm:inline-flex px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-500 text-white shadow-glow transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                S&apos;inscrire
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2 animate-fade-in">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900',
                )}
              >
                {Icon && <Icon className="w-4 h-4 text-brand-600" />}
                {link.label}
              </Link>
            );
          })}

          {!user && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2">
              <Link
                href="/connexion"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2 rounded-xl text-sm font-bold bg-brand-600 text-white shadow-glow"
              >
                Inscription
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
