# Kawaii Muslim World pour Android

Application Android 8+ avec WebView à jour. Elle ouvre l’interface familiale en ligne et conserve les contrôles d’accès du site. La découverte est gratuite. Un compte parent existant peut se connecter. La version de test ne vend aucun abonnement et permet de demander la création d’un compte parent sans carte bancaire. Les horaires utilisent une ville choisie manuellement. Les liens externes sont fermés. Aucun changement du site ni du client Apple n’est nécessaire.

## Compilation

JDK 17, Gradle 8.13, SDK Android 36. Depuis la racine du dépôt, exécuter `gradle -p android assembleDebug bundleRelease lintDebug testDebugUnitTest`. Le workflow KMW Android produit un APK de test et un AAB non signé. Le certificat debug est temporaire et l’identifiant de test se termine par .test. Ne pas utiliser cet APK pour des données réelles. Les tests utilisent des émulateurs éphémères. La découverte est vérifiée sur Android 14, 15 et 16. Le profil tablette utilise le moteur graphique swangle et une surface Android de 800 × 1 280 dp, puis de 1 280 × 800 dp. Les tests famille sur Android 16 interceptent la configuration et les requêtes Supabase dans la WebView de test. L’hôte fictif family.invalid simule les réponses. Aucun identifiant réel n’est nécessaire et aucun test n’est embarqué dans l’APK.

Les résultats et captures de chaque appareil sont dans l’archive de tests de GitHub Actions. Un échec réseau au démarrage ou la perte du périphérique ADB peut nécessiter de relancer le job. Ne jamais utiliser de compte réel pour ces essais. Pour réinstaller un nouvel APK de test avec une autre signature, utiliser un appareil vierge ou préserver les données locales avant de retirer l’ancienne version.

## Avant la distribution

Valider les parcours privés, l’audio, les livres et le jardin sur téléphone et tablette. Vérifier les écrans gratuits, les liens, la suppression du compte et les mentions de confidentialité après chaque évolution du site. Déclarer le public et les données, vérifier les exigences Familles et fournir un accès de démonstration aux évaluateurs. Signer le bundle avec une clé d’importation conservée hors du dépôt. Identifiant proposé pour Play : com.kawaiimuslimworld.android. Incrémenter versionCode à chaque mise à jour.

## Google Play

Les ventes sont désactivées par défaut. Tester sur un serveur isolé avant toute activation. Le module Android se compile avec `gradle -p android -PkmwPlayBilling=true bundleRelease`. L’option `play_billing` du lancement manuel de KMW Android produit le même bundle non signé. L’APK de débogage garde les achats désactivés et son identifiant se termine par `.test`. Appliquer supabase/google-play.sql après sauvegarde et déployer google-purchase. Configurer PLAY_MODE=test uniquement en préproduction, PLAY_SERVICE_JSON pour Android Publisher, PLAY_TOKEN_KEY (32 octets aléatoires en base64) et PLAY_REFRESH_SECRET. Garder ces secrets côté serveur. Programmer un POST toutes les cinq minutes avec x-play-refresh et surveiller les erreurs et le retard. Les droits expirent sans revalidation après deux heures.

Configurer les trois abonnements comme sur l’App Store français.

| Produit Google Play | Profils enfants | Prix mensuel France |
| --- | ---: | ---: |
| `kmw_family_1` | 1 | 4,99 € |
| `kmw_family_2` | 2 | 5,99 € |
| `kmw_family_3` | 3 | 6,99 € |

Chaque produit attend un forfait de base `monthly` à renouvellement automatique et une offre `trial-week` de sept jours pour les nouveaux abonnés éligibles. Configurer l’éligibilité à l’échelle de l’application afin de limiter l’essai à un premier abonnement. Les conditions et prix affichés viennent de Google Play. Les changements avec jeton lié sont exclus.

Signer le bundle avec la clé d’importation de l’application avant de le déposer sur la piste interne. Vérifier la signature du bundle signé avec `jarsigner -verify`. Pour les essais internes, pointer le client vers la préproduction, activer la propriété `kmwPlayBilling` et définir `PLAY_SALES=on` sur ce serveur. Vérifier achat, restauration, remboursement, résiliation et absence de double abonnement. Réserver PLAY_MODE=live aux achats réels après validation. Les tests automatisés ne vérifient ni les e-mails de confirmation ni les transactions réelles.
