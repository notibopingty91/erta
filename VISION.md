# Enquête sur la vision

## Version f1210305, avant correction

Les numéros de ligne de cette section renvoient à cette révision. Reproduction dans Chromium avec SwiftShader à 1280 × 720, écran baissé, sans son. La mire CSS dans une iframe locale reproduit la séparation des deux rendus sans dépendre de YouTube.

| Statut | Fichier et ligne | Preuve |
|---|---|---|
| Confirmé | projector.js:10,21 et vision.js:35–38 | La fenêtre CSS3D écrit du noir transparent dans WebGL. 618 et 828 pixels à alpha nul sur 3 600. En décalant la mire de 42 px à pose et lumière constantes, les deux PNG restent identiques octet par octet et optic vaut 0. Voir dom-*.png et retina.json de la CI Chromium. |
| Confirmé | vision.js:19–20,48–67 et lab.js:184–185 | Le bouton commande bien la visibilité. Le calcul continue en arrière-plan à 4 Hz maximum, contre 8,33 Hz maximum en mode visible. Il compare seulement la luminance dans ±2 px. |
| Confirmé | specimen.js:196–198, activity.js:142 et vision.js:33–34 | Une fois assise, la mouche tourne la tête vers une ancienne cible décalée. Centre du mur projeté aux pixels (60,19) et (25,24) des yeux de 60 px. Le centre sort du champ utile gauche. |
| Confirmé | activity.js:113, circuit.mjs:204,295, tools/build_subset.py:47, monitor.js:46 | Un minimum artificiel de 15 Hz excite les 185 LPLC2. La courbe donne leur fréquence moyenne de décharge sur 50 ms. Le mouvement de la tête, du décor et de ses lumières peut alimenter le calcul même si la vidéo est invisible. Pendant six échantillons, optic a varié de 7 à 139. |
| Reproduit, origine exacte de la capture non vérifiée | vision.js:66, circuit.mjs:295 | 855 décharges en 50 ms donnent 92,43 Hz. Avec le réseau complet, audio 0,25 et une rampe de commandes visuelles jusqu'au plafond de 150 Hz, on retrouve 92,4 Hz sans aucune vidéo. Le minimum de 15 seul donne en moyenne 4,89 Hz avec ce son. La capture ne contient ni journal des entrées ni historique de la tête. |
| Confirmé | activity.js:120 et specimen.js:195–207 | L'animation lit déjà Vision et les sorties motrices. Dans le test Node, de 0 à 150 Hz de commande, les descendants passent de 85,25 à 311,90 décharges par fenêtre et les moteurs de 0,96 à 14,10 Hz en moyenne. Cette coactivation ne démontre pas à elle seule une causalité via un descendant précis. |

Rejouer avec `node tools/trace_vision.mjs` (entrée, moyennes Vision, descendants, DNp01, motricité, puis 20 fenêtres de Vision) et `node tools/test_retina.cjs` (serveur local sur le port 8000, Playwright installé). Le réglage Auto a réduit le réseau à 59 258 neurones pendant cette première mesure logicielle, à 0,8 image/s. Les tests Node utilisent les 164 606 neurones.

## Source commune

Le bouton Yeux du lecteur et Vision dans le labo partagent le même état. Sélectionner une mire déroule l’écran. Une vidéo locale remplace le média YouTube en cours. Les mires peuvent aussi être utilisées avec le son du lecteur. K suspend la vidéo, Figer arrête le motif.

- Barres RVB, gris, damier, carré, clignotement et fichier local alimentent une texture commune aux trois caméras. Le plan du projecteur écrit en profondeur et les objets plus proches restent devant. Les repères alpha 254 des pixels du plan sont réservés aux cibles hors écran.
- L’iframe YouTube est isolée par la politique de même origine. Region Capture recadre une région composée de l’onglet, y compris les éléments qui la masquent. Le test Chromium a mesuré 445 puis 543 pixels de large pour la même iframe en déplaçant seulement le joueur de 1,4 unité. Une rectification géométrique ne récupère pas les pixels masqués, réduits ou hors champ. Cette option a donc été écartée. Aucun partage vidéo supplémentaire. L’API de recadrage elle-même n’a pas été testée.
- Audio → image projette un égaliseur approximatif commun au joueur et aux yeux. Les niveaux viennent de l’onglet si partagé avec le son, sinon du modèle de lecture et volume. Le lecteur YouTube reste accessible par Y. Le HUD précise la source.

Dans Chromium, la mire WebGL a produit 250/252/267 pixels dominants rouge/vert/bleu à gauche et 267/260/238 à droite lors du premier essai. Le centre de l’écran est revenu aux pixels (39,32) et (21,31). La détection des couleurs est vérifiée aussi sur les hexagones. Les contrôles se trouvent dans `tools/test_retina.cjs`.

## Mesure et réponse

La cible stéréo regroupe deux vues 60 × 60 dans une seule lecture GPU. La cadence visée est de 20 paires/s quand la projection est active ou les yeux visibles, limitée par le rendu. Le calcul compare les pixels visibles sur les deux images successives, cherche les déplacements sur les deux axes jusqu’à 8 pixels, distingue les variations de luminance et de couleur et demande des bords divergents et un changement de surface cohérent pour l’expansion. Assise, la mouche ignore les variations du décor et les images non renouvelées. Libre, elle voit aussi les déplacements de la pièce. Aucun minimum lié à l’écran.

Dans les annotations complètes, T4a/b/c/d comptent respectivement 1 684, 1 690, 1 778 et 1 709 cellules. T5a/b/c/d en comptent 1 664, 1 715, 1 720 et 1 620. LC4 en compte 126, LC11 143 et LPLC2 185. Les suffixes ambigus sont exclus. Les préfixes à 7 140 et 9 140 ne contiennent que LPLC2 parmi ces types. Les autres types LC ne sont pas stimulés directement. Les directions et transitions ON/OFF sont regroupées par type, sans carte des champs récepteurs. LC4 reçoit une combinaison d’expansion, de mouvement et de luminance, LC11 une combinaison de mouvement, couleur et luminance. LPLC2 reçoit l’expansion ou, seul, une approximation globale. La courbe donne la moyenne des fréquences par type présent. L’animation de la tête et des antennes lit directement cette courbe lissée. La propagation aux descendants et aux moteurs est calculée séparément sur le graphe. Ce modèle de jeu ne démontre pas une chaîne causale biologique spécifique.

Chromium local, rendu logiciel, 164 606 neurones fixes, 1 280 × 720, sans son. Gris, barres, arrêt et écran relevé donnent respectivement 0, 47,47, 0 et 0 Hz de Vision en moyenne. L’angle moyen de l’antenne gauche passe de 0 à 0,259 rad. Avec les barres, 0,8 image/s et 107 ms par lecture stéréo. Le test isolé sans mobilier atteint 19,88 paires/s et 7,13 ms par lecture. La salle complète reste sous 15 images/s sur cette machine. Voir les mesures de chaque exécution dans retina.json de la CI.

| Source | Gauche | Droite | Facettes |
|---|---|---|---|
| DOM avant | ![](docs/dom-left.png) | ![](docs/dom-right.png) | ![](docs/dom-facets.png) |
| Mire WebGL après | ![](docs/bars-left.png) | ![](docs/bars-right.png) | ![](docs/bars-facets.png) |
