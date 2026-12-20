# ERTA · Diagnostic du cinéma et du réseau

Référence avant correction `5d3e410`, branche main. Les lignes ci-dessous renvoient à cette référence, sauf pour les nouveaux tests. Les scénarios contrôlés isolent le défaut de la capture. Ils ne permettent pas de connaître l’historique de cette session précise.

## Constats par gravité

| ID | Gravité | Fichier et lignes | Symptôme et cause | Preuve | Correctif ou suite | Statut |
|---|---|---|---|---|---|---|
| A01 | Critique | activity.js:16–17,44,70,117 | Le repos peut verrouiller la mouche. Après 8 s sous 0,25 Hz, dead empêche tick de transmettre le son et la vision. | Chromium, flux optique forcé à zéro, réseau complet. À 10,25 s dead=true, cinq zéros. À 20,35 s écran baissé, dead=true et cinq zéros malgré le signal injecté. test_idle échouait sur « mort au repos ». | 3aad9051 conditionne ce passage au calmant, réinitialise à la connexion et avec X, maintient les entrées. | Confirmé, corrigé |
| A02 | Haute | activity.js:33–38, learning.js:8,30,89, room.js:195, snap.js:10 | Pas de diagnostic central, rejets de reprise audio et erreurs de stockage ignorés. | Catch vides et test_health sans historique avant modification. Erreur de worker injectée et nouvelle connexion testées. | f22c4e56 ajoute le panneau santé, les alertes et la protection contre un ancien worker. Couverture partielle des erreurs asynchrones. | Confirmé, partiel |
| A03 | Haute | monitor.js:28,44,60 | La bande de mouvement additionnait un sursaut à une fréquence plafonnée puis l’affichait en Hz*. | test_monitor avec 14,4 Hz donnait 7,0. Le total ne représentait ni les décharges ni les gestes. | 01fda4ce sépare Hz moteurs et estimation visuelle en %, échelle adaptée à la fenêtre. | Confirmé, corrigé |
| A04 | Haute | neural-worker.js:10,28,35–36 | Sans DecompressionStream, échec des deux réseaux gzip. | test_loader, TypeError puis failed. Le mode de secours est illustratif. | Afficher l’échec, décider d’un décodeur de repli. | Confirmé, ouvert |
| A05 | Haute | motion.mjs:2–10, furniture.js:8–42 | Les collisions suivent encore des boîtes de l’ancien décor. | Plateau centré de hauteur 1,08 et étagère à x = −3,39 dans solids. Le long meuble actuel est centré à z = −3,69, largeur 8,72. test_motion interroge le même modèle de sol. | Refaire les volumes à partir du mobilier après choix des surfaces marchables. Traversées réelles non mesurées. | Confirmé pour les volumes |
| A06 | Moyenne | lab.js:72–77, furniture.js:83–94 | Les deux odeurs visaient le même ancien emplacement. | test_odor dans Chromium, deux fois (−3,39, −3,46), puis (2,601, −3,566) et (3,099, −3,566), stimuli 6 et 7. | 8c7677a9 prend les coordonnées mondiales des fioles. Atteinte physique non garantie. | Confirmé, corrigé |
| A07 | Moyenne | player.js:90,108, kit.js:10,27 | Changer le volume remplaçait la première valeur de l’inventaire. | test_volume Chromium, sortie [false,35 %] puis [true,100 %]. | ffdc8c3d cible .volume output dans les deux sens. | Confirmé, corrigé |
| A08 | Moyenne | style.css:65,129–146,172 | Commande plein écran hors cadre et bas du relevé masqué. | DOM isolé à 320×500, bord droit à 351 px. À 640×360, 290 px de contenu pour 162 px de cadre. | 2d3a5db4 compresse l’en-tête et permet le défilement. test_layout passe aussi à 390×700, 1280×720 et 1920×1080. | Confirmé, corrigé |
| A09 | Moyenne | neural-worker.js:18–35 | Métadonnées déjà décompressées par le serveur rejetées au contrôle des octets gzip. | test_loader, decoded donne « Intégrité cells.json.gz » puis ready 9140. | Servir les octets tels quels ou publier aussi une empreinte décompressée. Garder la validation. | Confirmé en injection |
| A10 | Moyenne | index.html:10–17,154–159 | Indisponibilité de jsDelivr susceptible de bloquer toute la salle. | Import map Three 0.160.0, les deux entrées ont le même hôte. Catch de démarrage générique. | Three et les addons sont locaux. | Corrigé, blocage réseau testé |
| A11 | Moyenne | projector.js:12–30, style.css:29,43–49 | Masquage possible des sous-titres selon le point de vue. | Capture fournie et masque de profondeur. Écran 960×540, projection 16/9, iframe de hauteur minimale 200 px. Aucun accès au texte interne YouTube. | Essayer Y, puis comparer le même timecode. Ne pas déplacer l’iframe sur cette seule preuve. | Hypothèse |
| A12 | Moyenne | neural-worker.js:33–56,121–125 | Plusieurs demandes de mode pendant le téléchargement peuvent aboutir dans le désordre. | load asynchrone sans numéro de génération si c est absent. Le garde interval évite une double pompe, pas un remplacement tardif. | Sérialiser ou invalider les réponses anciennes. | Hypothèse |
| A13 | Moyenne | audio.js:10–21,36–38, lab.js:58–60 | Une promesse resume maintenue en attente peut laisser pending actif. | test_audio, rejet de contrôle « Capture bloquée » puis succès après correction. | da850c93 abandonne après 10 s de reprise audio, libère la piste et bascule en simulation. Le sélecteur système reste sans limite. | Confirmé en injection, corrigé pour la capture |
| A14 | Moyenne | circuit.mjs:86–96,222 | Horodatages signés 32 bits pour une horloge en ms. | 2³¹ ms valent 24,86 jours. now continue au-delà de la capacité de stamp, until et last. | Rebaser toutes les dates ou utiliser Float64. | Hypothèse pour une session longue |
| A15 | Moyenne | tools/test_objects.cjs:98–111, feather.js:62–70 | La plume ne valide pas les cinq zones depuis la caméra de départ. | Chromium, délai dépassé sur zone et total après réussite de la goutte. Le rayon choisit le segment le plus proche. | 9e1e0f1e déplace uniquement la caméra du test. Les cinq zones répondent de côté. | Confirmé pour le test, cause probable |
| A20 | Moyenne | style.css:210–212 après f22c4e56 | Le panneau santé masquait des commandes mobiles et le moniteur. | Capture Chromium 390 px, test_layout en échec aux cinq tailles avec moniteur ouvert. | ded91734 descend le panneau sur mobile et le masque pendant la consultation du moniteur ou du lecteur. Les cinq tailles passent. | Confirmé, corrigé |
| A16 | Basse | assets.txt:4, brain.js:76–84 | Bocal vide sans fichier de maillage. | Inventaire Git sans cerveau.obj, chargement conditionné au nom exact. | OBJ local avec O ou fournir le modèle autorisé. Aucun substitut. | Confirmé, attendu |
| A17 | Basse | .github/workflows/malecns.yml:9–23 | Reconstruction sensible aux versions de bibliothèques. | pip sans versions, contents write même pour l’artefact. | Épingler les versions et isoler la publication. | Confirmé |
| A18 | Basse | lab.js:54, game.js:70–79 | U ne reprend pas toutes les exclusions clavier du jeu. | Le labo exclut input et textarea mais pas select, contenteditable ni Ctrl. | Partager un filtre de raccourcis. | Confirmé en lecture |
| A19 | Basse | README.md:71, index.html:39, room.js:45–50 | Le texte parle encore de table et de bloc opératoire. | Le spécimen est enfant du fauteuil. | Harmoniser les textes si le cinéma est définitif. | Confirmé |

