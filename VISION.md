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
