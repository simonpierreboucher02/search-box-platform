# TSX
## 26. Design Systems and Reusable Components

Les systèmes de conception (Design Systems) et les composants réutilisables constituent l'épine dorsale du développement d'interfaces utilisateur modernes. À l'ère de React 19 et de TypeScript, ces concepts ont évolué pour intégrer des paradigmes avancés tels que les Server Components, offrant ainsi des performances accrues et une architecture plus robuste. Ce document explore en profondeur les principes, l'architecture, et les meilleures pratiques pour concevoir et implémenter des systèmes de conception évolutifs et des composants réutilisables en 2025 et au-delà.

### Aperçu (Overview) et Concepts clés

Un système de conception est une collection complète de normes, de composants réutilisables, de directives et d'outils destinés à gérer la conception à grande échelle [1]. Il ne s'agit pas simplement d'une bibliothèque de composants (Component Library) ou d'un guide de style (Style Guide), mais d'un écosystème holistique qui garantit la cohérence visuelle et fonctionnelle à travers de multiples produits et plateformes.

Les composants réutilisables sont les blocs de construction modulaires de ce système. Ils encapsulent la logique, le style et la structure, permettant aux développeurs de construire des interfaces complexes par composition plutôt que par duplication. L'objectif principal est de réduire la dette technique, d'accélérer le cycle de développement et d'améliorer la collaboration entre les équipes de conception et d'ingénierie [2].

Avec l'avènement de React 19, l'architecture des systèmes de conception s'oriente vers une approche "server-first". La stabilisation des Server Components permet de résoudre les jetons de conception (Design Tokens) au moment de la compilation sur le serveur, éliminant ainsi le surcoût d'exécution (runtime overhead) sur le client et améliorant considérablement les performances et le référencement (SEO) [3].

### Terminologie

| Terme | Définition |
| :--- | :--- |
| **Design System** | Un ensemble complet de normes, de composants et de modèles réutilisables visant à gérer la conception à grande échelle. |
| **Design Tokens** | Les atomes visuels du système de conception (couleurs, typographie, espacements) stockés sous forme de données agnostiques (souvent JSON) pour garantir la cohérence multiplateforme. |
| **Component Library** | Une collection de composants d'interface utilisateur pré-construits et réutilisables, souvent implémentés dans un framework spécifique comme React. |
| **Pattern Library** | Une collection de regroupements de composants ou de mises en page (layouts) qui résolvent des problèmes de conception récurrents. |
| **Server Components** | Des composants React qui s'exécutent exclusivement sur le serveur, permettant de réduire la taille du bundle client et d'optimiser les performances. |
| **Client Components** | Des composants React traditionnels qui s'exécutent sur le client et gèrent l'interactivité (état, cycle de vie, événements). |

### Comportement du système de types (Type system behavior)

L'intégration de TypeScript est indispensable pour garantir la robustesse d'un système de conception. TypeScript permet de définir des contrats stricts pour les propriétés (props) des composants, capturant ainsi les erreurs au moment de la compilation plutôt qu'à l'exécution [4].

Dans un système de conception moderne, le typage doit être exhaustif et précis. L'utilisation d'interfaces, de types littéraux, d'unions et de génériques permet de créer des composants hautement flexibles tout en maintenant la sécurité des types. Par exemple, les variantes d'un bouton (primaire, secondaire, danger) doivent être typées à l'aide de types littéraux d'union pour empêcher l'utilisation de valeurs non valides.

De plus, TypeScript facilite l'inférence de types pour les hooks personnalisés et la gestion de l'état, assurant une cohérence de bout en bout. L'utilisation de `strict: true` dans le fichier `tsconfig.json` est une pratique non négociable pour les bibliothèques de composants destinées à la production.

### Comportement du rendu (Rendering behavior)

Le comportement du rendu dans React 19 introduit une dichotomie fondamentale entre les Server Components et les Client Components. Cette distinction redéfinit la manière dont les composants réutilisables sont architecturés et rendus.

Les Server Components sont rendus sur le serveur et envoient du HTML statique au client. Ils sont idéaux pour les composants qui ne nécessitent pas d'interactivité, tels que les mises en page, la typographie, ou la résolution des Design Tokens. Ce rendu côté serveur réduit drastiquement la quantité de JavaScript envoyée au navigateur, améliorant des métriques clés telles que le First Contentful Paint (FCP) et le Time to Interactive (TTI) [3].

Les Client Components, quant à eux, sont nécessaires dès qu'une interactivité est requise (gestion des clics, état local, effets de bord). Dans un système de conception hybride, il est courant d'utiliser le modèle de composition où un Server Component enveloppe un Client Component, ou vice versa, en utilisant la directive `"use client"` de manière granulaire.

