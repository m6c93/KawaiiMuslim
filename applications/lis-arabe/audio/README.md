# Sons de lecture

Le dossier historique `mama-v4` garde les mêmes chemins pour les anciens parcours et le bilan du coin d’arabe.

| Fichier | Contenu |
| --- | --- |
| `letter-NN.mp3` | Nom de la lettre de 01 à 28 dans l’ordre de l’alphabet |
| `sound-NN-a.mp3`, `sound-NN-u.mp3`, `sound-NN-i.mp3` | Voyelles courtes avec fatḥa, ḍamma, kasra |
| `long-NN-a.mp3`, `long-NN-u.mp3`, `long-NN-i.mp3` | Prolongations avec alif, wāw et yāʾ |
| `word-NN.mp3` | Quatre modèles de mots de la version précédente |

Les noms des lettres et les quatre mots conservent leurs enregistrements d’origine.
69 paires de syllabes sont produites hors ligne avec la voix arabe
[Piper ar_JO-clartts-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/ar/ar_JO/clartts/medium)
issue du corpus [ClArTTS](https://www.clartts.com/) sous
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
L’application distribue les extraits sonores seuls. La préparation comprend le choix
des phonèmes, l’isolation des sons, le réglage de l’attaque et des transitions,
l’ajustement de la durée des voyelles et la normalisation du volume.

Les six paires de ض et ظ utilisent la première prise de Maman V4
(voix « mama aya » avec Eleven v4 en arabe). La partie voisée des sons longs
dure environ deux fois celle des sons courts. Seul le cœur de la voyelle a été
allongé, de 215 à 240 ms par rapport à la prise originale. L’attaque de la
consonne, la fin de la syllabe et les sons courts sont conservés.

Les 9 paires en attente de vérification humaine sont répertoriées dans `voix.js`.
Conserver les deux durées d’une même paire ensemble.

Pour contrôler une modification, comparer à l’oreille le nom puis les trois paires
courte et longue. Les tests de correspondance et de lecture des fichiers ne suffisent
pas à évaluer une articulation. Lors du remplacement d’un son, mettre à jour la version
des URL dans le lecteur et le bilan, ainsi que celle des scripts dans les deux pages.