## Décisions pour moi

- **Mort simulée.** La correction conserve le seuil et les 8 s uniquement sous calmant. X réanime, même quand les entrées continuent à alimenter le réseau. Autres options possibles, supprimer la mort ou proposer une règle configurable. Un sensibilisant ne réanime pas automatiquement.
- **Sous-titres.** Garder l’occlusion 3D avec lecteur Y ou ajouter une vue de projection dégagée. Le texte peut aussi être incrusté dans la vidéo.
- **Déplacement.** Choisir si les accoudoirs et le dossier sont des surfaces accessibles ou des obstacles. La géométrie des contacts n’a pas été modifiée.
- **Dépendances. Décision acceptée.** Three.js 0.160.0 et quatre addons locaux vérifiés par SHA-256 contre npm. Décompression native, sans CDN. A04 reste ouvert sur les anciens navigateurs.
- **Bocal.** Conserver l’import local ou publier le modèle avec ses crédits et son autorisation.

## Non vérifié

La séquence exacte des 270 secondes de la capture est inconnue. Une activité visuelle spontanée peut éviter la panne. La reproduction contrôlée neutralise le flux optique. Le chrono du HUD mesure la durée du rendu, pas l’âge du dernier échantillon.

Aucune validation exhaustive de la navigation privée, du quota réel, de l’autoplay suspendu, du partage natif annulé ou muet, du vrai changement d’onglet pendant 60 s, du zoom navigateur, des deux claviers physiques, du refus de capture souris et de toutes les pertes de focus. La machine de test utilise le rendu logiciel. Le test sonore fournit un flux WebAudio de synthèse à la place du sélecteur système. Il ne valide ni le service distant réel, ni les droits d’intégration, ni les sous-titres réels, ni la synchronisation avec les commandes natives. Pas de test de tous les lecteurs d’écran, du contraste de chaque fond, de chaque ombre ou de toutes les interpénétrations.

