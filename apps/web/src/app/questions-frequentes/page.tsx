'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HelpCircle, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

const FAQS = [
  {
    question: 'Quel est le rôle de la plateforme Alerte Résidence ?',
    answer:
      'Alerte Résidence est une marketplace qui met en relation des voyageurs et résidents temporaires avec des propriétaires et agences proposant des studios, appartements et villas meublés en Côte d\'Ivoire. La plateforme vérifie la disponibilité des annonces, sécurise le paiement du séjour et permet aux propriétaires de gérer leurs annonces et réservations depuis un espace dédié.',
  },
  {
    question: 'En quoi consiste le compte propriétaire et Agence ?',
    answer:
      'Les comptes Propriétaire et Agence permettent tous les deux de publier des annonces, recevoir et gérer des réservations, et encaisser les paiements par Mobile Money. Ils disposent exactement des mêmes fonctionnalités. La seule différence est administrative : la création d\'un compte Agence demande un numéro d\'agrément délivré par le Ministère de la Construction et de l\'Urbanisme, et une agence peut ajouter des membres d\'équipe (à partir de la formule Pro Argent) pour gérer les biens de plusieurs propriétaires tiers.',
  },
  {
    question: 'Comment obtenir un score de confiance ?',
    answer:
      'Chaque annonce dispose d\'un Score de Confiance qui reflète la fiabilité du propriétaire : disponibilité réellement à jour, réactivité dans la gestion des réservations, et absence d\'annulations abusives côté hôte. Ce score évolue avec l\'activité du compte au fil du temps.',
  },
  {
    question: 'Comment signaler un problème ?',
    answer:
      'Pour toute question, difficulté avec une réservation ou un compte, utilisez le formulaire "Nous contacter" — notre équipe support vous répond dans les meilleurs délais. Pour un échange direct avec le propriétaire d\'un bien réservé, la messagerie intégrée à votre réservation est également disponible.',
  },
];

export default function QuestionsFrequentesPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center text-white mx-auto shadow-glow">
          <HelpCircle className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Questions fréquentes</h1>
        <p className="text-xs text-slate-500">
          Vous ne trouvez pas de réponse ?{' '}
          <Link href="/nous-contacter" className="font-bold text-brand-600 hover:underline">
            Contactez-nous
          </Link>
        </p>
      </div>

      <div className="glass-panel divide-y divide-slate-100">
        {FAQS.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div key={i}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="text-sm font-bold text-slate-900">{faq.question}</span>
                <ChevronDown className={cn('w-4 h-4 text-brand-600 shrink-0 transition-transform', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 -mt-1">
                  <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
