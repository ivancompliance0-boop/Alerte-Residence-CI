import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const metadata = { title: 'Politique de gestion des données personnelles — Alerte Résidence' };

export default function PolitiqueConfidentialitePage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Politique de gestion des données personnelles</h1>

      <div className="glass-card p-4 flex items-start gap-3 border-ivory-400 bg-ivory-50/60">
        <AlertTriangle className="w-5 h-5 text-ivory-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          Document provisoire — à faire relire et compléter par un professionnel du droit avant publication définitive,
          notamment au regard de la loi ivoirienne relative à la protection des données à caractère personnel.
        </p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">1. Responsable du traitement</h2>
          <p>[Raison sociale], [Adresse], Côte d&apos;Ivoire — contact données personnelles : [Contact DPO].</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">2. Données collectées</h2>
          <p>
            Nom, adresse email, numéro de téléphone, commune de résidence, informations de réservation, et, pour un
            compte agence, le numéro d&apos;agrément professionnel. Lorsqu&apos;un voyageur envoie une demande de
            réservation, son nom, son téléphone et son e-mail sont communiqués à l&apos;hôte du bien, et les coordonnées
            de l&apos;hôte lui sont communiquées, afin qu&apos;ils puissent se contacter. Le séjour se règle directement
            entre eux. Pour les abonnements et mises en avant, aucune donnée de paiement (numéro de carte, code Mobile
            Money) n&apos;est stockée par Alerte Résidence : les transactions sont traitées directement par la passerelle
            de paiement partenaire.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">3. Finalités du traitement</h2>
          <p>
            Gestion des comptes, mise en relation entre voyageurs et hôtes, traitement des demandes de réservation, paiement des abonnements,
            messagerie liée à une réservation, et amélioration du service.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">4. Conservation</h2>
          <p>
            Les données sont conservées pendant la durée nécessaire aux finalités mentionnées ci-dessus, et au minimum
            pendant la durée légale de conservation des documents commerciaux.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg sm:text-xl text-slate-900">5. Droits des personnes concernées</h2>
          <p>
            Conformément à la réglementation applicable, toute personne dispose d&apos;un droit d&apos;accès, de
            rectification et de suppression de ses données. Ces droits peuvent être exercés via le formulaire{' '}
            <a href="/nous-contacter" className="font-semibold text-brand-600 hover:underline">
              Nous contacter
            </a>
            .
          </p>
        </section>

        <p className="text-xs text-slate-400 pt-4 border-t border-slate-100">Dernière mise à jour : [à compléter]</p>
      </div>
    </div>
  );
}
