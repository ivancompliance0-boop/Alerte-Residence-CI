/**
 * Résout un secret sensible (JWT, etc.) depuis les variables d'environnement.
 *
 * En développement, un repli codé en dur est toléré pour ne pas exiger de .env complet.
 * En production, l'absence de la variable fait échouer le démarrage au lieu de retomber
 * silencieusement sur une valeur connue de quiconque lit le code source (public sur GitHub) —
 * un tel repli permettrait de forger des jetons JWT valides si la variable venait à manquer.
 */
export function getRequiredSecret(envVarName: string, devFallback: string): string {
  const value = process.env[envVarName];
  if (value) return value;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      `Variable d'environnement requise manquante en production : ${envVarName}. ` +
        'Aucun repli codé en dur n\'est utilisé pour les secrets en production.',
    );
  }

  return devFallback;
}
