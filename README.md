# ERTA — Bloc opératoire 07

[Explorer la salle en 3D](https://notibopingty91.github.io/erta/)

Décor d’horreur fictif généré dans le navigateur. Les objets et la mouche sont modélisés en Three.js. La mouche réagit à cinq signaux de jeu simulés. Les effets et les zones lumineuses du cerveau sont fictifs.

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

Le bouton OBJ local charge le modèle avec OBJLoader, le centre et l’ajuste au bocal. Les cinq bandes colorées correspondent aux courbes du jeu. Le fichier reste sur l’appareil.

Pour un chargement automatique sur GitHub Pages, placer le modèle autorisé à la racine sous le nom exact `cerveau.obj`. Lors de la publication native depuis main, Jekyll inscrit le fichier présent dans `assets.txt`. En son absence, le bocal reste vide.

## Développement

Depuis la racine, lancer `python3 -m http.server 3000` et ouvrir http://localhost:3000/ dans un navigateur avec WebGL 2. Un serveur statique simple prend en charge l’import manuel. L’inventaire automatique nécessite Jekyll.

Three.js 0.160.0 et ses extensions (MIT) sont chargés via jsDelivr. Le lecteur YouTube en mode de confidentialité avancé est chargé uniquement après validation d’un lien.