Origine côté serveur des annotations, reconstruction intégrale à partir des sources, caches HTTP réellement mélangés, recherche exhaustive dans les anciens objets Git, fuite mémoire sur plusieurs jours, bornes mathématiques du LIF et stabilité du régulateur sous toutes charges non vérifiées. Les injections locales couvrent les octets corrompus et décompressés, pas les en-têtes d’un proxy réel. Le journal des erreurs ne peut pas garantir la détection des erreurs internes d’une iframe tierce ou d’une promesse qui reste en attente.

## Chaîne de données et états

| Étape | Unités, cadence et comportement |
|---|---|
| player.js:6,47–90,106–145 | Lecture booléenne et volume 0 à 1 via les messages de la fenêtre intégrée. Origine et source vérifiées, JSON invalide ignoré, ID de 11 caractères filtré. Changer de lien recrée l’iframe, Y ne fait que changer la classe. Délai de réponse 12 s. |
| audio.js:14–68, game.js:239–240 | Capture locale avec FFT 2048, RMS × 3,8, basses sous 220 Hz et crête relative, à chaque tick. Sinon oscillation synthétique selon lecture et volume, sans accès aux échantillons YouTube. |
| activity.js:69–99 | Environ 30 envois/s au maximum, limités par le rendu. Audio borné entre 0 et 1, pondération 0,65 niveau + 0,36 basses + 0,55 pic. Vision au moins 15 écran baissé. Le zéro permanent venait de l’arrêt des envois. |
| neural-worker.js:54–56,81–118 | Réveil demandé toutes les 10 ms, échéance incrémentée de 50 ms, 20 échantillons/s visés. Une avance par pompe. Retard accumulé, aucun saut explicite. Le classement lit encore K compteurs à chaque échantillon. |
| circuit.mjs:5–9,195–213,222–285 | Intégration de 1 ms, délai de 2 ms, entrée auditive arrondie au supérieur à 150 × audio, vision imposée en Hz. Décharges moyennes par cellule et seconde sur 50 ms. Éveil = moyenne globale. Des groupes vides entraîneraient une division par zéro. |
| monitor.js:20–60, room.js:141–158 | 126 points, rafraîchissement au mieux toutes les 65 ms, raster de 3 s. Changer K efface l’historique des courbes, pas les gains. Le compteur de neurones indique la taille, jamais la fraîcheur. |
| health.js:1–63, ajouté | ?debug=1 actualisé toutes les 500 ms. Âge du dernier message, débit d’échantillons du worker, FPS du rendu, entrée envoyée, état et cinq erreurs. Alerte après 4 s sans message si réseau chargé et document visible. Un message de contrôle n’est pas un échantillon. |

