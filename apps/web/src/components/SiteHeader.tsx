'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  Building2,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  CircleUserRound,
  Home,
  KeyRound,
  LifeBuoy,
  LogOut,
  Luggage,
  Mail,
  Plus,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { UserRole } from '@alerte-residence/shared';
import { useAuth } from '../lib/auth/context';
import { useLanguage } from '../lib/i18n/context';
import { cn } from '../lib/utils';

interface NavItem {
  href: string;
  label: string;
  short?: string;
  icon: LucideIcon;
}

export const ACCOUNT_TYPES = [
  { href: '/inscription?type=client', label: 'Voyageur', hint: 'Je cherche un logement', icon: Luggage },
  { href: '/inscription?type=proprietaire', label: 'Propriétaire', hint: 'Je loue mes biens', icon: KeyRound },
  { href: '/inscription?type=agence', label: 'Agence', hint: 'Je gère des biens pour des tiers', icon: Building2 },
];

export const roleLabel = (role?: UserRole) => {
  switch (role) {
    case UserRole.AGENCY_STAFF:
      return 'Agence / Conciergerie';
    case UserRole.OWNER:
      return 'Propriétaire';
    default:
      return 'Voyageur';
  }
};

/** Écrans plein cadre sur téléphone : pas de barre d'onglets, juste un retour. */
const FOCUS_ROUTES = ['/connexion', '/inscription', '/mot-de-passe-oublie', '/reinitialiser-mot-de-passe', '/compte/mot-de-passe', '/abonnement/retour'];

const SEARCH: NavItem = { href: '/recherche', label: 'Rechercher', icon: Search };
const BOOKINGS: NavItem = { href: '/mes-reservations', label: 'Mes réservations', short: 'Réservations', icon: CalendarCheck };
const LISTINGS: NavItem = { href: '/proprietaire/annonces', label: 'Mes annonces', short: 'Annonces', icon: Building2 };
const DASHBOARD: NavItem = { href: '/tableau-de-bord', label: 'Tableau de bord', icon: BarChart3 };
const PRO: NavItem = { href: '/abonnement', label: 'Espace Pro', short: 'Pro', icon: Briefcase };
const HELP: NavItem = { href: '/questions-frequentes', label: 'Aide', icon: LifeBuoy };
const HOME: NavItem = { href: '/', label: 'Accueil', icon: Home };
const CONTACT: NavItem = { href: '/nous-contacter', label: 'Nous contacter', icon: Mail };
const ACCOUNT: NavItem = { href: '/compte', label: 'Compte', icon: CircleUserRound };

