# Kawaii Muslim World pour Android

Application Android 8+ avec WebView à jour. Elle ouvre l’interface familiale en ligne et conserve les contrôles d’accès du site. La découverte est gratuite. Un compte parent existant peut se connecter. Cette version ne vend aucun abonnement et ne crée pas de compte. Les horaires utilisent une ville choisie manuellement. Les liens externes sont fermés. Aucun changement du site ni du client Apple n’est nécessaire.

## Compilation

JDK 17, Gradle 8.13, SDK Android 36. Depuis la racine du dépôt, exécuter `gradle -p android assembleDebug bundleRelease lintDebug testDebugUnitTest`. Le workflow KMW Android produit un APK de test et un AAB non signé. Le certificat debug est temporaire et l’identifiant de test se termine par .test. Ne pas utiliser cet APK pour des données réelles. Le test automatique ouvre les sections publiques sans authentification sur un émulateur.

## Avant la distribution

Valider les parcours privés, l’audio, les livres et le jardin sur téléphone et tablette. Vérifier les écrans gratuits, les liens, la suppression du compte et les mentions de confidentialité après chaque évolution du site. Déclarer le public et les données, vérifier les exigences Familles et fournir un accès de démonstration aux évaluateurs. Signer le bundle avec une clé d’importation conservée hors du dépôt. Identifiant proposé pour Play : com.kawaiimuslimworld.android. Incrémenter versionCode à chaque mise à jour.

Pour les ventes futures, intégrer Google Play Billing, vérifier côté serveur les achats liés au compte parent, synchroniser les renouvellements et annulations, puis tester en piste interne avant d’afficher une offre.
