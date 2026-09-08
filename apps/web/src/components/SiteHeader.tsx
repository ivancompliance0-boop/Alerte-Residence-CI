'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth/context';
import { useLanguage } from '../lib/i18n/context';
import { UserRole } from '@alerte-residence/shared';
import {
  Search,
  CalendarCheck,
  Building2,
  BarChart3,
  LogOut,
  Menu,
  X,
  ChevronDown,
  UserPlus,
  CreditCard,
  HelpCircle,
  Mail,
} from 'lucide-react';
import { cn } from '../lib/utils';

export function SiteHeader() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [createAccountOpen, setCreateAccountOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isHost = user?.role === UserRole.OWNER || user?.role === UserRole.AGENCY_STAFF || user?.role === UserRole.ADMIN;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setCreateAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { href: '/recherche', label: 'Rechercher', icon: Search, highlight: true },
    ...(user ? [{ href: '/mes-reservations', label: 'Mes réservations', icon: CalendarCheck }] : []),
    ...(isHost ? [{ href: '/proprietaire/annonces', label: 'Mes annonces', icon: Building2 }] : []),
    ...(isHost ? [{ href: '/tableau-de-bord', label: 'Tableau de bord', icon: BarChart3 }] : []),
  ];

  const roleLabel = (role?: UserRole) => {
    switch (role) {
      case UserRole.ADMIN:
        return 'Administrateur';
      case UserRole.AGENCY_STAFF:
        return 'Agence / Conciergerie';
      case UserRole.OWNER:
        return 'Propriétaire';
      default:
        return 'Voyageur';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-xl transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div>
            <span className="font-bold text-lg tracking-tight text-brand-700 group-hover:text-brand-600 transition-colors">
              Alerte Résidence
            </span>
            <p className="text-[10px] text-slate-500 hidden sm:block">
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
                    ? 'bg-brand-50 text-brand-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70',
                  link.highlight && !isActive && 'text-brand-600 font-bold',
                )}
              >
                {Icon && <Icon className="w-4 h-4" />}
                {link.label}
              </Link>
            );
          })}

          {/* Menu déroulant */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all',
                menuOpen ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70',
              )}
            >
              Menu
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', menuOpen && 'rotate-180')} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 animate-fade-in">
                {!user && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setCreateAccountOpen((v) => !v)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left hover:bg-brand-50 transition-colors"
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <UserPlus className="w-4 h-4 text-brand-600" />
                        Créer un compte
                      </span>
                      <ChevronDown className={cn('w-3.5 h-3.5 text-slate-400 transition-transform', createAccountOpen && 'rotate-180')} />
                    </button>
                    {createAccountOpen && (
                      <div className="ml-4 pl-3 border-l-2 border-brand-100 flex flex-col gap-0.5 my-1">
                        <Link
                          href="/inscription?type=client"
                          onClick={() => setMenuOpen(false)}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                        >
                          Compte client (voyageur / résident temporaire)
                        </Link>
                        <Link
                          href="/inscription?type=proprietaire"
                          onClick={() => setMenuOpen(false)}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                        >
                          Compte propriétaire
                        </Link>
                        <Link
                          href="/inscription?type=agence"
                          onClick={() => setMenuOpen(false)}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                        >
                          Compte agence
                        </Link>
                      </div>
                    )}
                    <div className="h-px bg-slate-100 my-1" />
                  </div>
                )}

                <Link
                  href="/abonnement"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 hover:bg-brand-50 transition-colors"
                >
                  <CreditCard className="w-4 h-4 text-brand-600" />
                  Espace Pro
                </Link>
                <Link
                  href="/questions-frequentes"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 hover:bg-brand-50 transition-colors"
                >
                  <HelpCircle className="w-4 h-4 text-brand-600" />
                  Questions fréquentes
                </Link>
                <Link
                  href="/nous-contacter"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-slate-800 hover:bg-brand-50 transition-colors"
                >
                  <Mail className="w-4 h-4 text-brand-600" />
                  Nous contacter
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Right Actions & User Account */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            title={language === 'fr' ? 'Switch to English' : 'Passer en français'}
            className="hidden sm:flex items-center justify-center w-9 h-8 rounded-lg text-xs font-extrabold text-slate-500 hover:text-brand-700 hover:bg-slate-100 transition-colors"
          >
            {language === 'fr' ? 'EN' : 'FR'}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden lg:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-800 truncate max-w-[140px]">
                  {user.fullName}
                </span>
                <span className="text-[10px] text-slate-500 capitalize">{roleLabel(user.role)}</span>
              </div>

              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-800 font-bold text-xs flex items-center justify-center border border-brand-300">
                {user.fullName.charAt(0).toUpperCase()}
              </div>

              <button
                onClick={logout}
                title="Se déconnecter"
                className="p-1.5 rounded-lg text-slate-400 hover:text-coast-600 hover:bg-coast-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/connexion"
                className="inline-flex px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Connexion
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 animate-fade-in">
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
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                {Icon && <Icon className="w-4 h-4 text-brand-600" />}
                {link.label}
              </Link>
            );
          })}

          <div className="h-px bg-slate-100 my-2" />

          {!user && (
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Créer un compte</p>
              <Link href="/inscription?type=client" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
                Compte client (voyageur / résident temporaire)
              </Link>
              <Link href="/inscription?type=proprietaire" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
                Compte propriétaire
              </Link>
              <Link href="/inscription?type=agence" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
                Compte agence
              </Link>
              <div className="h-px bg-slate-100 my-2" />
            </div>
          )}

          <Link href="/abonnement" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <CreditCard className="w-4 h-4 text-brand-600" /> Espace Pro
          </Link>
          <Link href="/questions-frequentes" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <HelpCircle className="w-4 h-4 text-brand-600" /> Questions fréquentes
          </Link>
          <Link href="/nous-contacter" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <Mail className="w-4 h-4 text-brand-600" /> Nous contacter
          </Link>

          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 w-full text-left"
          >
            {language === 'fr' ? 'English' : 'Français'}
          </button>

          {!user && (
            <div className="pt-3 border-t border-slate-200 grid grid-cols-1 gap-2">
              <Link
                href="/connexion"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700"
              >
                Connexion
              </Link>
            </div>
          )}

          {user && (
            <button
              onClick={() => {
                logout();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-coast-600 hover:bg-coast-50 w-full text-left"
            >
              <LogOut className="w-4 h-4" /> Se déconnecter
            </button>
          )}
        </div>
      )}
    </header>
  );
}
