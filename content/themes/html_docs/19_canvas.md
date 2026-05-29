# HTML
## Canvas

### Overview
L'élément `<canvas>` fournit une zone graphique bitmap résoluble par script, permettant de dessiner des graphiques 2D, des animations, des jeux vidéo ou de manipuler des images à la volée via JavaScript [1]. Introduit à l'origine par Apple, il fait désormais partie intégrante du standard vivant HTML et bénéficie d'une accélération matérielle complète sur l'ensemble des navigateurs modernes [1].

### Core Concepts & Terminology
*   **La Grille de Coordonnées (Canvas Grid)** : L'espace de dessin par défaut où l'origine `(0,0)` se situe dans le coin supérieur gauche [2].
*   **Le Contexte de Rendu (Rendering Context)** : L'objet JavaScript qui fournit les méthodes de dessin réelles. Le contexte le plus commun est `'2d'` [1].
*   **Dimensions Intrinsèques vs Dimensions CSS** : Le `<canvas>` possède deux ensembles de dimensions. Les attributs HTML `width` et `height` définissent la taille de la grille de pixels réelle du canvas, tandis que les styles CSS définissent sa taille d'affichage à l'écran [1].

```
┌──────────────────────────────────────────────┐ (width="300")
│ (0,0)                                        │
│   ┌───┐                                      │
│   │   │  Rectangle dessiné à (20, 20)        │
│   └───┘                                      │
│                                              │
│                                   (300, 150) │
└──────────────────────────────────────────────┘ (height="150")
```

### Important Elements & Attributes

| Élément / Attribut | Rôle Fonctionnel | Valeur par Défaut | Recommandation de Production |
| :--- | :--- | :--- | :--- |
| `<canvas>` | Élément conteneur graphique [1]. | Aucun | Toujours inclure du contenu alternatif de repli à l'intérieur [1]. |
| `width` | Largeur de la grille de pixels du canvas [1]. | `300` | Définir via l'attribut HTML, pas via CSS [1]. |
| `height` | Hauteur de la grille de pixels du canvas [1]. | `150` | Définir via l'attribut HTML, pas via CSS [1]. |

### Syntax & Code Examples

#### 1. Initialisation et Dessin de Formes de Base (2D)

```html
<!-- Canvas avec dimensions explicites et texte alternatif d'accessibilité -->
<canvas id="my-chart" width="400" height="200">
    <p>Ce graphique montre la progression de nos ventes. Le serveur SRV-01 est en hausse de 15%.</p>
</canvas>

<script>
const canvas = document.getElementById('my-chart');
// Récupération du contexte de rendu 2D
const ctx = canvas.getContext('2d');

if (ctx) {
    // 1. Dessiner un rectangle plein (bleu)
    ctx.fillStyle = 'rgba(0, 102, 204, 0.8)';
    ctx.fillRect(10, 10, 150, 80);

    // 2. Dessiner un rectangle vide (contour rouge)
    ctx.strokeStyle = '#ff0000';
    ctx.lineWidth = 4;
    ctx.strokeRect(200, 10, 150, 80);

    // 3. Dessiner un tracé personnalisé (une ligne brisée)
    ctx.beginPath();
    ctx.moveTo(10, 150);  // Point de départ
    ctx.lineTo(150, 180); // Deuxième point
    ctx.lineTo(300, 120); // Troisième point
    ctx.strokeStyle = '#33cc33';
    ctx.lineWidth = 3;
    ctx.stroke();         // Applique le tracé
}
</script>
```

### Best Practices & Common Mistakes
*   **Ne pas confondre les dimensions HTML et CSS** : Si vous définissez la taille du canvas uniquement en CSS (ex. `canvas { width: 600px; height: 300px; }`) sans définir les attributs HTML `width` et `height`, le navigateur étirera la grille par défaut de 300x150 pixels pour l'adapter à la taille CSS. Cela provoquera un rendu flou et pixelisé. Définissez toujours les dimensions réelles dans l'HTML [1].
*   **Gérer les écrans Retina (HiDPI)** : Sur les écrans à haute densité de pixels, les dessins sur canvas peuvent apparaître flous. Pour corriger cela, vous devez multiplier la largeur et la hauteur intrinsèques du canvas par le ratio de pixels de l'appareil (`window.devicePixelRatio`), puis réduire l'affichage à la taille voulue via CSS.
*   **Libérer la mémoire** : Si vous effectuez des animations complexes ou des rendus répétés (via `requestAnimationFrame`), veillez à effacer le canvas à chaque image (`ctx.clearRect()`) et à détruire les objets inutilisés pour éviter les fuites de mémoire.

### Accessibility Considerations
L'élément `<canvas>` est une boîte noire visuelle pour les lecteurs d'écran. Tout texte ou graphique dessiné à l'intérieur n'existe pas dans le DOM et ne peut pas être lu par les technologies d'assistance. Il est donc impératif de placer un contenu alternatif textuel riche ou un tableau de données équivalent à l'intérieur des balises `<canvas>...</canvas>` [1]. Le navigateur affichera le canvas aux utilisateurs voyants, tandis que le lecteur d'écran lira le contenu alternatif aux utilisateurs malvoyants [1].

### References
*   [1] [MDN Web Docs - Canvas API Tutorial](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial)
*   [2] [MDN Web Docs - Canvas Element Reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/canvas)
