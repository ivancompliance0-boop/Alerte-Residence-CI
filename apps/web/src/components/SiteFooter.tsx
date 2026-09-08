import React from 'react';
import Link from 'next/link';
import { ShieldAlert, PhoneCall, CheckCircle } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 text-slate-600 dark:text-slate-400 text-xs py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                Alerte Résidence
              </span>
            </div>
            <p className="leading-relaxed">
              Trouvez, comparez et réservez en toute confiance votre séjour idéal en Côte d&apos;Ivoire. Marketplace &amp; solution SaaS pour propriétaires et gestionnaires.
            </p>
            <p className="text-[11px] text-brand-600 dark:text-brand-400 font-semibold flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Disponibilité vérifiée &amp; paiement sécurisé.
            </p>
          </div>

          {/* Col 2: Numéros d'urgence Côte d'Ivoire */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-brand-600" />
              Urgences Côte d&apos;Ivoire
            </h3>
            <ul className="space-y-1.5 text-[11px]">
              <li className="flex justify-between">
                <span>SODECI (Dépannage Eau) :</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono">175</strong>
              </li>
              <li className="flex justify-between">
                <span>CIE (Dépannage Électricité) :</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono">179</strong>
              </li>
              <li className="flex justify-between">
                <span>Sapeurs-Pompiers Militaires :</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono">180</strong>
              </li>
              <li className="flex justify-between">
                <span>Police Secours :</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono">170 / 111</strong>
              </li>
              <li className="flex justify-between">
                <span>SAMU Abidjan :</span>
                <strong className="text-slate-800 dark:text-slate-200 font-mono">185</strong>
              </li>
            </ul>
          </div>

          {/* Col 3: Navigation rapide */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
              Services & Navigation
            </h3>
            <ul className="space-y-1.5">
              <li>
                <Link href="/recherche" className="hover:text-brand-600 transition-colors">
                  Rechercher une résidence
                </Link>
              </li>
              <li>
                <Link href="/mes-reservations" className="hover:text-brand-600 transition-colors">
                  Suivi de mes réservations
                </Link>
              </li>
              <li>
                <Link href="/proprietaire/annonces" className="hover:text-brand-600 transition-colors">
                  Espace Propriétaires &amp; Agences
                </Link>
              </li>
              <li>
                <Link href="/abonnement" className="hover:text-brand-600 transition-colors">
                  Tarifs &amp; Abonnements
                </Link>
              </li>
            </ul>
          </div>

        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
          <p>© {new Date().getFullYear()} Alerte Résidence CI. Tous droits réservés. SHK.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <Link href="/cgu" className="hover:text-brand-600 transition-colors">
              Conditions générales d&apos;utilisation
            </Link>
            <Link href="/politique-de-confidentialite" className="hover:text-brand-600 transition-colors">
              Politique de gestion des données personnelles
            </Link>
            <Link href="/mentions-legales" className="hover:text-brand-600 transition-colors">
              Mentions légales
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
