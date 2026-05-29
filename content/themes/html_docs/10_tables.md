# HTML
## Tables

### Overview
Les tableaux HTML permettent d'afficher des données tabulaires bidimensionnelles de manière structurée et logique [1]. Un tableau sémantiquement correct associe clairement les en-têtes de colonnes et de lignes à leurs données respectives, ce qui est indispensable pour l'accessibilité numérique et la compréhension par les technologies d'assistance [2].

### Core Concepts & Terminology
*   **Données Tabulaires** : Informations organisées sous forme de grille avec des relations logiques entre lignes et colonnes [1].
*   **En-tête de Tableau (`<th>`)** : Cellule définissant le titre d'une colonne ou d'une ligne [1].
*   **Cellule de Données (`<td>`)** : Cellule contenant la valeur réelle de la donnée [1].
*   **Portée (`scope`)** : Attribut crucial définissant si une cellule d'en-tête s'applique à sa ligne (`row`), à sa colonne (`col`), ou à des groupes de lignes/colonnes [2].

### Important Elements & Attributes

| Élément / Attribut | Rôle Fonctionnel | Recommandation de Production |
| :--- | :--- | :--- |
| `<table>` | Conteneur principal du tableau [1]. | Ne jamais utiliser pour la mise en page générale [2]. |
| `<caption>` | Titre ou légende descriptive du tableau [1]. | Doit être le tout premier enfant de `<table>` [1]. |
| `<thead>` | Regroupe les lignes d'en-tête du tableau [2]. | Améliore le rendu lors de l'impression sur plusieurs pages [2]. |
| `<tbody>` | Regroupe le corps principal des données [2]. | Permet de faire défiler les données indépendamment des en-têtes [2]. |
| `<tfoot>` | Regroupe les lignes de pied de page (totaux) [2]. | Se place après le `<tbody>` dans l'HTML moderne [2]. |
| `<tr>` | Définit une ligne de tableau [1]. | Contient uniquement des éléments `<th>` ou `<td>` [1]. |
| `<th>` | Cellule d'en-tête [1]. | Toujours lui associer un attribut `scope` [2]. |
| `<td>` | Cellule de données [1]. | Peut contenir du texte, des images ou d'autres tableaux [1]. |
| `colspan` / `rowspan` | Fusionne des cellules horizontalement ou verticalement | À utiliser avec parcimonie pour ne pas casser l'accessibilité. |

### Syntax & Code Examples

```html
<!-- Exemple de tableau de données complet, sémantique et accessible -->
<table>
    <caption>Comparatif des performances des serveurs (Q1 2026)</caption>
    <thead>
        <tr>
            <th scope="col">Serveur ID</th>
            <th scope="col">Temps de Réponse Moyen</th>
            <th scope="col">Taux de Disponibilité</th>
            <th scope="col">Statut</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <th scope="row">SRV-01</th>
            <td>120 ms</td>
            <td>99.99 %</td>
            <td>Actif</td>
        </tr>
        <tr>
            <th scope="row">SRV-02</th>
            <td>340 ms</td>
            <td>98.50 %</td>
            <td>Surchargé</td>
        </tr>
    </tbody>
    <tfoot>
        <tr>
            <th scope="row">Moyenne Globale</th>
            <td>230 ms</td>
            <td colspan="2">99.24 % (Totalisé)</td>
        </tr>
    </tfoot>
</table>
```

### Best Practices & Common Mistakes
*   **Ne jamais utiliser de tableaux pour la mise en page** : C'est une pratique obsolète des années 1990. Les tableaux de mise en page détruisent l'accessibilité pour les lecteurs d'écran, alourdissent le code et rendent le responsive design impossible. Utilisez CSS Grid et Flexbox pour le layout.
*   **Oublier l'attribut `scope`** : Déclarer `<th scope="col">` ou `<th scope="row">` est indispensable pour que les lecteurs d'écran puissent associer verbalement chaque donnée à son en-tête lors de la navigation dans la grille [2].
*   **Omettre l'élément `<caption>`** : Tout tableau de données doit posséder un titre clair via l'élément `<caption>` pour permettre aux utilisateurs de comprendre immédiatement le sujet des données présentées [1].

### Accessibility Considerations
Lorsqu'un utilisateur malvoyant navigue dans un tableau à l'aide d'un lecteur d'écran, le logiciel lit l'en-tête associé à chaque fois que l'utilisateur change de cellule (ex. "Temps de Réponse Moyen : 120 ms"). Si le tableau n'est pas sémantique (par exemple s'il utilise uniquement des `<tr>` et des `<td>` stylisés en gras), le lecteur d'écran se contentera de lire les valeurs brutes, rendant la grille de données totalement incompréhensible.

### References
*   [1] [MDN Web Docs - Table element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/table)
*   [2] [MDN Web Docs - Table accessibility](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Table_accessibility)
