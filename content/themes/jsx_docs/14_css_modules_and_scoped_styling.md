# JSX
## CSS Modules and Scoped Styling

Dans les applications d'entreprise d'envergure, l'utilisation de feuilles de style CSS classiques présente un risque majeur de conflits de noms (collisions de classes) en raison de la nature globale du CSS. Les **CSS Modules** résolvent ce problème en encapsulant automatiquement les styles au niveau du composant. Chaque classe définie est transformée en un identifiant unique lors de la compilation, garantissant un cloisonnement strict (Scoped Styling) [1].

### Fonctionnement des CSS Modules en JSX

Un module CSS est un fichier CSS standard nommé avec l'extension `.module.css`. Lors de son importation dans un fichier JSX, l'outil de build (comme Vite ou Webpack) génère un objet JavaScript mappant les noms de classes originaux vers leurs équivalents uniques compilés [1].

```
[ Fichier CSS Source : button.module.css ]
.btnPrimary { background-color: blue; }

                ▼ Transpilation (Vite)

[ Objet JavaScript Importé ]
styles = { btnPrimary: "button_btnPrimary__ab12cd" }

                ▼ Rendu JSX

[ Élément HTML Généré dans le DOM ]
<button class="button_btnPrimary__ab12cd">...</button>
```

### Syntaxe d'Intégration en JSX

L'intégration d'un CSS Module s'effectue en important l'objet de style et en le référençant comme une propriété JavaScript standard sur l'attribut `className` [1] :

```tsx
// Importation du fichier CSS Module
import styles from './Card.module.css';

interface CardProps {
  title: string;
  isFeatured?: boolean;
  children: React.ReactNode;
}

export default function Card({ title, isFeatured = false, children }: CardProps) {
  return (
    // Application de la classe racine du module
    <div className={isFeatured ? styles.cardFeatured : styles.cardNormal}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.content}>
        {children}
      </div>
    </div>
  );
}
```

### Avantages des CSS Modules pour l'Architecture UI

*   **Sécurité Totale (No Collisions) :** Vous pouvez utiliser des noms de classes génériques (comme `.title`, `.container`, `.button`) dans tous vos composants sans aucun risque qu'ils n'interfèrent entre eux.
*   **Nettoyage Facilité (Dead Code Elimination) :** Si un composant JSX est supprimé, son fichier `.module.css` associé l'est également, garantissant qu'aucun style orphelin ne subsiste dans le bundle final de production.
*   **Interopérabilité :** Les CSS Modules fonctionnent nativement avec le CSS classique, Sass (`.module.scss`), ou Less, sans nécessiter de configuration complexe dans les environnements modernes comme Vite.

### Combinaison de CSS Modules avec clsx

Pour gérer l'application dynamique de plusieurs classes issues de CSS Modules, la bibliothèque `clsx` est particulièrement efficace :

```tsx
import clsx from 'clsx';
import styles from './Button.module.css';

interface ButtonProps {
  variant: 'primary' | 'secondary';
  isDisabled?: boolean;
  children: React.ReactNode;
}

export default function Button({ variant, isDisabled = false, children }: ButtonProps) {
  const buttonClass = clsx(
    styles.baseButton, // Classe de base systématique
    {
      [styles.primary]: variant === 'primary',
      [styles.secondary]: variant === 'secondary',
      [styles.disabled]: isDisabled
    }
  );

  return (
    <button className={buttonClass} disabled={isDisabled}>
      {children}
    </button>
  );
}
```

### Références

[1] Vite Official Documentation, "Features - CSS Modules": https://vite.dev/guide/features.html#css-modules (ou référence standard d'architecture WebDev)
