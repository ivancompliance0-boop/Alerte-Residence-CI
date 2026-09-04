import React from 'react';
import Link from 'next/link';
import { ShieldAlert, PhoneCall, HeartHandshake, CheckCircle } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 text-slate-600 dark:text-slate-400 text-xs py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                Alerte Résidence 360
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
                <Link href="/signaler" className="hover:text-brand-600 transition-colors">
                  Déposer un signalement
                </Link>
              </li>
              <li>
                <Link href="/mes-signalements" className="hover:text-brand-600 transition-colors">
                  Suivi de mes alertes
                </Link>
              </li>
              <li>
                <Link href="/tableau-de-bord" className="hover:text-brand-600 transition-colors">
                  Espace Syndics &amp; Entreprises
                </Link>
              </li>
              <li>
                <Link href="/abonnement" className="hover:text-brand-600 transition-colors">
                  Tarifs &amp; Abonnements
                </Link>
              </li>
              <li>
                <Link href="/hors-ligne" className="hover:text-brand-600 transition-colors">
                  Mode hors-ligne (PWA)
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Moyens de paiement & Sécurité */}
          <div className="space-y-2.5">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5 text-brand-600" />
              Paiements Sécurisés UEMOA
            </h3>
            <p className="text-[11px] leading-relaxed">
              Souscription immédiate via les passerelles agréées en Côte d&apos;Ivoire :
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">Wave CI</span>
              <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 text-[10px] font-bold">Orange Money</span>
              <span className="px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 text-[10px] font-bold">MTN MoMo</span>
              <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold">Moov Money</span>
              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-bold">Visa / Mastercard</span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <p>© {new Date().getFullYear()} Alerte Résidence CI. Tous droits réservés. République de Côte d&apos;Ivoire.</p>
          <p className="text-slate-400">
            Conforme RGPD &amp; Protection des données à caractère personnel.
          </p>
        </div>
      </div>
    </footer>
  );
}
