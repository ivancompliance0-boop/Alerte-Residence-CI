'use client';

import React from 'react';
import Link from 'next/link';
import {
  BarChart3,
  CalendarCheck,
  ChevronRight,
  FileBarChart,
  FileText,
  Languages,
  LifeBuoy,
  Lock,
  LogOut,
  Mail,
  PhoneCall,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { UserRole } from '@alerte-residence/shared';
import { useAuth } from '../../lib/auth/context';
import { useLanguage } from '../../lib/i18n/context';
import { ACCOUNT_TYPES, AccountTypeLink, LanguageSwitch, roleLabel } from '../../components/SiteHeader';
import { EMERGENCY_NUMBERS } from '../../components/SiteFooter';

interface Row {
  href: string;
  label: string;
  icon: LucideIcon;
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      {title && <h2 className="px-1 !font-sans text-[13px] font-medium text-slate-500 tracking-normal">{title}</h2>}
      <div className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">{children}</div>
    </section>
  );
}

function RowLink({ href, label, icon: Icon }: Row) {
  return (
    <Link href={href} className="flex items-center gap-3.5 px-4 py-3.5 text-[15px] text-slate-800 active:bg-sand-100 hover:bg-sand-50 transition-colors">
      <Icon className="w-5 h-5 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="flex-1 min-w-0 truncate">{label}</span>
      <ChevronRight className="w-4 h-4 text-slate-300" aria-hidden />
    </Link>
  );
}

/**
 * Onglet « Compte » : tout ce qui n'est pas dans la barre d'onglets se trouve ici,
 * une seule fois (profil, espace hôte, aide, langue, informations légales).
 */
export default function ComptePage() {
  const { user, logout, isLoading } = useAuth();
  const { language, setLanguage } = useLanguage();

  const isHost = user?.role === UserRole.OWNER || user?.role === UserRole.AGENCY_STAFF;
  const isAgency = user?.role === UserRole.AGENCY_STAFF;

  // Les destinations déjà présentes dans la barre du bas ne sont pas répétées ici
  const activity: Row[] = isHost
    ? [
        { href: '/mes-reservations', label: 'Mes séjours', icon: CalendarCheck },
        { href: '/tableau-de-bord', label: 'Tableau de bord', icon: BarChart3 },
        { href: '/proprietaire/rapports', label: 'Rapports de suivi', icon: FileBarChart },
        ...(isAgency ? [{ href: '/proprietaire/equipe', label: 'Équipe', icon: UsersRound }] : []),
      ]
    : [];

  const help: Row[] = [
    { href: '/questions-frequentes', label: 'Questions fréquentes', icon: LifeBuoy },
    { href: '/nous-contacter', label: 'Nous contacter', icon: Mail },
  ];

  const legal: Row[] = [
    { href: '/cgu', label: 'Conditions d\'utilisation', icon: FileText },
    { href: '/politique-de-confidentialite', label: 'Données personnelles', icon: ShieldCheck },
    { href: '/mentions-legales', label: 'Mentions légales', icon: FileText },
  ];

  if (isLoading && !user) {
    return <div className="max-w-xl mx-auto h-40 rounded-2xl bg-sand-100 animate-pulse" />;
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {user ? (
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-brand-700 text-white text-xl font-medium flex items-center justify-center shrink-0">
            {user.fullName.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight text-slate-900 truncate">{user.fullName}</h1>
            <p className="text-sm text-slate-500 truncate">
              {roleLabel(user.role)} · {user.email}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <h1 className="text-[1.75rem] leading-tight text-slate-900">Compte</h1>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-3">
            <Link href="/connexion" className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
              Se connecter
            </Link>
            <p className="text-[13px] text-slate-500 text-center">Pas encore de compte ?</p>
            <div className="-mx-1">
              {ACCOUNT_TYPES.map((type) => (
                <AccountTypeLink key={type.href} type={type} />
              ))}
            </div>
          </div>
        </div>
      )}

      {activity.length > 0 && (
        <Group title="Mon activité">
          {activity.map((row) => (
            <RowLink key={row.href} {...row} />
          ))}
        </Group>
      )}

      {user && (
        <Group title="Sécurité">
          <RowLink href="/compte/mot-de-passe" label="Modifier mon mot de passe" icon={Lock} />
        </Group>
      )}

      <Group title="Aide">
        {help.map((row) => (
          <RowLink key={row.href} {...row} />
        ))}
        <details className="group">
          <summary className="flex items-center gap-3.5 px-4 py-3.5 text-[15px] text-slate-800 cursor-pointer list-none [&::-webkit-details-marker]:hidden active:bg-sand-100">
            <PhoneCall className="w-5 h-5 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="flex-1">Numéros d&apos;urgence</span>
            <ChevronRight className="w-4 h-4 text-slate-300 transition-transform group-open:rotate-90" aria-hidden />
          </summary>
          <ul className="px-4 pb-4 pl-[3.4rem] space-y-2 text-sm text-slate-600">
            {EMERGENCY_NUMBERS.map((item) => (
              <li key={item.label} className="flex items-baseline justify-between gap-4">
                <span>{item.label}</span>
                <span className="text-slate-900 font-medium tabular-nums">{item.number}</span>
              </li>
            ))}
          </ul>
        </details>
      </Group>

      <Group title="Préférences">
        <div className="flex items-center gap-3.5 px-4 py-3">
          <Languages className="w-5 h-5 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="flex-1 text-[15px] text-slate-800">Langue</span>
          <LanguageSwitch language={language} setLanguage={setLanguage} />
        </div>
      </Group>

      <Group title="Informations">
        {legal.map((row) => (
          <RowLink key={row.href} {...row} />
        ))}
      </Group>

      {user && (
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white border border-slate-200/80 text-[15px] text-coast-600 active:bg-coast-50 hover:bg-coast-50 transition-colors"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} aria-hidden /> Se déconnecter
        </button>
      )}

      <p className="text-center text-xs text-slate-400 pb-2">© {new Date().getFullYear()} Alerte Résidence CI</p>
    </div>
  );
}
