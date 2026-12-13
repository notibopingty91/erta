# ERTA — Bloc opératoire 07

[Explorer la salle en 3D](https://notibopingty91.github.io/erta/)

Décor d’horreur fictif généré dans le navigateur. Les objets et la mouche sont modélisés en Three.js. La mouche est pilotée par une simulation électrique sur un extrait du connectome anatomique MaleCNS v1.0. Les courbes proviennent des décharges calculées. La géométrie OBJ est indépendante du réseau et ses zones colorées servent de légende visuelle.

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
| 9 | Basculer entre 9 140 et 7 140 neurones et réinitialiser la simulation |

La mémoire reste dans le Worker jusqu’au rechargement, au changement de taille ou à l’effacement. Un nouvel essai remplace l’essai en cours. Laisse trois secondes pour que l’extinction s’applique. Les délais sont exprimés en temps simulé. Un onglet suspendu ou un appareil surchargé peut les rallonger.

## Jouer à la première personne

Clique dans la salle pour capturer la souris, puis vise et clique. Échap libère le pointeur. Le glisser tactile et les boutons de l’interface permettent aussi de jouer.

| Commande | Fonction |
| --- | --- |
| ZQSD (WASD sur clavier anglais), Maj | Marcher, courir |
| G | Afficher ou masquer le pavé de déplacement |
| E | Toucher la mouche ou appliquer la sélection |
| 1 / 2 | Prendre le calmant ou le sensibilisant sur le chariot |
| X | Annuler l’effet et reposer la sélection |
| F | Libérer ou attacher la mouche |
| C | Passer du casque aux enceintes quand elle est attachée |
| V | Dérouler ou remonter l’écran |
| M / O | Agrandir le moniteur ou ouvrir un OBJ local |
| L | Analyser le son de l’onglet ou arrêter le partage |
| R | Régler le lecteur à 100 % |
| K / Y / J | Lecture ou pause, lecteur en grand, fermeture |
| B / P / H | Ambiance de la lampe, plein écran, aide |

Les deux effets montent en trois secondes, restent actifs environ une minute puis s’estompent. Les tracés du moniteur indiquent l’audition, la vision, le toucher, le mouvement et l’éveil. Ils pilotent l’animation. En vol, le casque reste sur la table et les enceintes prennent le relais.

## Vidéo et son

Colle un lien YouTube (watch, youtu.be, shorts ou live), puis valide avec Entrée ou ▶. Utilise V pour projeter la vidéo dans la pièce, et Y pour accéder aux commandes intégrées si le navigateur bloque le démarrage. L’écran et la vue agrandie utilisent le même lecteur. Le mode casque ou enceintes modifie les animations de la salle. Le périphérique de sortie est géré par le système.

Le mode « audio simulé » utilise l’état de lecture et le volume. Sur un navigateur compatible, choisis « Écouter l’onglet », puis partage cet onglet avec son audio. Le navigateur demande également l’accès à l’image. Le jeu analyse le son localement, sans enregistrer le flux, le transmettre ou le rediffuser. Arrêter le partage rétablit le mode simulé.

## Modèle JRC2018Unisex

La correspondance des cinq bandes avec les groupes est illustrative. Le maillage ne contient ni synapses ni correspondance spatiale avec les body ID MaleCNS. Le bouton OBJ local charge le modèle avec OBJLoader, le centre et l’ajuste au bocal. Les cinq bandes colorées correspondent aux courbes du jeu. Le fichier reste sur l’appareil.

Pour un chargement automatique sur GitHub Pages, placer le modèle autorisé à la racine sous le nom exact `cerveau.obj`. Lors de la publication native depuis main, Jekyll inscrit le fichier présent dans `assets.txt`. En son absence, le bocal reste vide.

## Données et limites

Données : MaleCNS v1.0 (FlyEM, HHMI Janelia ; Cambridge Drosophila Connectomics Group, MRC LMB ; Google Research). Berg et al. 2026, Cell 189(18):5504-5526. CC BY 4.0

[Tables originales](https://male-cns.janelia.org/download) · [Licence](https://creativecommons.org/licenses/by/4.0/) · [Rapport par groupe](data/malecns-subset/report.json)

L’extraction vérifie les empreintes des trois tables de corps et de paires. Elle garde les superclasses neuronales retenues et les corps Traced, exclut les labels Orphan, Leaves et Glia, puis conserve les paires d’au moins cinq synapses. Les 2 000 relais sont choisis sur des chemins de deux arcs entre membres des groupes, selon le plus faible des deux nombres de synapses, en privilégiant une voie par entrée sensorielle lorsque possible. Le mode compact omet ces relais. Les effectifs décrivent une sélection, pas un recensement de chaque modalité.

Le mode étendu contient **9 140 neurones**, **260 622 paires orientées** et **5 880 031 synapses**. 66 neurones n’ont plus de paire dans cette sélection. Les deux fichiers gzip totalisent 614 377 octets. Le Worker utilise DecompressionStream puis vérifie l’empreinte SHA-256 du CSR. Le format little-endian contient les offsets Uint32[n+1], les destinations Uint16[m] puis les comptes Uint16[m]. Les indices suivent les lignes du JSON. Si le réseau est indisponible, le bandeau annonce le repli sur le modèle fictif sans apprentissage.

### Simulation et approximations

- [Shiu et al., Nature 2024](https://doi.org/10.1038/s41586-024-07763-9) et [code des auteurs](https://github.com/philshiu/Drosophila_brain_model/blob/main/model.py). LIF homogène, Euler à 0,2 ms, repos et réinitialisation −52 mV, seuil −45 mV, constantes membranaire et synaptique 20 et 5 ms, période réfractaire 2,2 ms et délai 1,8 ms. Chaque synapse anatomique apporte 0,275 mV au courant synaptique exprimé en équivalent de tension.
- Le JSON conserve predicted_nt et consensus_nt. Nous utilisons le consensus fourni, notamment pour les KC cholinergiques dont la prédiction brute est souvent dopaminergique. Acétylcholine positive, GABA et glutamate négatifs. Dopamine, sérotonine et octopamine sont traitées comme modulatrices, sans courant direct. Seule la modulation PAM est implémentée. 287 consensus incertains et 25 absents restent sans courant sortant.
- L’entrée externe est déterministe. Niveau, basses et pics pilotent les JO auditifs. Les trois sons WebAudio utilisent leurs enveloppes de commande. Les clics ciblent JO de toilettage, aile ou patte du VNC. Hors aile et patte, le contact est affecté à l’antenne. L’écran baissé stimule LPLC2 sans analyser l’image. Le sucre stimule directement les PAM et les LB3b/c, associés au sucré d’après [Tastekin et al., prépublication 2025, fig. 2](https://doi.org/10.1101/2025.08.25.671814). Cette attribution reste probable.
- Aucune paire directe des entrées choisies vers les KC ne subsiste. Un **adaptateur approximatif** répartit les six stimuli de jeu en motifs disjoints de 254 KC sur 4 063, déterminés par hachage du body ID. Chaque motif reçoit des impulsions synchrones à 20 Hz pendant 800 ms. Le flux vidéo continu ne sert pas à reconnaître les sons appris.
- Les compartiments sont estimés par les connexions directes des DAN vers les MBON, en retenant les cibles où les synapses PAM dépassent celles des PPL1. Quand les PAM de récompense déchargent dans les 3 s, l’efficacité des arcs existants KC → MBON ciblés est multipliée par 0,56 si le KC a déchargé dans les 2,5 s précédentes pendant l’essai. Les comptes anatomiques restent intacts. Sans sucre, les arcs actifs récupèrent 36 % de leur déficit. L’oubli exponentiel a une constante de 30 min. Ces coefficients relèvent du jeu.
- [Aso et al., eLife 2014, fig. 2–5](https://doi.org/10.7554/eLife.04580). L’indice sur 800 ms soustrait la moyenne des MBON01/03/04/05/06 à celle des MBON11/12. C’est une approximation de valence à partir d’ensembles expérimentaux. La tête et la trompe réagissent au-dessus de 4 Hz. La goutte provoque aussi une réponse immédiate.
- Les cinq courbes indiquent les moyennes sur 50 ms pour les JO auditifs, LPLC2, entrées tactiles, motoneurones et ensemble du réseau. Les hauteurs des courbes sont normalisées par groupe. Le raster montre jusqu’aux 300 premières décharges par fenêtre et les trois neurones les plus actifs ont leur type et leur body ID. Les descendants déclenchent les sursauts. Les motoneurones modulent ailes et pattes. Le vol, les gestes et les seringues sont des mécaniques d’animation. Les effets changent le seuil de ±3 mV et l’inhibition de ±55 %, sans prétention pharmacologique.

## Reproduire et vérifier

Dans GitHub Actions, lancer **Rebuild MaleCNS subset** sur main. Le workflow manuel télécharge les trois Feather, construit les fichiers, exécute le test Node et pousse uniquement les données modifiées. Le jeton GitHub Actions doit pouvoir écrire dans le dépôt. Un push du jeton automatique peut nécessiter un déploiement Pages séparé.

En local, depuis la racine avec Python 3.12 et Node 24, exécuter `python -m pip install numpy pandas pyarrow`, puis `python tools/build_subset.py`. Le script lit les poids par lots PyArrow. Les fichiers sources restent dans `.cache` ou le dossier indiqué par `MALECNS_CACHE`. Aucun fichier de synapses individuelles n’est utilisé.

`node tools/test_learning.mjs` fonctionne avec les deux fichiers gzip déjà publiés. Il contrôle l’intégrité, l’activation des KC, des PAM et des neurones gustatifs, l’écart entre A et B, l’extinction et l’effacement dans les deux modes.

## Développement

Depuis la racine, lancer `python3 -m http.server 3000` et ouvrir http://localhost:3000/ dans un navigateur avec WebGL 2. Un serveur statique simple prend en charge l’import manuel. L’inventaire automatique nécessite Jekyll.

Three.js 0.160.0 et ses extensions (MIT) sont chargés via jsDelivr. Le lecteur YouTube en mode de confidentialité avancé est chargé uniquement après validation d’un lien.
