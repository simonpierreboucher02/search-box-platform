# HTML
## HTML APIs and Browser Integration

### Overview
L'HTML5 a transcendé le rôle historique de l'HTML en tant que simple langage de balisage de documents pour en faire une véritable plateforme d'applications web applicatives [1]. La spécification moderne intègre de nombreuses API JavaScript de bas niveau qui s'interfacent directement avec le système d'exploitation et le matériel de l'appareil de l'utilisateur, offrant des fonctionnalités autrefois réservées aux applications natives [1] [2].

### Core Concepts & Terminology
*   **API Web** : Interfaces de programmation fournies par le navigateur permettant d'interagir avec le DOM, le matériel ou le système [1].
*   **Glisser-Déposer (Drag and Drop)** : API native permettant de sélectionner des éléments à la souris ou au doigt et de les déplacer vers une autre zone de la page [3].
*   **Géolocalisation** : API permettant à l'application web de demander l'accès aux coordonnées géographiques réelles de l'appareil (GPS, Wi-Fi, IP).
*   **Stockage Local (Web Storage)** : Mécanismes de stockage de données clé-valeur directement dans le navigateur (`localStorage` et `sessionStorage`).

### Important HTML APIs & Interfaces

| Nom de l'API | Éléments / Objets Clés | Rôle Fonctionnel | Cas d'Usage Typique |
| :--- | :--- | :--- | :--- |
| **Drag and Drop** | Attribut `draggable`, événements `dragstart`, `dragover`, `drop` [3]. | Permet de glisser-déposer des éléments ou des fichiers [3]. | Tableaux Kanban (Trello-like), téléversement de fichiers [3]. |
| **Geolocation** | `navigator.geolocation` | Récupère la position géographique de l'appareil. | Cartographie, recherche de magasins à proximité. |
| **Web Storage** | `window.localStorage`, `window.sessionStorage` | Stocke des données de manière persistante ou temporaire dans le navigateur. | Sauvegarde du panier d'achat, thèmes sombres/clairs. |
| **History API** | `window.history`, `pushState()`, `replaceState()` | Manipule l'historique de navigation et l'URL sans recharger la page. | Routeurs de Single Page Applications (SPA). |

### Syntax & Code Examples

#### 1. Implémentation du Glisser-Déposer Sémantique (Drag and Drop)

```html
<div class="kanban-board">
    <!-- Zone de départ -->
    <div class="column" id="todo-column" ondragover="allowDrop(event)" ondrop="drop(event)">
        <h3>À faire</h3>
        <!-- Élément rendu draggable -->
        <div class="card" id="task-1" draggable="true" ondragstart="drag(event)">
            <p>Rédiger la documentation HTML APIs</p>
        </div>
    </div>

    <!-- Zone de destination -->
    <div class="column" id="done-column" ondragover="allowDrop(event)" ondrop="drop(event)">
        <h3>Terminé</h3>
    </div>
</div>

<script>
function allowDrop(event) {
    event.preventDefault(); // Indispensable pour autoriser le dépôt
}

function drag(event) {
    // Stocke l'ID de l'élément déplacé
    event.dataTransfer.setData("text/plain", event.target.id);
}

function drop(event) {
    event.preventDefault();
    // Récupère l'ID de l'élément déplacé et l'ajoute à la zone de dépôt
    const data = event.dataTransfer.getData("text/plain");
    const draggedElement = document.getElementById(data);
    
    // S'assure que le dépôt se fait dans une colonne valide
    if (event.target.classList.contains('column')) {
        event.target.appendChild(draggedElement);
    }
}
</script>
```

#### 2. Utilisation de l'API de Géolocalisation Native

```html
<button type="button" id="locate-btn">Trouver ma position</button>
<p id="coordinates"></p>

<script>
const btn = document.getElementById('locate-btn');
const output = document.getElementById('coordinates');

btn.addEventListener('click', () => {
    if (!navigator.geolocation) {
        output.textContent = "La géolocalisation n'est pas supportée par votre navigateur.";
        return;
    }

    output.textContent = "Recherche en cours...";

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            output.textContent = `Latitude : ${lat.toFixed(4)}°, Longitude : ${lng.toFixed(4)}°`;
        },
        (error) => {
            output.textContent = `Erreur : ${error.message}`;
        }
    );
});
</script>
```

### Best Practices & Common Mistakes
*   **Toujours vérifier le support de l'API** : Les API modernes peuvent ne pas être disponibles sur les navigateurs anciens ou dans des contextes non sécurisés (HTTP). Vérifiez toujours la présence de l'API avant de l'appeler (ex. `if ('geolocation' in navigator)`).
*   **Sécurité et HTTPS** : La majorité des API puissantes (Géolocalisation, Caméra/Micro, Service Workers) exigent impérativement un contexte sécurisé (**HTTPS**) pour fonctionner en production. En HTTP simple, ces API sont désactivées par le navigateur pour des raisons de sécurité.
*   **Respect de la vie privée** : Demandez l'autorisation de géolocalisation ou d'accès au matériel uniquement suite à une action explicite de l'utilisateur (clic sur un bouton) et non automatiquement au chargement de la page, sous peine de voir la demande bloquée par l'utilisateur ou par les politiques de sécurité du navigateur.

### References
*   [1] [MDN Web Docs - Web APIs Reference](https://developer.mozilla.org/en-US/docs/Web/API)
*   [2] [WHATWG HTML Living Standard - Web Application APIs](https://html.spec.whatwg.org/multipage/webappapis.html)
*   [3] [MDN Web Docs - HTML Drag and Drop API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API)
