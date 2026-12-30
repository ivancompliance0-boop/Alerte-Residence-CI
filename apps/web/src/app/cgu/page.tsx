import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const metadata = { title: 'Conditions générales d\'utilisation — Alerte Résidence' };

export default function CguPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Conditions générales d&apos;utilisation</h1>

      <div className="glass-card p-4 flex items-start gap-3 border-ivory-400 bg-ivory-50/60">
        <AlertTriangle className="w-5 h-5 text-ivory-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          Document provisoire — à faire relire et compléter par un professionnel du droit avant publication définitive.
          Les emplacements entre crochets doivent être renseignés avec les informations réelles de l&apos;entreprise.
        </p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">1. Objet</h2>
          <p>
            Les présentes Conditions Générales d&apos;Utilisation (CGU) régissent l&apos;accès et l&apos;utilisation de la
            plateforme Alerte Résidence, éditée par [Raison sociale], immatriculée au Registre du Commerce et du Crédit
            Mobilier (RCCM) sous le numéro [RCCM], dont le siège social est situé à [Adresse], Côte d&apos;Ivoire.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">2. Services proposés</h2>
          <p>
            Alerte Résidence met en relation des voyageurs et résidents temporaires avec des propriétaires et agences
            proposant des résidences meublées à la location de courte ou moyenne durée en Côte d&apos;Ivoire. La
            plateforme permet la recherche d&apos;annonces, l&apos;envoi de demandes de réservation et la mise en relation
            directe entre le voyageur et l&apos;hôte. Alerte Résidence n&apos;encaisse pas le prix des séjours.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">3. Comptes utilisateurs</h2>
          <p>
            L&apos;utilisation de certaines fonctionnalités nécessite la création d&apos;un compte (voyageur, propriétaire
            ou agence). L&apos;utilisateur s&apos;engage à fournir des informations exactes et à maintenir la
            confidentialité de ses identifiants. Un compte agence doit être accompagné d&apos;un numéro d&apos;agrément
            valide délivré par le Ministère de la Construction et de l&apos;Urbanisme.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">4. Réservations et paiements</h2>
          <p>
            Toute réservation prend la forme d&apos;une demande adressée à l&apos;hôte, soumise à la disponibilité réelle
            du bien. Elle devient effective lorsque l&apos;hôte l&apos;accepte. En envoyant une demande, le voyageur accepte
            que ses coordonnées (nom, téléphone, e-mail) soient communiquées à l&apos;hôte, et reçoit celles de l&apos;hôte.
            Le prix du séjour, affiché à titre indicatif, se règle directement entre le voyageur et l&apos;hôte, selon les
            modalités dont ils conviennent ; Alerte Résidence n&apos;intervient pas dans ce paiement. Les abonnements et
            mises en avant souscrits par les propriétaires et agences se paient en ligne (Mobile Money ou carte bancaire).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">5. Responsabilités</h2>
          <p>
            Alerte Résidence agit en tant qu&apos;intermédiaire technique entre voyageurs et hôtes. La responsabilité de
            l&apos;exactitude des annonces publiées incombe au propriétaire ou à l&apos;agence qui les a créées.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">6. Droit applicable</h2>
          <p>Les présentes CGU sont soumises au droit ivoirien. Tout litige relève de la compétence des juridictions de [Ville].</p>
        </section>

        <p className="text-xs text-slate-400 pt-4 border-t border-slate-100">Dernière mise à jour : [à compléter]</p>
      </div>
    </div>
  );
}
