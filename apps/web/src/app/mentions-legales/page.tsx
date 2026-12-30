import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const metadata = { title: 'Mentions légales — Alerte Résidence' };

export default function MentionsLegalesPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Mentions légales</h1>

      <div className="glass-card p-4 flex items-start gap-3 border-ivory-400 bg-ivory-50/60">
        <AlertTriangle className="w-5 h-5 text-ivory-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          Document provisoire — à compléter avec les informations réelles d&apos;immatriculation de l&apos;entreprise
          avant publication définitive.
        </p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">Éditeur du site</h2>
          <ul className="space-y-1">
            <li>Raison sociale : [Raison sociale]</li>
            <li>Forme juridique : [Forme juridique]</li>
            <li>RCCM : [Numéro RCCM]</li>
            <li>Siège social : [Adresse], Côte d&apos;Ivoire</li>
            <li>Email : [Email de contact]</li>
            <li>Directeur de la publication : [Nom]</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">Hébergement</h2>
          <p>
            Application hébergée par Vercel Inc. (frontend) et Render Services Inc. (API), base de données hébergée par
            Supabase Inc.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">Propriété intellectuelle</h2>
          <p>
            L&apos;ensemble des contenus présents sur Alerte Résidence (textes, logo, interface) est protégé par le droit
            de la propriété intellectuelle. Toute reproduction non autorisée est interdite.
          </p>
        </section>

        <p className="text-xs text-slate-400 pt-4 border-t border-slate-100">© {new Date().getFullYear()} Alerte Résidence CI. Tous droits réservés. SHK.</p>
      </div>
    </div>
  );
}