/** Ferme un menu quand on clique ailleurs ou qu'on appuie sur Échap. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return ref;
}

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHost = user?.role === UserRole.OWNER || user?.role === UserRole.AGENCY_STAFF;
  const accountRef = useDismiss(accountOpen, () => setAccountOpen(false));

  useEffect(() => {
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  // Onglets de la barre du haut (ordinateur)
  const tabs: NavItem[] = isHost ? [SEARCH, BOOKINGS, LISTINGS, DASHBOARD] : user ? [HOME, SEARCH, BOOKINGS, HELP] : [HOME, SEARCH, PRO, HELP];
  // Liens du menu du compte (ordinateur)
  const secondary: NavItem[] = isHost ? [ACCOUNT, PRO, HELP, CONTACT] : [ACCOUNT, PRO, HELP, CONTACT];

  // Barre du bas (téléphone) : chaque destination n'y figure qu'une fois, le reste est dans « Compte »
  const bottomTabs: NavItem[] = isHost ? [HOME, SEARCH, LISTINGS, PRO, ACCOUNT] : user ? [HOME, SEARCH, BOOKINGS, ACCOUNT] : [HOME, SEARCH, PRO, ACCOUNT];

  const isFocusRoute = FOCUS_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const isRootTab = bottomTabs.some((tab) => tab.href === pathname);
  const showBack = !isRootTab;

  const goBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back();
    else router.push('/');
  };

  const initial = user?.fullName?.trim().charAt(0).toUpperCase() || '';

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b transition-shadow duration-300',
          scrolled ? 'border-slate-200/80 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.18)]' : 'border-transparent',
        )}
      >
        {/* ───── Téléphone : une barre d'application, sans menu ───── */}
        <div className="lg:hidden h-14 px-2 grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
          {showBack ? (
            <button type="button" onClick={goBack} aria-label="Retour" className="w-11 h-11 rounded-full flex items-center justify-center text-slate-700 active:bg-slate-100">
              <ChevronLeft className="w-6 h-6" strokeWidth={1.75} aria-hidden />
            </button>
          ) : (
            <span aria-hidden />
          )}
          <Link href="/" className="justify-self-center" aria-label="Alerte Résidence CI — accueil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="Alerte Résidence CI" className="h-8 w-auto" />
          </Link>
          <span aria-hidden />
        </div>

        {/* ───── Ordinateur ───── */}
        <div className="hidden lg:flex max-w-7xl mx-auto px-8 h-[72px] items-center justify-between gap-4">
          <Link href="/" className="shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600" aria-label="Alerte Résidence CI — accueil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="Alerte Résidence CI" className="h-10 w-auto" />
          </Link>

          <nav aria-label="Navigation principale" className="flex items-center gap-1 p-1 rounded-full bg-sand-100 border border-sand-200/70">
            {tabs.map((tab) => {
              const active = isActive(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-200',
                    active
                      ? 'bg-white text-brand-800 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_4px_10px_-4px_rgba(15,23,42,0.12)]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60',
                  )}
                >
                  <tab.icon className={cn('w-4 h-4', active ? 'text-brand-600' : 'text-slate-400')} strokeWidth={1.75} aria-hidden />
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <LanguageSwitch language={language} setLanguage={setLanguage} />

            {isHost && (
              <Link href="/proprietaire/annonces/nouvelle" className="btn-accent px-4 py-2 text-[13px] rounded-full">
                <Plus className="w-4 h-4" aria-hidden /> Publier
              </Link>
            )}

            <div className="relative" ref={accountRef}>
              {user ? (
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all"
                >
                  <span className="w-8 h-8 rounded-full bg-brand-700 text-white text-xs font-medium flex items-center justify-center">{initial}</span>
                  <span className="text-[13px] font-medium text-slate-800 max-w-[120px] truncate">{user.fullName.split(' ')[0]}</span>
                  <ChevronDown className={cn('w-3.5 h-3.5 text-slate-400 transition-transform', accountOpen && 'rotate-180')} aria-hidden />
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <Link href="/connexion" className="px-3.5 py-2 rounded-full text-[13px] font-medium text-slate-700 hover:bg-slate-100 transition-colors">
                    Connexion
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((v) => !v)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className="btn-primary px-4 py-2 text-[13px] rounded-full"
                  >
                    Créer un compte
                    <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', accountOpen && 'rotate-180')} aria-hidden />
                  </button>
                </div>
              )}

              {accountOpen && (
                <div role="menu" className="absolute right-0 top-[calc(100%+10px)] w-72 bg-white border border-slate-200/80 rounded-2xl shadow-card-hover p-2 animate-fade-in">
                  {user ? (
                    <>
                      <div className="px-3 py-2.5">
                        <p className="text-sm font-medium text-slate-900 truncate">{user.fullName}</p>
                        <p className="text-xs text-slate-500">{roleLabel(user.role)}</p>
                      </div>
                      <div className="h-px bg-slate-100 my-1" />
                      {secondary.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-700 hover:bg-sand-100 hover:text-slate-900 transition-colors"
                        >
                          <item.icon className="w-4 h-4 text-slate-400" strokeWidth={1.75} aria-hidden />
                          {item.href === '/compte' ? 'Mon compte' : item.label}
                        </Link>
                      ))}
                      <div className="h-px bg-slate-100 my-1" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={logout}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-coast-600 hover:bg-coast-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden /> Se déconnecter
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="px-3 pt-2 pb-1.5 text-xs text-slate-500">Quel compte souhaitez-vous créer ?</p>
                      {ACCOUNT_TYPES.map((type) => (
                        <AccountTypeLink key={type.href} type={type} />
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ───── Téléphone : barre d'onglets ───── */}
      {!isFocusRoute && (
        <nav
          aria-label="Navigation principale"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${bottomTabs.length}, minmax(0, 1fr))` }}>
            {bottomTabs.map((tab) => {
              const active = isActive(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className="flex flex-col items-center justify-center gap-1 focus:outline-none active:bg-sand-100/70"
                >
                  <span className={cn('flex items-center justify-center w-14 h-7 rounded-full transition-colors duration-200', active ? 'bg-brand-50 text-brand-700' : 'text-slate-500')}>
                    {tab.href === '/compte' && user ? (
                      <span className={cn('w-6 h-6 rounded-full text-[10px] font-medium flex items-center justify-center', active ? 'bg-brand-700 text-white' : 'bg-slate-200 text-slate-700')}>
                        {initial}
                      </span>
                    ) : (
                      <tab.icon className="w-5 h-5" strokeWidth={active ? 2 : 1.75} aria-hidden />
                    )}
                  </span>
                  <span className={cn('text-[10.5px] leading-none', active ? 'text-brand-800 font-medium' : 'text-slate-500')}>{tab.short || tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}

export function LanguageSwitch({ language, setLanguage }: { language: 'fr' | 'en'; setLanguage: (lang: 'fr' | 'en') => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-slate-200 p-0.5 text-[11px] font-medium" role="group" aria-label="Langue">
      {(['fr', 'en'] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => setLanguage(lang)}
          aria-pressed={language === lang}
          className={cn('px-2.5 py-1 rounded-full uppercase transition-colors', language === lang ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900')}
        >
          {lang}
        </button>
      ))}
    </div>
  );
}

export function AccountTypeLink({ type }: { type: (typeof ACCOUNT_TYPES)[number] }) {
  return (
    <Link href={type.href} role="menuitem" className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-sand-100 transition-colors">
      <span className="w-9 h-9 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
        <type.icon className="w-4 h-4" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">{type.label}</span>
        <span className="block text-xs text-slate-500">{type.hint}</span>
      </span>
    </Link>
  );
}