| Transition | Vérification |
|---|---|
| Attachée ↔ libre, casque ↔ enceintes | fallback.js:26–38 et game.js:194–220. Libérer bascule sur enceintes. Test objets et fuzz. |
| Posée, marche, toilettage, repos, décollage, vol, atterrissage | motion.mjs:27–56. Fibre géante et période de repos pour décoller, poussée des ailes, freinage sous calmant. test_motion observe décollage, vol, atterrissage et marche aux trois tailles. |
| Calmant ou sensibilisant | fallback.js:13–29, activity.js:80–88. Sélection puis contact, durée de 64 s, montée et descente de 3 s. Annulation par X. |
| dying → dead → X | activity.js:15–17,115–118 avant correctif. Après modification, seul le calmant arme le seuil, l’atterrissage précède le gel. L’animation peut rester immobile avec des Hz non nuls. test_idle valide la reprise. |
| Récompense, punition et extinction | neural-worker.js:60–64,87–95,152–159 et circuit.mjs:159–173. Sucre et PAM, ou PPL1. test_learning couvre récompense et extinction. Le test navigateur envoie aussi la punition, sans prouver une inversion apprise. |
| Écran levé ou baissé | game.js:213 et projector.js:24–30. État visuel distinct de la lecture audio. La caméra et les maillages peuvent masquer le bas de la surface. |

## Expériences reproductibles

- Chromium local, scénario initial contrôlé du réseau complet. Au bruit de la capture (0,16 / 0,14 / 0,11), la commande vaut 0,2149. Avant correction, le réseau déjà bloqué ne recevait plus rien. Sans attendre la panne, Node produisait 33,86 Hz auditifs et 5,08 visuels. L’absence de toute activité peut donc être normale au repos et anormale après stimulation.
- Après 3aad9051, Chromium local, 600 000 ms simulées au repos avec entrée optique forcée à zéro. Cinq zéros et dead=false, puis 33,68 et 4,22 Hz au retour du signal avec écran baissé, console sans erreur. Sur Pages avec ?debug=1, essai court, 33,68 et 3,68 Hz, aucun message d’erreur capté. Le panneau affichait audio 0,215, 35 555 neurones et 0,3 FPS lors de la capture publique. Un délai de 2 132 ms entre messages était visible sous charge.
- tools/test_browser.cjs sous Chromium, DPR 1,25. À 1280×720, premier relevé après le repos à 38,33 s depuis la navigation, tas JS 28,94 Mo. Oscillateur à 120 Hz, gain 0,04, analyse réelle, commande 0,280, 164 606 cellules, audition 40,70 et vision 5,19 Hz. Gain 0,6, commande 1, K = 7 680, audition 142,11 et vision 4,22 Hz. Ces deux mesures ne sont pas à taille constante. Le mode Auto est descendu jusqu’à 7 140. Calmant puis sensibilisant, punition et sucre, avec état dead persistant après calmant et des entrées toujours actives. Captures à 390×700 et 1920×1080. Neuf captures, aucune erreur console ou page, aucune requête échouée dans le journal normal. 0,22 à 0,59 appels requestAnimationFrame/s, SwiftShader en concurrence avec d’autres sessions, pas une mesure de carte graphique dédiée. Le tas à 390 px atteignait 56,18 Mo, insuffisant pour prouver une fuite.
- tools/test_audit.mjs, quatre heures d’horloge de jeu par pas de 50 ms. Graine 48, 288 000 envois contrôlés, mouvement borné par la pièce et le sol logique, contrôles de valeurs finies. Worker factice pour cette boucle, échantillons imposés et horloge performance.now non accélérée. La vérification du vrai réseau est indépendante.
- tools/network.mjs:8–19 et test_audit vérifient les SHA-256 du rapport, les sept segments, les colonnes, l’empreinte du CSR brut et les sommes. 164 606 identifiants positifs distincts, 6 234 901 paires, 89 722 750 synapses. Poids de 5 à 2 591, cibles strictement croissantes dans chaque ligne, offsets et destinations Uint32, poids Uint16. Types textuels, côtés R, L, M et vide. Signes entre −1 et +1. Préfixe de 7 140 puis 2 000 relais comparé aux identifiants et types légers. Suite ordonnée par score de chemin, degré puis ID. Effectifs des groupes contrôlés. Les côtés manquants ne sont pas reconstruits. Attribution MaleCNS v1.0, FlyEM / HHMI Janelia, Cambridge Drosophila Connectomics Group / MRC LMB, Google Research, Berg et al., [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), README.md:87 et data/malecns-subset/CREDITS.txt:1–4.
- tools/test_loader.mjs exécute le module worker avec fetch local et pompe neutralisée. Segment tronqué et octet modifié entraînent un avertissement et un repli. Réseau léger annoncé à 9 140 neurones, 260 622 paires, 5 880 031 synapses. Restauration d’un gain à 0,375 puis lecture identique de tous les gains à 7 140, 82 303 et 164 606. Le tableau invalide est refusé. Ce test ne passe pas par IndexedDB.
- test_learning, A = 20 et B = −2,667 aux trois tailles, écart A−B de 22,667, variation nulle dans ce scénario. Extinction et remise à zéro validées, après effacement −4,333 / −4,333 / −4,542. test_audit répète deux fois 20 tranches de 50 ms par taille, taux identiques et 1 000 ms cumulées. Maximum observé de |v| ou |g| à la fin des tranches, 276,10 / 844,80 / 797,36. Gains contrôlés dans [0,1] en fin de passe.
- Node 24.22.3, bench avec profil CPU, traçage GC et charge concurrente. 102 / 177 / 352 / 541 / 612 / 660 ms par seconde simulée à 7 140 / 9 140 / 20 000 / 50 000 / 100 000 / 164 606. tools/bench.mjs:6 emploie visual=true, soit 45 Hz. Ce n’est pas le pire cas. Avec audio 1, vision 150, libre, poussière, drug −1 et balayage de v et g, 309–344 / 4 081–5 078 / 5 799–6 139 ms aux trois tailles d’audit. Le balayage est inclus. Une passe complémentaire sans ces lectures, en concurrence avec Chromium, donne 313 / 5 228 / 6 035 ms à stimulation identique. Profil sur 2 011 relevés, advance 1 222, processChunkSync 131, constructeur Circuit 124, decode 69, GC 40. 17 événements GC repérés, pause maximale 33,3 ms.
- neural-worker.js:67–83 et room.js:190–202. Réduction à 85 % ou 60 % sous 30 ou 20 FPS si charge supérieure à 50 %. Remontée à 110 % après 5 s à au moins 45 FPS et charge sous 60 %. Garde de 2 s et seuil bloqué 60 s. Une dette de plus de 250 ms avec charge supérieure à 80 % tente une baisse, sous les mêmes gardes d’éligibilité. Les tests ne prouvent pas la remontée ni l’absence d’oscillation.

