# ERTA — Bloc opératoire 07

[Explorer la salle en 3D](https://notibopingty91.github.io/erta/)

Salle de cinéma privée générée dans le navigateur. Les objets et la mouche sont modélisés en Three.js. La mouche est pilotée par une simulation électrique sur les neurones tracés et classés du connectome anatomique MaleCNS v1.0. Les courbes proviennent des décharges calculées. La géométrie OBJ est indépendante du réseau et ses zones colorées servent de légende visuelle.

## Sur téléphone

Ouvre [le cinéma](https://notibopingty91.github.io/erta/) avec WebGL 2. Au premier lancement sur écran tactile, le mode **Léger** ne télécharge que 614 377 octets de données MaleCNS (9 140 neurones). L’onglet **Mouche** regroupe les actions. Dans **Déplacer**, guide le joystick d’un pouce et glisse l’autre sur la scène pour tourner la caméra. Touche les objets pour interagir. **Lecteur** ouvre le panneau audio. Le partage d’onglet dépend du navigateur et l’audio reste simulé si cette fonction manque.

Pour charger jusqu’à 164 606 neurones, ouvre **Apprentissage** et touche **Léger** pour passer en **Auto**. Le téléchargement des données complètes représente environ 22,2 Mo compressés et demande davantage de mémoire en fonctionnement. Le choix du mode léger est mémorisé. Les poids appris passent au grand réseau. Revenir au mode Léger réduit le calcul, mais le grand réseau déjà chargé reste disponible en mémoire jusqu’au rechargement. Sur mobile, le calcul du worker se met en pause en arrière-plan, les effets temporisés de la salle suivent toujours l’horloge réelle.

La qualité tactile adapte la résolution du rendu sans réduire celle du texte. Elle allège la géométrie, simplifie les reflets, supprime le multisampling et actualise les ombres de 512 px à fréquence réduite. Les lampes, la perspective et les deux capteurs visuels restent actifs.

## Moteur Rust et WebAssembly

Le worker utilise `rust/kernel.rs` pour propager les impulsions et intégrer les neurones actifs. Le contrôleur JavaScript gère les entrées, la plasticité et le jeu. Les deux accèdent aux mêmes tableaux dans une mémoire WebAssembly privée au worker. Le module compilé est fourni dans `rust/kernel.mjs` en base64, utilisable sur un hébergement statique. Aucun outil Rust à installer pour jouer. Si le module ne démarre pas, le worker reprend le calcul en JavaScript. [Le diagnostic](https://notibopingty91.github.io/erta/?debug=1) indique le moteur réellement sélectionné.

Pour reconstruire le module, installer la cible avec `rustup toolchain install 1.85.1 --profile minimal --target wasm32-unknown-unknown`, puis exécuter `RUSTUP_TOOLCHAIN=1.85.1 node tools/build_wasm.mjs`. Ajouter `--check` pour comparer le binaire généré au fichier versionné. `node tools/test_rust.mjs` compare l’état des deux moteurs, les décharges et les gains. `ERTA_RUST=1 node tools/test_learning.mjs` teste l’apprentissage en Rust. `node tools/bench.mjs` mesure la médiane de trois essais par moteur après préchauffage, en millisecondes par seconde simulée, audio à 1 et vision à 45 Hz. Lancer `node tools/test_mobile.cjs` avec le serveur local sur le port 8000 pour rejouer le scénario tactile Chromium. Cette émulation ne mesure pas les performances d’un appareil physique.

## Salle de projection

La mouche repose sur le coussin du fauteuil en cuir, face au grand écran. La vue initiale surplombe le dossier pour garder la mouche visible. En avançant ou en contournant le siège, la caméra revient à hauteur de joueur. V déroule la vidéo sur le mur et M agrandit le moniteur. Les deux fioles extérieures du plateau en bois servent de bocaux d’odeurs.

Les lattes du parquet, le grain du cuir, les fibres du tapis et les veines du marbre utilisent des textures procédurales. Les plis du rideau sont modélisés sur une surface ondulée. Une seule lumière projette des ombres dynamiques pour limiter le coût du rendu. Les autres sources utilisent des éclairages directs et des ombres de contact simplifiées. Le modèle de déplacement de la mouche conserve les volumes de collision historiques, dont certains ne coïncident plus exactement avec le mobilier.

## Objets du chariot

**I** ouvre l’inventaire. Clique sur un objet dans le panneau ou sur son modèle accroché à l’avant du chariot. La main suit la souris. Un glisser fait pivoter la caméra. Avec la souris capturée, le viseur reste au centre. **Clic**, **Espace** ou **Utiliser** applique l’action. **Retour arrière** ou **Ranger** coupe la stimulation et remet l’objet sur le support. Les impulsions déjà transmises, les mouvements en cours et les associations acquises peuvent persister. Les réglages du labo restent indépendants.

| Objet | Essai | Lecture et limites |
| --- | --- | --- |
| Fouet sonore | Clique dans l’air près de la mouche. Fais varier le mouvement et l’intensité. | Le son de synthèse est spatialisé. La distance et le réglage pilotent les 114 afférences auditives. Le panneau affiche le nombre de cellules actives et jusqu’à trois body ID. Aucun contact dommageable n’est simulé. |
| Télécommande | Choisis un groupe, saisis un type exact ou plusieurs body ID séparés par des virgules et clique sur **Cibler**. En mode carte, clique sur un point du nuage. | L’électrode lit les décharges de la sélection par fenêtres de 50 ms. Les clics échantillonnent les fenêtres actives. La carte projette les somas connus en XY, sans séparation en profondeur. Le fichier léger ne fournit pas ces positions. |
| Goutte amère | Clique sur le plateau au pied de la mouche. Dose la concentration, la quantité et le temps de stimulation. Pour conditionner, joue un stimulus avec **4** puis établis le contact dans les trois secondes. | Le rayon dépend de la quantité. Une patte ou la trompe déclenche une seule dose. Les surfaces sont des plans bornés. Déposer sur une autre surface remplace la goutte. **Supprimer** ou **Ranger** la retire. |
| Plume | Vise les antennes, une aile, une patte, la tête ou le thorax et clique. | Des volumes simplifiés suivent les articulations. Ils tolèrent un léger écart de visée. Quitter la zone coupe le contact. La flexion de la plume est visuelle. |

### Lecture neuronale et limites du jeu

La télécommande applique des impulsions de courant à la fréquence sélectionnée, ou atténue temporairement les entrées. Une inhibition à 100 % empêche les décharges. **Restaurer** retire cette intervention sans annuler les réglages indépendants du labo. Le tracé couvre les cinq dernières secondes. « Avant » est la moyenne des fenêtres disponibles sur la seconde précédente. « Pendant » et « Après » donnent le taux moyen par neurone sur la fenêtre courante. L’historique garde les 30 dernières commandes de la session.

Les préréglages regroupent les motoneurones des ailes et des pattes, KC, MBON, PAM, PPL1, DNp01 et les afférences antennaires annotées pour le toilettage. Une cible absente de la taille active est signalée. Le réseau complet comporte 65 entrées antennaires, 20 alaires, 403 des pattes, 745 BM_InOm pour la tête par approximation et 214 afférences tactiles du notum pour le thorax. Si ces deux dernières catégories manquent, la plume signale le recours aux entrées antennaires.

Le goût amer utilise les 38 cellules annotées LB1a à LB1d. La sensibilité à l’amer est proposée dans [Tastekin et al., prépublication de 2025, fig. 2G](https://doi.org/10.1101/2025.08.25.671814). Le contact des pattes est transposé à ces cellules labellaires. En leur absence, le jeu signale une entrée directe sur PPL1. Après une réponse mesurée, une règle du jeu active le mécanisme aversif PPL1 existant en dehors des protocoles automatiques. Cette règle ne démontre aucune voie directe LB1 vers PPL1. Le retrait réduit temporairement la recherche de sucre sans modifier artificiellement l’indice MBON.

Les décharges sont celles du modèle LIF sur le graphe fourni. Les intensités, distances, mouvements de retrait, sursauts et gestes de toilettage sont des approximations animées à partir des réponses sensorielles et motrices. Les réglages sont des unités du jeu. Sans données chargées, aucune réponse neuronale n’est revendiquée.

## Essayer l’apprentissage

Ouvre le panneau avec **N**. Laisse la vidéo à l’arrêt et les effets désactivés pour comparer les réponses. Sélectionne A, lance **6** et attends la fin des cinq associations. Teste A avec **7**. Attends trois secondes puis passe à B avec **3** et teste à nouveau. L’indice sous les boutons mesure une différence de taux en Hz. Répéter A sans sucre réduit la réponse.

| Touche | Fonction |
| --- | --- |
| N | Ouvrir ou fermer le panneau |
| 3 | Passer au stimulus suivant parmi graves pulsés, médium, impulsions, antenne, aile et patte |
| 4 | Présenter le stimulus, avec possibilité de récompense manuelle |
| 5 | Donner la goutte de sucre après le stimulus, de préférence à +2 s |
| 6 | Lancer ou interrompre cinq essais à 10 s d’intervalle avec sucre à +2 s |
| 7 | Tester le stimulus seul |
| 8 | Effacer la mémoire et arrêter le protocole |
| 9 | Auto, Manuel avec curseur, Léger, sans perte de mémoire |

La mémoire reste dans le Worker jusqu’au rechargement, ou à l’effacement. Un nouvel essai remplace l’essai en cours. Laisse trois secondes pour que l’extinction s’applique. Les délais sont exprimés en temps simulé. Un onglet suspendu ou un appareil surchargé peut les rallonger.

## Jouer à la première personne

Clique dans la salle pour capturer la souris, puis vise et clique. Échap libère le pointeur. Le glisser tactile et les boutons de l’interface permettent aussi de jouer.

| Commande | Fonction |
| --- | --- |
| ZQSD (WASD sur clavier anglais), Maj | Marcher, courir |
| G | Afficher ou masquer le pavé de déplacement |
| E | Toucher la mouche ou appliquer la sélection |
| 1 / 2 / 0 | Choisir le calmant, le sensibilisant ou la cocaïne simulée (violet) |
| X | Annuler l’effet et reposer la sélection |
| F | Libérer ou attacher la mouche |
| C | Passer du casque aux enceintes quand elle est attachée |
| V | Dérouler ou remonter l’écran |
| M / O | Agrandir le moniteur ou ouvrir un OBJ local |
| L | Analyser le son de l’onglet ou arrêter le partage |
| R | Régler le lecteur à 100 % |
| K / Y / J | Lecture ou pause, lecteur en grand, fermeture |
| B / P / H | Ambiance de la lampe, plein écran, aide |

Les trois effets montent en trois secondes, restent actifs environ une minute puis s’estompent. Une nouvelle injection remplace la précédente. Les tracés du moniteur indiquent l’audition, la vision, le toucher, le mouvement et l’éveil. Ils pilotent l’animation. En vol, le casque reste sur la table et les enceintes prennent le relais.

**Seringue violette · Cocaïne simulée**. Clique sur la seringue ou appuie sur **0**, puis vise la mouche et clique ou utilise **E**. Sur mobile et en mode 2D, touche **Cocaïne** puis **Injecter**. **X** interrompt la stimulation. L’effet dure 64 secondes au total. Il ajoute des impulsions par salves aux groupes moteurs des pattes et des ailes. L’entrée sonore renforce ces salves. La courbe Motricité indique les décharges calculées. Sans réseau, le mouvement est animé directement. Ces paramètres sont des choix de jeu, sans équivalence pharmacologique.

## Vidéo et son

Colle un lien YouTube (watch, youtu.be, shorts ou live), puis valide avec Entrée ou ▶. Utilise V pour projeter la vidéo dans la pièce, et Y pour accéder aux commandes intégrées si le navigateur bloque le démarrage. L’écran et la vue agrandie utilisent le même lecteur. Le mode casque ou enceintes modifie les animations de la salle. Le périphérique de sortie est géré par le système.

Le mode « audio simulé » utilise l’état de lecture et le volume. Sur un navigateur compatible, choisis « Écouter l’onglet », puis partage cet onglet avec son audio. Le navigateur demande également l’accès à l’image. Le jeu analyse le son localement, sans enregistrer le flux, le transmettre ou le rediffuser. Arrêter le partage rétablit le mode simulé.

## Modèle JRC2018Unisex

La correspondance des cinq bandes avec les groupes est illustrative. Le maillage ne contient ni synapses ni correspondance spatiale avec les body ID MaleCNS. Le bouton OBJ local charge le modèle avec OBJLoader, le centre et l’ajuste au bocal. Les cinq bandes colorées correspondent aux courbes du jeu. Le fichier reste sur l’appareil.

Pour un chargement automatique sur GitHub Pages, placer le modèle autorisé à la racine sous le nom exact `cerveau.obj`. Lors de la publication native depuis main, Jekyll inscrit le fichier présent dans `assets.txt`. En son absence, le bocal reste vide.

## Données et limites

Données : MaleCNS v1.0 (FlyEM, HHMI Janelia ; Cambridge Drosophila Connectomics Group, MRC LMB ; Google Research). Berg et al. 2026, Cell 189(18):5504-5526. CC BY 4.0

[Tables originales](https://male-cns.janelia.org/download) · [Licence](https://creativecommons.org/licenses/by/4.0/) · [Rapport par groupe](data/full/report.json)

Le jeu compte **164 606 neurones, 6 234 901 paires orientées et 89 722 750 synapses**. Parmi les 211 577 annotations, 46 455 n’ont pas le statut Traced et 516 corps tracés n’ont pas de superclasse. Tous les corps tracés ayant une superclasse sont inclus, même les classes provisoires et les cellules sans paire à cinq synapses. Le rapport donne les effectifs par classe et les cellules connectées par groupe. Les 14 groupes du cœur et les 2 000 relais reprennent l’ordre du mode Léger. Les suivants sont triés par force du meilleur chemin à deux arcs, puis degré et body ID. Les cibles sont triées dans chaque ligne.

Le CSR contient offsets et destinations Uint32, puis comptes Uint16, little-endian. Le gzip de 19 990 130 octets est découpé en sept parties. Les colonnes de métadonnées et les tables de chaînes occupent 2 196 136 octets compressés. Les champs somaSide et somaLocation sont utilisés lorsqu’ils sont renseignés. Les 139 652 positions sont celles de la table d’annotations. Les autres points sont regroupés par superclasse dans une bande non anatomique. La fiche donne les partenaires sortants principaux du réseau actif. Le mode Léger utilise les anciens fichiers de 614 377 octets sans positions ni latéralité. Lors du passage de Léger au réseau complet, la mémoire est transférée mais l’état électrique transitoire repart au repos.

Auto part du réseau complet ou de la dernière taille stable. Avec moins de 30 images/s et plus de 50 % de charge du calcul, la taille baisse de 15 %, ou de 40 % sous 20 images/s. Le retard de calcul peut aussi déclencher une baisse. La remontée de 10 % nécessite cinq secondes à 45 images/s ou plus et moins de 60 % de charge. Les tailles ayant provoqué une baisse sont bloquées une minute. Les mesures sont suspendues pendant les transitions, en plein écran et hors focus. Le curseur conserve au minimum les 7 140 neurones du cœur. Le mode Léger conserve aussi les relais. Le CPU utilise une liste d’actifs et applique la décroissance accumulée au réveil des neurones sous le seuil.

### Déplacement et capteurs

F libère la mouche. F ou un clic sur son corps sans seringue la ramène. T active le suivi. L’impulsion de départ utilise DNp01. Le virage compare les sorties latéralisées de pattes et DNa02. MDN déclenche la marche arrière. Les annotations contiennent deux DNp01, deux DNa02 et quatre MDN. Voir [Rayshubskiy et al., contrôle du virage](https://doi.org/10.1101/2020.04.04.024703) et [Bidaye et al., marche arrière](https://doi.org/10.1126/science.1249964). Les commandes d’exploration, la poussière, les buts, la posture et les virages sont des approximations de jeu. Les pieds utilisent deux segments en tripode. Les collisions sont des volumes simplifiés. Le modèle peut se poser sur les dessus des volumes et le sol. La marche verticale, les contacts de chaque doigt et les étages individuels des étagères ne sont pas simulés.

U ouvre le laboratoire. Vision montre deux rendus de tête en facettes. Choisis Barres RVB puis Yeux dans le lecteur. Figer suspend le défilement. Fichier ouvre une vidéo locale. Seules les mires et les vidéos locales donnent accès aux pixels réels de la source. Pour YouTube, Audio → image projette une approximation sonore. [Diagnostic, mesures et images](VISION.md). La réponse de fuite reste dépendante des décharges. Le suivi optique et la géométrie des facettes sont approximatifs.

Deux bocaux de la rangée centrale ou les boutons DM1 et VA2 produisent deux composantes simulées d’une même odeur de vinaigre. [Semmelhack et Wang, 2009](https://doi.org/10.1038/nature07983) associent ces glomérules à l’attraction au vinaigre. Les entrées ORN_DM1 et ORN_VA2 passent par les connexions disponibles, sans adaptateur KC. Le compteur affiche les ORN, les PN DM1_lPN et VA2_adPN, puis les KC de tout le réseau. Ces totaux ne prouvent ni causalité ni apprentissage olfactif. Les groupes olfactifs peuvent être absents aux petites tailles.

### Expériences et médias

- U donne accès aux protocoles A+ et B−, discrimination, extinction et inversion. Le graphe représente la valence de chaque essai. La punition stimule PPL1. Les cibles dominées par les PPL1 subissent la dépression, avec récupération partielle des poids opposés. Les coefficients sont des conventions de jeu.
- Le panneau cible un type exact ou un groupe. Une intervention remplace la précédente. Le chant déclenche directement pIP10. Aucune correspondance certaine du libellé P1 n’a été établie. Le son synthétique et l’extension d’aile sont conditionnés par pIP10 et une activité motrice des ailes.
- L’électrode rend un événement par fenêtre, avec hauteur par superclasse et côté du soma. Le CSV et le curseur conservent jusqu’à une minute de mesures pendant que le panneau est ouvert. Le curseur relit les taux, sans rejouer la scène. IndexedDB et JSON sauvegardent les efficacités apprises, sans l’état électrique ni les protocoles.
- Cinéma alterne trois cadrages. Photo capture le canevas WebGL. Filmer utilise MediaRecorder avec les sons produits par le laboratoire. Le lecteur YouTube et les éléments HTML restent hors capture.

### Simulation et approximations

- [Shiu et al., Nature 2024](https://doi.org/10.1038/s41586-024-07763-9) et [code des auteurs](https://github.com/philshiu/Drosophila_brain_model/blob/main/model.py). LIF à décroissance exponentielle exacte, pas de 1 ms, repos et réinitialisation −52 mV, seuil −45 mV, constantes membranaire et synaptique 20 et 5 ms, période réfractaire et délai arrondis à 2 ms. Pour limiter la saturation après récompense, le gain des sorties des cellules ajoutées au-delà de 9 140 est multiplié par 0,25. Les comptes sont inchangés. Avant ce facteur, chaque synapse apporte 0,275 mV au courant synaptique exprimé en équivalent de tension.
- Le JSON conserve predicted_nt et consensus_nt. Nous utilisons le consensus fourni, notamment pour les KC cholinergiques dont la prédiction brute est souvent dopaminergique. Acétylcholine positive, GABA et glutamate négatifs. Dopamine, sérotonine et octopamine sont traitées comme modulatrices, sans courant direct. PAM et PPL1 modulent la mémoire. Les 2 957 consensus incertains, 166 absents et 5 904 histaminergiques restent sans courant sortant.
- L’entrée externe est déterministe. Niveau, basses et pics pilotent les JO auditifs. Les trois sons WebAudio utilisent leurs enveloppes de commande. Les clics ciblent JO de toilettage, aile ou patte du VNC. Hors aile et patte, le contact est affecté à l’antenne. Les deux rétines détectent mouvement, changements lumineux et chromatiques et expansion. Le courant par type est approximatif. Le sucre stimule directement les PAM et les LB3b/c, associés au sucré d’après [Tastekin et al., prépublication 2025, fig. 2](https://doi.org/10.1101/2025.08.25.671814). Cette attribution reste probable.
- Aucune paire directe des entrées choisies vers les KC ne subsiste. Un **adaptateur approximatif** répartit les six stimuli de jeu en motifs disjoints de 254 KC sur 4 063, déterminés par hachage du body ID. Chaque motif reçoit des impulsions synchrones à 20 Hz pendant 800 ms. Le flux vidéo continu ne sert pas à reconnaître les sons appris.
- Les compartiments sont estimés par les connexions directes des DAN vers les MBON, en retenant les cibles où les synapses PAM dépassent celles des PPL1. Quand les PAM de récompense déchargent dans les 3 s, l’efficacité des arcs existants KC → MBON ciblés est multipliée par 0,56 si le KC a déchargé dans les 2,5 s précédentes pendant l’essai. Les comptes anatomiques restent intacts. Sans sucre, les arcs actifs récupèrent 36 % de leur déficit. L’oubli exponentiel a une constante de 30 min. Ces coefficients relèvent du jeu.
- [Aso et al., eLife 2014, fig. 2–5](https://doi.org/10.7554/eLife.04580). L’indice sur 800 ms soustrait la moyenne des MBON01/03/04/05/06 à celle des MBON11/12. C’est une approximation de valence à partir d’ensembles expérimentaux. La tête et la trompe réagissent au-dessus de 4 Hz. La goutte provoque aussi une réponse immédiate.
- Les cinq courbes indiquent les moyennes sur 50 ms pour les JO auditifs, types visuels présents (moyenne des taux par type), entrées tactiles, motoneurones et ensemble du réseau. Les hauteurs des courbes sont normalisées par groupe. Le raster échantillonne les décharges. Le calmant et le sensibilisant modifient le seuil et l’inhibition. La cocaïne simulée agit uniquement par stimulation motrice. Ces effets sont des règles de jeu.

## Reproduire et vérifier

Dans GitHub Actions, lancer **Rebuild MaleCNS subset** sur main. Le workflow manuel télécharge les trois Feather, construit les fichiers, exécute le test Node et fournit un artefact. Cocher commit pour pousser les données modifiées. Le jeton GitHub Actions doit pouvoir écrire dans le dépôt. Un push du jeton automatique peut nécessiter un déploiement Pages séparé.

En local, depuis la racine avec Python 3.12 et Node 24, exécuter `python -m pip install numpy pandas pyarrow`, puis `python tools/build_subset.py`. Le script lit les poids par lots PyArrow. Les fichiers sources restent dans `.cache` ou le dossier indiqué par `MALECNS_CACHE`. Aucun fichier de synapses individuelles n’est utilisé.

`node tools/test_learning.mjs` fonctionne avec les fichiers publiés dans data/full. Il contrôle l’intégrité, l’activation des KC, des PAM et des neurones gustatifs, l’écart entre A et B, l’extinction et l’effacement à 7 140, 82 303 et 164 606 neurones.

Exécuter aussi `node tools/bench.mjs` et `node tools/test_motion.mjs`. Le second teste dix minutes de mécanique avec des commandes issues de fenêtres neuronales et des alternances de test.

Pour les objets, exécuter `node tools/test_kit.mjs` avec Node 22 ou 24. Le test couvre aussi le fichier Léger et compare les poids appris avant et après le rangement. Pour tester la salle dans Chromium, installer Playwright avec `npm install --no-save playwright` puis `npx playwright install chromium`. Lancer `python3 -m http.server 8000` dans un terminal et `node tools/test_objects.cjs` dans un autre. La variable SITE permet de tester une URL publiée avec sa barre finale. CHROMIUM peut désigner un exécutable existant.

## Développement

Depuis la racine, lancer `python3 -m http.server 3000` et ouvrir http://localhost:3000/ dans un navigateur avec WebGL 2. Un serveur statique simple prend en charge l’import manuel. La liste automatique des fichiers OBJ nécessite Jekyll.

Three.js 0.160.0 et ses extensions (MIT) sont chargés via jsDelivr. Le lecteur YouTube en mode de confidentialité avancé est chargé uniquement après validation d’un lien.

## Dépendances au démarrage

Three.js 0.160.0, les quatre modules complémentaires et [la licence MIT](vendor/three/LICENSE) sont servis par Pages dans `vendor/three/`. Pour comparer les six empreintes SHA-256 aux fichiers du paquet officiel, exécuter `npm install --ignore-scripts --no-save three@0.160.0` puis `node tools/check_vendor.mjs`. Aucun paquet npm ne doit être installé pour utiliser le site publié.

Le démarrage utilise des polices système, des textures générées, le noyau Wasm local et les données du dépôt. La décompression repose sur DecompressionStream du navigateur. Les requêtes pour assets.txt et le maillage facultatif sont asynchrones. Le lecteur ne contacte YouTube qu’après validation d’un lien. Le lien du README dans l’aide est une simple navigation.
