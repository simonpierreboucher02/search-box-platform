# Next.js
## Styling and CSS Architecture

### Overview
Next.js offre un support natif pour une grande variété de méthodologies de stylisation, permettant aux développeurs de choisir l'approche la plus adaptée à leurs besoins de conception et de performance [1]. Des CSS Modules traditionnels aux solutions de CSS-in-JS modernes, en passant par les frameworks utilitaires comme Tailwind CSS, Next.js optimise automatiquement le chargement des styles pour minimiser la taille des fichiers CSS envoyés au navigateur et éviter les sauts de mise en page (Layout Shifts) [1].

### Core Concepts
* **CSS Global** : Next.js permet d'importer des fichiers CSS globaux (comme `globals.css`) uniquement à l'intérieur du Root Layout (`app/layout.tsx`) pour s'assurer que les styles globaux s'appliquent à l'ensemble de l'application [1].
* **CSS Modules** : Next.js supporte nativement les CSS Modules en utilisant la convention de nommage `[nom].module.css` [1]. Les CSS Modules créent automatiquement des noms de classes uniques au niveau local, évitant ainsi les conflits de nommage CSS globaux [1].
* **Optimisation au Build** : Lors de la phase de compilation (`next build`), Next.js extrait et minifie automatiquement le CSS de votre application en fichiers `.css` séparés et génère des balises `<link>` pour charger uniquement le CSS requis pour chaque page visitée, améliorant les performances de chargement initial.

| Méthodologie de Style | Extension de Fichier | Portée des Classes | Avantages |
| :--- | :--- | :--- | :--- |
| **CSS Global** | `.css` | Globale | Idéal pour les réinitialisations (Reset), variables de thèmes et styles de base [1]. |
| **CSS Modules** | `.module.css` | Locale (générée automatiquement) | Isolation parfaite des styles, aucun conflit de nommage, support natif [1]. |
| **Tailwind CSS** | Classes utilitaires en ligne | N/A (Inline) | Développement ultra-rapide, pas de fichiers CSS à maintenir, purge automatique intégrée. |

### Terminology
* **CSS Modules** : Une approche CSS où tous les noms de classes et d'animations ont une portée locale par défaut.
* **FCP (First Contentful Paint)** : Métrique mesurant le temps nécessaire pour que le premier élément de contenu soit rendu à l'écran, fortement influencée par l'optimisation du chargement CSS.
* **Layout Shift (Saut de mise en page)** : Déplacement inattendu des éléments de la page pendant le chargement, souvent causé par un CSS chargé tardivement.

### Common Workflows & Real-World Examples

#### Utilisation des CSS Modules
Créez un fichier de style pour votre composant :
```css
/* app/ui/button.module.css */
.button {
  background-color: #0070f3;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 5px;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.button:hover {
  background-color: #0051a2;
}
```

Importez et appliquez le style localisé dans votre composant :
```tsx
// app/ui/button.tsx
import styles from './button.module.css'

export default function Button({ text }: { text: string }) {
  return (
    <button className={styles.button}>
      {text}
    </button>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Évitez le CSS-in-JS lourd sur le serveur** : Les bibliothèques de CSS-in-JS traditionnelles (comme `styled-components` ou `emotion`) qui nécessitent un runtime JavaScript pour injecter les styles ne sont pas compatibles nativement avec les React Server Components [1]. Si vous devez les utiliser, elles doivent être isolées dans des Client Components [1]. Privilégiez des solutions de CSS statiques (Tailwind CSS, CSS Modules) ou des bibliothèques de CSS-in-JS "zero-runtime" (comme Vanilla Extract ou Panda CSS) pour de meilleures performances en production.
* **Variables CSS pour le Thémage** : Utilisez les variables CSS standards (`--primary-color`, etc.) définies dans votre fichier CSS global pour gérer facilement les thèmes clair/sombre de manière performante sans rechargement JavaScript.

### References
* [1] [Next.js Official Documentation - Styling](https://nextjs.org/docs/app/building-your-application/styling)
