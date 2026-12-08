# Rappels locaux de Mon Mimi sur iPhone et iPad

Ajouter MimiPrayerReminders.swift à la cible iOS qui affiche Kawaii Muslim World (iOS 15 et suivants). Le site reconnaît le gestionnaire kmMimiPrayer et utilise les horaires vérifiés de la ville de Mon Mimi. Le choix d’activer ou de désactiver les rappels s’applique à cet appareil.

## Raccorder le projet Xcode

1. Avant le premier chargement, appeler `MimiPrayerReminders.shared.install(in: configuration.userContentController)` sur la configuration de la WKWebView qui affiche l’application.
2. Lorsque le lancement de l’application et sa navigation initiale sont terminés, appeler `MimiPrayerReminders.shared.webAppReady(webView)` avec la vue qui peut ouvrir Mon Mimi. Un toucher reçu au démarrage attend ce point.
3. Dans le délégué existant de UNUserNotificationCenter, installé avant la fin du lancement, appeler `MimiPrayerReminders.shared.handle(response)` pour chaque réponse. Quand la méthode renvoie true, terminer le callback de cette notification. Pour une application utilisant les scènes, transmettre également `connectionOptions.notificationResponse` dans `scene(_:willConnectTo:options:)`. Effectuer ces appels sur le MainActor.
4. Si le délégué présente des bannières au premier plan, choisir les options vides pour les notifications dont l’identifiant commence par `kmw.mimi.prayer.` lorsque la chambre présente déjà l’invitation. Les autres notifications suivent la politique habituelle de l’application.

La touche ouvre l’adresse fixe https://www.kawaiimuslimworld.com/mon-mimi/?from=apps#tapis et la validation d’une prière reste une action distincte. La programmation est locale. Elle couvre au plus 60 prochains horaires et se renouvelle lorsque Mon Mimi est ouvert avec une connexion. Le panneau affiche la date du dernier rappel programmé.

## Vérification sur appareil avant publication

Activer les rappels depuis Prière et accepter l’autorisation. Quitter entièrement l’app avant un horaire programmé, toucher la notification sur l’écran verrouillé et vérifier l’ouverture du tapis au lancement. Refaire le test avec l’application en arrière-plan. Contrôler le refus de permission, son changement dans Réglages, le changement de ville et la désactivation. Vérifier également l’ouverture depuis la navigation habituelle de l’application.