### Architecture des composants

L'architecture d'un composant réutilisable doit privilégier la séparation des préoccupations (Separation of Concerns). Un modèle architectural efficace est la séparation entre les composants de présentation (Presentational Components) et les composants conteneurs (Container Components), bien que cette distinction ait évolué avec l'utilisation des hooks.

Aujourd'hui, l'architecture repose souvent sur les principes suivants :
1. **Agnosticisme de l'état** : Les composants de base du système de conception doivent être "dumb" (sans état) dans la mesure du possible, recevant leurs données et leurs callbacks via les props.
2. **Composition sur héritage** : React favorise la composition. Les composants complexes doivent être construits en assemblant des composants plus simples (par exemple, un `Card` composé de `CardHeader`, `CardBody`, et `CardFooter`).
3. **Polymorphisme** : L'utilisation de la prop `as` permet à un composant de changer son élément HTML sous-jacent tout en conservant ses styles et son comportement (par exemple, rendre un `Button` sous forme de balise `<a>` s'il reçoit un attribut `href`).

### Syntaxe et règles d'écriture

La syntaxe pour l'écriture de composants réutilisables en TSX doit suivre des conventions strictes pour assurer la lisibilité et la maintenabilité :

- Utiliser des fonctions fléchées ou des déclarations de fonctions régulières pour définir les composants.
- Définir les interfaces de props directement au-dessus du composant.
- Utiliser la déstructuration des props avec des valeurs par défaut pour une meilleure clarté.
- Préférer les modules CSS (CSS Modules), Tailwind CSS, ou des solutions CSS-in-JS modernes (compatibles avec les Server Components) pour l'encapsulation des styles.

### Workflows communs et Exemples concrets du monde réel

Voici un exemple complet d'un composant `Button` polymorphe, typé avec précision, intégrant les pratiques modernes de React 19 et TypeScript.

```tsx
import React, { ElementType, ComponentPropsWithoutRef } from 'react';

// Définition des variantes et des tailles
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

// Interface de base pour les props spécifiques au bouton
interface BaseButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

// Type magique pour le polymorphisme
type PolymorphicComponentProps<T extends ElementType, Props> = Props &
  Omit<ComponentPropsWithoutRef<T>, keyof Props> & {
    as?: T;
  };

// Type final pour le composant Button
type ButtonProps<T extends ElementType> = PolymorphicComponentProps<T, BaseButtonProps>;

/**
 * Composant Button réutilisable et polymorphe.
 * Supporte différentes variantes, tailles, et états de chargement.
 */
export const Button = <T extends ElementType = 'button'>({
  as,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  disabled,
  ...restProps
}: ButtonProps<T>) => {
  const Component = as || 'button';

  // Logique de classes (simplifiée pour l'exemple, utiliser clsx/tailwind-merge en production)
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 focus:ring-gray-500',
  };
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${
    disabled || isLoading ? 'opacity-50 cursor-not-allowed' : ''
  } ${className}`;

  return (
    <Component
      className={combinedClasses}
      disabled={disabled || isLoading}
      aria-disabled={disabled || isLoading}
      {...restProps}
    >
      {isLoading && (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      )}
      {!isLoading && leftIcon && <span className="mr-2">{leftIcon}</span>}
      {children}
      {!isLoading && rightIcon && <span className="ml-2">{rightIcon}</span>}
    </Component>
  );
};
```

Dans le contexte de React 19, l'utilisation du hook `useFormStatus` permet de gérer l'état de chargement des boutons de soumission de formulaire de manière élégante, sans avoir à faire passer l'état manuellement [3].

```tsx
'use client';

import { useFormStatus } from 'react-dom';
import { Button } from './Button';

