# HTML
## HTML and JavaScript Integration

### Overview
L'intégration entre l'HTML et le JavaScript régit le comportement dynamique et l'interactivité d'une page web [1]. Alors que l'HTML définit la structure statique du document, le JavaScript manipule l'arbre DOM (Document Object Model) pour répondre aux actions de l'utilisateur, effectuer des requêtes asynchrones et modifier le contenu à la volée [1] [2].

### Core Concepts & Terminology
*   **Le DOM (Document Object Model)** : L'interface de programmation standardisée représentant le document HTML sous forme d'arbre d'objets manipulables par JavaScript [1].
*   **Script Bloquant** : Par défaut, lorsqu'un navigateur rencontre une balise `<script>`, il interrompt le parsing du document HTML pour télécharger et exécuter le script, ce qui ralentit le chargement de la page [2].
*   **Scripts Asynchrones (`async` / `defer`)** : Attributs modernes permettant de contrôler le téléchargement et l'exécution des scripts de manière non bloquante [2].

### Comparison of Script Loading Attributes

| Attribut | Téléchargement du Script | Exécution du Script | Garantit l'Ordre d'Exécution | Bloque le Rendu HTML |
| :--- | :--- | :--- | :---: | :---: |
| **Par défaut** (`<script src="...">`) | Immédiat (interrompt le parsing) [2]. | Immédiat après téléchargement [2]. | Oui | **Oui** [2]. |
| **`async`** | En parallèle du parsing HTML [2]. | Immédiat après téléchargement [2]. | Non | **Oui** (pendant l'exécution) [2]. |
| **`defer` (Recommandé)** | En parallèle du parsing HTML [2]. | **Après** la fin complète du parsing [2]. | **Oui** | **Non** [2]. |
| **`type="module"`** | En parallèle du parsing HTML (comportement `defer` natif) [2]. | **Après** la fin complète du parsing [2]. | Oui | **Non** [2]. |

### Syntax & Code Examples

#### 1. Intégration Recommandée de Scripts en Production

```html
<!DOCTYPE html>
<html lang="fr-FR">
<head>
    <meta charset="UTF-8">
    <title>Intégration HTML et JavaScript</title>
    
    <!-- Script d'analyse tiers (indépendant, chargé en asynchrone) -->
    <script src="https://analytics.example.com/tracker.js" async></script>

    <!-- Script applicatif principal (dépend du DOM, chargé de manière différée) -->
    <script src="assets/js/app.js" defer></script>
</head>
<body>
    <button type="button" id="action-btn">Cliquez-moi</button>
    <p id="message-output"></p>
</body>
</html>
```

#### 2. Manipulation Sémantique du DOM en JavaScript (`app.js`)

```javascript
// S'assure que le script s'exécute lorsque le DOM est prêt (géré nativement par defer)
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('action-btn');
    const output = document.getElementById('message-output');

    if (btn && output) {
        btn.addEventListener('click', () => {
            // Modification sécurisée du texte du DOM
            output.textContent = "Le bouton a été cliqué avec succès !";
            output.classList.add('success');
        });
    }
});
```

### Best Practices & Common Mistakes
*   **Bannir les gestionnaires d'événements en ligne** : Évitez absolument d'écrire des attributs comme `<button onclick="doSomething()">`. Cela brise la séparation des rôles, pose des problèmes de sécurité majeurs (CSP) et rend le code impossible à déboguer ou à tester. Utilisez des écouteurs d'événements en JavaScript (`addEventListener`) [1].
*   **Utiliser `textContent` au lieu de `innerHTML` pour le texte brut** : Lorsque vous injectez des données textuelles provenant de l'utilisateur dans le DOM, utilisez impérativement `element.textContent` ou `element.innerText`. L'utilisation d'`innerHTML` avec des données non nettoyées ouvre une faille de sécurité majeure de type **XSS (Cross-Site Scripting)**.
*   **Préférer `defer` à un positionnement en bas de page** : Historiquement, les développeurs plaçaient les scripts juste avant la balise fermante `</body>` pour éviter de bloquer le rendu. L'utilisation de `<script defer>` dans le `<head>` est désormais la méthode moderne recommandée, car elle permet au navigateur de commencer le téléchargement du script beaucoup plus tôt, tout en garantissant une exécution sûre après le parsing complet du document [2].

### References
*   [1] [MDN Web Docs - JavaScript basics](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/What_is_JavaScript)
*   [2] [MDN Web Docs - Script Element Reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script)
