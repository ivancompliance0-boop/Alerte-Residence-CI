import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const metadata = { title: 'Conditions générales d\'utilisation — Alerte Résidence' };

export default function CguPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Conditions générales d&apos;utilisation</h1>

      <div className="glass-card p-4 flex items-start gap-3 border-ivory-400 bg-ivory-50/60">
        <AlertTriangle className="w-5 h-5 text-ivory-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          Document provisoire — à faire relire et compléter par un professionnel du droit avant publication définitive.
          Les emplacements entre crochets doivent être renseignés avec les informations réelles de l&apos;entreprise.
        </p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-bold text-slate-900">1. Objet</h2>
          <p>
            Les présentes Conditions Générales d&apos;Utilisation (CGU) régissent l&apos;accès et l&apos;utilisation de la
            plateforme Alerte Résidence, éditée par [Raison sociale], immatriculée au Registre du Commerce et du Crédit
            Mobilier (RCCM) sous le numéro [RCCM], dont le siège social est situé à [Adresse], Côte d&apos;Ivoire.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-slate-900">2. Services proposés</h2>
          <p>
            Alerte Résidence met en relation des voyageurs et résidents temporaires avec des propriétaires et agences
            proposant des résidences meublées à la location de courte ou moyenne durée en Côte d&apos;Ivoire. La
            plateforme permet la recherche d&apos;annonces, la réservation en ligne et le paiement sécurisé du séjour.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-slate-900">3. Comptes utilisateurs</h2>
          <p>
            L&apos;utilisation de certaines fonctionnalités nécessite la création d&apos;un compte (voyageur, propriétaire
            ou agence). L&apos;utilisateur s&apos;engage à fournir des informations exactes et à maintenir la
            confidentialité de ses identifiants. Un compte agence doit être accompagné d&apos;un numéro d&apos;agrément
            valide délivré par le Ministère de la Construction et de l&apos;Urbanisme.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-slate-900">4. Réservations et paiements</h2>
          <p>
            Toute réservation est soumise à la disponibilité réelle du bien et devient effective après confirmation du
            paiement via l&apos;un des moyens proposés (Mobile Money ou carte bancaire). Les conditions d&apos;annulation
            applicables sont celles précisées sur chaque annonce.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-slate-900">5. Responsabilités</h2>
          <p>
            Alerte Résidence agit en tant qu&apos;intermédiaire technique entre voyageurs et hôtes. La responsabilité de
            l&apos;exactitude des annonces publiées incombe au propriétaire ou à l&apos;agence qui les a créées.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-slate-900">6. Droit applicable</h2>
          <p>Les présentes CGU sont soumises au droit ivoirien. Tout litige relève de la compétence des juridictions de [Ville].</p>
        </section>

        <p className="text-xs text-slate-400 pt-4 border-t border-slate-100">Dernière mise à jour : [à compléter]</p>
      </div>
    </div>
  );
}