export const SubmitButton = () => {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" isLoading={pending} variant="primary">
      Enregistrer
    </Button>
  );
};
```

### Bonnes pratiques (Best practices)

1. **API de composants prévisible** : Maintenir une cohérence dans le nommage des props à travers tous les composants (par exemple, utiliser toujours `isOpen` et `onClose` pour les modales, les popovers et les menus déroulants).
2. **Documentation exhaustive** : Un système de conception n'est utile que s'il est documenté. Utiliser des outils comme Storybook pour documenter les variantes, les états et fournir des exemples de code interactifs.
3. **Accessibilité par défaut** : Intégrer les attributs ARIA et la gestion du focus directement dans les composants de base.
4. **Tests rigoureux** : Implémenter des tests unitaires pour la logique, des tests de rendu visuel (Visual Regression Testing) pour l'apparence, et des tests d'accessibilité automatisés (par exemple, avec `axe-core`).
5. **Gestion des versions (Versioning)** : Traiter le système de conception comme un produit à part entière avec un versionnement sémantique (SemVer) strict pour éviter de casser les applications consommatrices lors des mises à jour.

### Erreurs courantes à éviter (Common mistakes)

- **Composants trop rigides** : Ne pas exposer de moyens de surcharger les styles ou les comportements (comme la prop `className` ou `style`), ce qui oblige les développeurs à créer des composants personnalisés redondants.
- **Composants trop complexes (God Components)** : Créer un composant unique qui essaie de tout faire via des dizaines de props booléennes. Préférer la composition de sous-composants.
- **Couplage fort avec la logique métier** : Inclure des appels API ou de la logique spécifique à l'application dans un composant du système de conception. Les composants doivent rester agnostiques.
- **Négliger les états intermédiaires** : Oublier de concevoir et d'implémenter les états de chargement (loading), d'erreur (error), de focus, de survol (hover) et les états vides (empty states).

### Techniques avancées

**Résolution des Design Tokens sur le serveur** : Avec React 19, il est possible de lire et de fusionner les Design Tokens (par exemple, pour les thèmes clair/sombre) directement sur le serveur lors de la compilation, générant ainsi des styles optimisés sans aucun JavaScript côté client [3].

**Composants Hybrides** : Combiner des Server Components pour le rendu statique et la récupération de données avec des Client Components pour l'interactivité. Par exemple, un composant `DataTable` où la structure et les données initiales sont rendues sur le serveur, tandis que la logique de tri et de filtrage est gérée par un Client Component enveloppant.

### Considérations d'accessibilité, de performance et de sécurité

**Accessibilité (a11y)** : Les composants réutilisables doivent respecter les directives WCAG. Cela inclut l'utilisation sémantique du HTML, la gestion appropriée du focus (focus trapping pour les modales), le support de la navigation au clavier, et l'inclusion d'attributs ARIA (`aria-expanded`, `aria-hidden`, `aria-describedby`). Des bibliothèques comme React Aria peuvent fournir des primitives accessibles robustes [5].

**Performance** : L'optimisation des performances passe par la réduction de la taille du bundle. L'utilisation de Server Components dans React 19 permet de réduire drastiquement le JavaScript envoyé au client. De plus, le compilateur React (React Compiler) automatise la mémoïsation, réduisant le besoin d'utiliser manuellement `useMemo` et `useCallback`, ce qui optimise les rendus sans alourdir le code [3].

**Sécurité** : Les composants qui acceptent du contenu riche (HTML brut) ou des URL doivent être protégés contre les attaques de type Cross-Site Scripting (XSS). Il est impératif de nettoyer (sanitize) toute entrée utilisateur avant de l'utiliser dans des attributs comme `href` ou via `dangerouslySetInnerHTML`.

### Recommandations de production

Pour un déploiement en production d'un système de conception :
- **Distribution via NPM/Yarn** : Publier la bibliothèque sous forme de package avec des exports bien définis dans le `package.json` (supportant à la fois CommonJS et ESM).
- **Tree Shaking** : S'assurer que la bibliothèque est configurée pour permettre le tree shaking, afin que les applications consommatrices n'incluent que le code des composants qu'elles utilisent réellement.
- **Peer Dependencies** : Déclarer React et React DOM comme `peerDependencies` pour éviter les conflits de versions et la duplication de la bibliothèque React dans le bundle final.
- **Monitoring et Analytics** : Intégrer des mécanismes (opt-in) pour suivre l'utilisation des composants à travers les différentes applications de l'entreprise, afin d'identifier les composants les plus utilisés et ceux qui nécessitent des améliorations.

### Références

[1] Nielsen Norman Group. "Design Systems 101". https://www.nngroup.com/articles/design-systems-101/
[2] Bit Blog. "Modern Frontend Design Systems: Built for Reusability and Improved Collaboration". https://blog.bitsrc.io/modern-frontend-design-systems-built-for-reusability-and-improved-collaboration-412f2eb4b894
[3] Volkan Günay. "Design System Architecture with React 19: Rethinking Architecture in the Server Components". https://medium.com/@devdarfy/react-19-design-system-architecture-rethinking-architecture-in-the-server-components-db2460871158
[4] Telerik Blogs. "React Design Patterns and Best Practices for 2025". https://www.telerik.com/blogs/react-design-patterns-best-practices
[5] Adobe. "React Aria". https://react-aria.adobe.com/