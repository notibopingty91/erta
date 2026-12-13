# ERTA — Bloc opératoire 07

[Explorer la salle en 3D](https://notibopingty91.github.io/erta/)

Décor d’horreur fictif généré dans le navigateur. Les objets et la mouche sont modélisés en Three.js. Le casque et les mouvements de la mouche sont des effets visuels.

## Navigation

- Glisser pour tourner, utiliser la molette ou pincer pour zoomer.
- Les flèches et les touches 1 à 4 sélectionnent la vue d’ensemble, la mouche, les instruments ou le bocal.
- Le bouton en forme d’onde active le grésillement de la lampe. Le son est désactivé à l’ouverture.
- Coller un lien YouTube de type watch, youtu.be, shorts ou live et appuyer sur ▶. Le lecteur intégré s’ouvre avec ses commandes et un curseur de volume. Si le navigateur bloque le démarrage sonore, appuyer sur lecture dans la vidéo. Certaines vidéos interdisent l’intégration.

## Modèle JRC2018Unisex

La vue 04 permet d’ouvrir un fichier OBJ local avec OBJLoader. Le fichier reste dans le navigateur. Le modèle est centré et mis à l’échelle dans le bocal.

Pour l’afficher automatiquement sur GitHub Pages, placer le modèle autorisé à la racine sous le nom exact `cerveau.obj`. Lors de la publication native depuis main, Jekyll inscrit le fichier présent dans `assets.txt`. En son absence, le bocal reste vide. La page ne télécharge aucun modèle de remplacement.

## Développement

Depuis la racine, lancer `python3 -m http.server 3000` et ouvrir http://localhost:3000/ dans un navigateur avec WebGL 2. Un serveur statique simple prend en charge l’import manuel. L’inventaire automatique nécessite Jekyll.

Three.js 0.160.0 et ses extensions (MIT) sont chargés via jsDelivr. Le lecteur YouTube en mode de confidentialité avancé est chargé uniquement après validation d’un lien.