## Incidents injectés et contrôles du navigateur

- Chromium, CDN bloqué par routage Playwright. L’import échoue, la page affiche « Chargement 3D impossible ». Le lecteur indépendant reste chargé. Envoi d’un lien invalide rejeté puis contrôles des quatre formats watch, live, shorts et youtu.be avec ID de test. Toutes les requêtes embed bloquées produisent le message de délai de 12 s. Les erreurs réseau de ces tests sont attendues.
- audio.js:13–39, getDisplayMedia rejeté puis remplacé par un flux sans piste. Dans les deux essais, pending=false, pas de capture et texte « Audio simulé ». Cela ne simule pas la gestion des autorisations d’un OS.
- Sur Chromium, getter de stockage qui lève QuotaExceededError, erreur « Stockage · Quota test » visible. Refus simulé de requestPointerLock, message « Clique à nouveau pour viser ». V reste sans effet dans le lien, bascule l’écran après Échap. Perte de contexte demandée avec WEBGL_lose_context, alertes de perte et de restauration observées. La capture après restauration montre le fauteuil, les tracés, 164 606 neurones et 17,4 échantillons/s.
- tools/test_objects.cjs, Chromium local, scénario complet après adaptation de la vue. Fouet, télécommande, goutte et plume, puis seringues, enceintes, écran, libération, retour et déplacement testés. Les cinq cibles de la plume ont donné des décharges avec des populations de 65, 20, 403, 745 et 214 cellules. Ce sont les tailles ciblées et non les nombres de cellules actives. Console sans erreur. Aucune modification du rayon ni des réponses.
- .github/workflows/audit.yml, ajouté en 54f29a53. Le premier lancement 50521407871 échoue avant Node, checkout v4 ne retrouve pas la référence de 64 caractères. 63e6f270 télécharge l’archive exacte. Run 50521661507, Node passe, installation Playwright 1.56.1 refusée sous Ubuntu 26.04. e9c335bf utilise Ubuntu 24.04. La CI collecte les captures et journaux par moteur et propose dix minutes de repos via le paramètre long. Les injections de pannes volontaires sont des tests locaux distincts.
- [Run 50521763221](https://github.com/notibopingty91/erta/actions/runs/50521763221), Node, Chromium et WebKit réussis. Firefox dépasse 120 s pendant le démarrage. 3d97b8b4 lance Firefox sous Xvfb et signale immédiatement le message de chargement impossible. Node, WebKit et Chromium réussissent sur e1b3b129. Firefox restait en cours après plusieurs minutes. Le test suivant fournit un serveur audio à Firefox et borne le contrôle de démarrage de l’oscillateur. La cause du délai initial reste inconnue. Les résultats par révision et captures sont disponibles dans [Actions](https://github.com/notibopingty91/erta/actions/workflows/audit.yml). Un succès de publication Pages est indépendant du résultat des tests.

- Pages, Chromium automatisé, entrée et sortie du plein écran confirmées par fullscreenElement, reprise de la vision positive à 27 250 ms, sans erreur de page. Le deuxième onglet Playwright a laissé document.hidden à false, donc la suspension de 60 s est non vérifiée.

## Rejouer les tests

Avec Node 24, depuis la racine, exécuter chaque fichier tools/test_*.mjs dans son propre processus. Servir la racine sur 127.0.0.1:8000, installer Playwright 1.56.1 et ses moteurs comme dans le workflow puis lancer node tools/test_browser.cjs. Les variables BROWSER et LONG choisissent respectivement le moteur et le repos de dix minutes (true). En local, Firefox nécessite un affichage. Les autres scripts .cjs ciblent Chromium. Conserver les sorties artifacts/log.json avec leurs captures. Les périodes sans rendu peuvent donner zéro sur une fenêtre d’échantillonnage courte.

| Nouveaux contrôles | Couverture |
|---|---|
| tools/test_idle.mjs, tools/test_health.mjs, tools/test_monitor.mjs, tools/test_audio.mjs | Seuil, réanimation, entrées, diagnostic et unités |
| tools/test_audit.mjs, tools/test_loader.mjs | Structure et ordre du réseau, fuzz, déterminisme, erreurs injectées, mémoire |
| tools/test_browser.cjs | Son synthétique, vision, repos, effets, mesures et captures |
| tools/test_layout.cjs, tools/test_volume.cjs, tools/test_odor.cjs | Chevauchements, DOM du volume, coordonnées et stimuli DM1 / VA2 |
| health.js | Diagnostic importé par activity.js et room.js, exports Health et installHealth |


## Dépendances et maintenance

Le graphe est donné par les colonnes d’imports ci-dessous. Racine index.html → player.js et room.js → game.js → activity.js → neural-worker.js → circuit.mjs et signals.mjs. Le worker lit les deux dossiers data. Les outils Node partagent tools/network.mjs. Le constructeur Python lit aussi le préfixe léger. Les rapports et crédits servent à la vérification ou à la documentation. Aucun module entièrement orphelin identifié. Les fichiers de données restent sous 3 000 001 octets chacun.

- studio.js:113, tileMap sans appel trouvé. game.js:25, walk exportée et utilisée en interne à la ligne 236. room.js:212 exporte notamment fixture sans consommateur explicite trouvé. Importations sans emploi relevées dans furniture.js:2–3 (panel, porcelain) et room.js:12 (enamel, V). tools/bench.mjs:3 importe assert sans l’utiliser. Analyse statique, les usages externes de console échappent au graphe.
- activity.js:23–36 termine le worker précédent. learning.js:36 installe un intervalle au montage, neural-worker.js:54 protège la pompe. Pas de preuve de multiplication à chaque connexion. lab.js:4 révoque les URL de téléchargement, brain.js:54–55 détache l’ancien modèle et libère ses géométries. La libération complète des ressources GPU après de nombreux imports reste non vérifiée.
- kit.js:10 et lab.js:21 utilisent des gabarits HTML internes. Les textes de résultat passent notamment par textContent dans lab.js:46 et probe.js:84. player.js:28–41 filtre hôtes et identifiants. neural-worker.js:147–149 contrôle longueur et plage des gains, sans version ni identité des arêtes. circuit.mjs:18–30 vérifie le CSR mais ne valide pas individuellement chaque index de dictionnaire. Aucun essai exhaustif avec des fichiers tiers malformés.

## Inventaire de référence

¹ « Lu en entier » désigne le parcours automatisé de chaque ligne, complété par la revue des chemins et des tests indiqués. Ce décompte ne certifie pas une relecture manuelle indépendante de chaque ligne. 53 fichiers, 43 textes, 5 438 lignes, 262 051 octets de texte, licence comprise. Les dix binaires sont distingués des textes. Les lignes ajoutées pendant l’audit sont hors inventaire.

| Fichier | Octets | Lignes et lecture | Rôle | Imports et liens directs | Exports |
|---|---:|---|---|---|---|
| .github/workflows/malecns.yml | 1175 | 41 · lu en entier¹ | Reconstruction manuelle | tools/build_subset.py, tools/test_learning.mjs | — |
| LICENSE | 35149 | 674 · lu en entier¹ | Licence | — | — |
| README.md | 20618 | 138 · lu en entier¹ | Installation et limites | — | — |
| activity.js | 5132 | 126 · lu en entier¹ | États et passerelle worker | ./motion.mjs, ./fallback.js, ./neural-worker.js | effects, Activity |
| assets.txt | 129 | 4 · lu en entier¹ | Liste Jekyll OBJ | — | — |
| audio.js | 2549 | 69 · lu en entier¹ | Analyse et repli audio | — | Listening |
| basement.js | 2912 | 77 · lu en entier¹ | Décor cinéma | three, ./studio.js | screenWall, spots, basement |
| bitter.js | 4178 | 93 · lu en entier¹ | Goutte et contact | three, ./studio.js, ./kit.js | bitter |
| brain.js | 3708 | 86 · lu en entier¹ | Bocal et chargement OBJ | three, three/addons/loaders/OBJLoader.js, ./studio.js | sampleJar |
| circuit.mjs | 12241 | 288 · lu en entier¹ | CSR et dynamique LIF | — | decode, Circuit |
| data/full/cells.json.gz | 2196136 | binaire | Colonnes anatomiques | — | — |
| data/full/part00 | 3000000 | binaire | Segment gzip | — | — |
| data/full/part01 | 3000000 | binaire | Segment gzip | — | — |
| data/full/part02 | 3000000 | binaire | Segment gzip | — | — |
| data/full/part03 | 3000000 | binaire | Segment gzip | — | — |
| data/full/part04 | 3000000 | binaire | Segment gzip | — | — |
| data/full/part05 | 3000000 | binaire | Segment gzip | — | — |
| data/full/part06 | 1990130 | binaire | Segment gzip | — | — |
| data/full/report.json | 3297 | 150 · lu en entier¹ | Comptes et empreintes | — | — |
| data/malecns-subset/CREDITS.txt | 366 | 4 · lu en entier¹ | Attribution | — | — |
| data/malecns-subset/cells.json.gz | 55001 | binaire | Annotations légères | — | — |
| data/malecns-subset/network.csr.gz | 559376 | binaire | Graphe léger | — | — |
| data/malecns-subset/report.json | 1464 | 84 · lu en entier¹ | Couverture légère | — | — |
| electrode.mjs | 1128 | 29 · lu en entier¹ | Ciblage neuronal | — | locate, suggestions |
| fallback.js | 3497 | 86 · lu en entier¹ | Simulation de secours | — | effects, Fallback |
| feather.js | 4484 | 104 · lu en entier¹ | Plume manipulable | three, ./studio.js, ./kit.js | feather |
| furniture.js | 7249 | 177 · lu en entier¹ | Fauteuil et console | three, ./studio.js | chair, scents, consoleUnit, cart, speakers |
| game.js | 11357 | 265 · lu en entier¹ | Caméra et clavier | ./furniture.js, ./learning.js, three, ./activity.js, ./audio.js, ./player.js | walk, game |
| index.html | 12574 | 158 · lu en entier¹ | Entrée et aide | ./room.js, style.css, player.js | — |
| inventory.mjs | 633 | 26 · lu en entier¹ | Cycle des outils | — | Inventory |
| kit.js | 8032 | 172 · lu en entier¹ | Interface instruments | three, ./studio.js, ./inventory.mjs | set, slider, instrumentsKit |
| lab.js | 11467 | 196 · lu en entier¹ | Expériences et mémoire | — | instruments |
| learning.js | 4881 | 110 · lu en entier¹ | Commandes et mode | — | learning |
| monitor.js | 2896 | 63 · lu en entier¹ | Tracés et raster | three, ./studio.js | monitor |
| motion.mjs | 2990 | 60 · lu en entier¹ | Cinématique | — | floor, Motion |
| neural-worker.js | 6917 | 161 · lu en entier¹ | Chargement et pompe | ./signals.mjs, ./circuit.mjs | — |
| player.js | 6364 | 169 · lu en entier¹ | Lecteur YouTube | — | video, nativeView |
| probe.js | 7507 | 131 · lu en entier¹ | Télécommande | three, ./studio.js, ./kit.js, ./snap.js | probe |
| projector.js | 1703 | 41 · lu en entier¹ | Projection CSS3D | three, three/addons/renderers/CSS3DRenderer.js, ./basement.js, ./studio.js | projection |
| room.js | 9046 | 212 · lu en entier¹ | Rendu et FPS | ./feather.js, ./bitter.js, ./probe.js, ./snap.js, ./kit.js, ./vision.js, ./lab.js, three, ./game.js, ./projector.js, ./monitor.js, ./studio.js, ./basement.js, ./furniture.js, ./brain.js, ./specimen.js | camera, state, fly, items, cones, fixture, dust, renderer, scope |
| signals.mjs | 4898 | 137 · lu en entier¹ | Stimulations | ./electrode.mjs | Signals |
| snap.js | 3799 | 89 · lu en entier¹ | Fouet | three, ./studio.js, ./kit.js | sound, snap |
| specimen.js | 12444 | 255 · lu en entier¹ | Corps et articulations | three, ./studio.js | specimen |
| studio.js | 6976 | 177 · lu en entier¹ | Géométries et textures | three, three/addons/geometries/RoundedBoxGeometry.js, three/addons/utils/BufferGeometryUtils.js | pi, rnd, paint, lit, texture, attach, group, mesh, box, panel, ball, cyl, rod, ring, tube, bake, steel, tileMap, radial, shadow, halo, stencilled, movable, sides, V, rust, leather, silver, porcelain, iron, gold, enamel, rubber |
| style.css | 12471 | 209 · lu en entier¹ | Mise en page | — | — |
| tools/bench.mjs | 431 | 9 · lu en entier¹ | Mesures CPU | ../circuit.mjs, ./network.mjs, node:assert/strict | — |
| tools/build_subset.py | 7090 | 159 · lu en entier¹ | Construction graphe | base64, gzip, hashlib, json, os, pathlib, urllib.request, numpy, pyarrow, pyarrow.feather | — |
| tools/network.mjs | 911 | 19 · lu en entier¹ | Chargement vérifié Node | node:fs, node:zlib, node:crypto, node:assert/strict, ../circuit.mjs, ../data/full/ | net |
| tools/test_kit.mjs | 5950 | 128 · lu en entier¹ | Test objets | node:assert/strict, ../inventory.mjs, ../signals.mjs, ./network.mjs, ../circuit.mjs, ../electrode.mjs, node:zlib, node:fs, ../data/malecns-subset/ | — |
| tools/test_learning.mjs | 1352 | 38 · lu en entier¹ | Test mémoire | ../circuit.mjs, ./network.mjs, node:assert/strict | — |
| tools/test_motion.mjs | 798 | 20 · lu en entier¹ | Test trajectoires | ../motion.mjs, ../circuit.mjs, ./network.mjs, node:assert/strict | — |
| tools/test_objects.cjs | 6360 | 139 · lu en entier¹ | Test Chromium | playwright, node:assert/strict, ./room.js | — |
| vision.js | 2928 | 65 · lu en entier¹ | Rétine | three | retina |
