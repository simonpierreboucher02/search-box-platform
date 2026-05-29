# TSX
## 7. Advanced Props Patterns

### Aperçu et Concepts Clés
Les motifs avancés de propriétés (Advanced Props Patterns) en TSX représentent un ensemble de techniques sophistiquées permettant de concevoir des composants React hautement réutilisables, flexibles et fortement typés. L'évolution de React et de TypeScript a permis l'émergence de modèles de conception qui transcendent la simple transmission de données de parent à enfant. Ces motifs incluent l'inversion de contrôle, le polymorphisme, la composition avancée et l'inférence de types conditionnelle. L'objectif principal de ces approches est de maximiser la réutilisabilité du code tout en garantissant une sécurité de type stricte à la compilation, réduisant ainsi les erreurs d'exécution et améliorant l'expérience de développement. En combinant la puissance du système de types de TypeScript avec le modèle déclaratif de React, les développeurs peuvent créer des interfaces de programmation d'applications (API) de composants qui sont à la fois intuitives et robustes.

### Terminologie

| Terme | Définition |
|-------|------------|
| **Polymorphisme** | Capacité d'un composant à modifier son élément racine (par exemple, rendre un `button` ou un `a`) tout en adaptant dynamiquement ses propriétés acceptées en fonction de cet élément. |
| **Render Props** | Technique consistant à passer une fonction retournant un élément React en tant que propriété, permettant au composant enfant de contrôler le rendu tout en exposant son état interne au parent. |
| **Composants Contrôlés / Non Contrôlés** | Modèle architectural où l'état d'un composant est soit géré par son parent via des propriétés explicites (contrôlé), soit géré en interne avec une valeur initiale (non contrôlé). |
| **Inversion de Contrôle** | Principe de conception logicielle où le composant délègue une partie de sa logique, de son état ou de son rendu à son parent, augmentant ainsi sa flexibilité et son adaptabilité. |
| **Unions Discriminées** | Fonctionnalité de TypeScript permettant de définir des types de propriétés mutuellement exclusifs basés sur une propriété discriminante commune, garantissant la cohérence des états. |

### Comportement du Système de Types
Le système de types de TypeScript, lorsqu'il est appliqué aux motifs avancés de propriétés, agit comme un gardien rigoureux de l'intégrité des données. L'utilisation d'unions discriminées permet de créer des interfaces de propriétés où la présence d'une propriété spécifique dicte les autres propriétés requises ou interdites. Les types génériques jouent un rôle fondamental dans la création de composants polymorphes, permettant à TypeScript d'inférer les attributs HTML corrects en fonction de la balise spécifiée. De plus, les types utilitaires tels que `Omit`, `Pick`, et `ComponentProps` sont essentiels pour extraire et modifier les types de propriétés existants sans duplication de code. Le compilateur TypeScript effectue une analyse de flux de contrôle pour garantir que les propriétés transmises correspondent exactement aux attentes du composant, rejetant toute combinaison invalide lors de la phase de compilation. Cette vérification statique élimine des classes entières de bogues liés à des états de propriétés incompatibles.

### Comportement du Rendu
Les motifs avancés de propriétés influencent directement le cycle de vie et le comportement de rendu des composants React. L'utilisation de fonctions de rendu (Render Props) ou de composants en tant que propriétés (Component Injection) modifie l'arbre de réconciliation. Avec l'avènement du compilateur React (React Compiler) dans les versions récentes, la mémorisation manuelle via `React.memo` ou `useMemo` devient souvent superflue, car le compilateur optimise automatiquement les rendus en analysant les dépendances des propriétés. Cependant, il reste crucial de comprendre que la transmission de nouvelles références d'objets ou de fonctions en tant que propriétés peut déclencher des rendus en cascade si ces propriétés ne sont pas correctement gérées ou si le compilateur ne peut pas prouver leur immutabilité. Les motifs avancés doivent donc être conçus pour minimiser les allocations inutiles et favoriser la stabilité des références, en particulier lors de la transmission de contextes complexes ou de fonctions de rappel.

### Architecture des Composants
L'architecture basée sur les motifs avancés favorise la séparation des préoccupations. Les composants "intelligents" (Smart Components) gèrent la logique métier et l'état, tandis que les composants "présentationnels" (Dumb Components) se concentrent exclusivement sur l'interface utilisateur, recevant leurs données et comportements via des propriétés complexes. Le motif de composition (Compound Components) illustre parfaitement cette architecture, où un composant parent gère l'état global et le distribue implicitement à ses enfants via le contexte React, offrant une API déclarative et propre. Cette approche architecturale réduit le couplage (prop drilling) et facilite les tests unitaires, car chaque composant peut être isolé et testé avec différentes combinaisons de propriétés. Elle encourage également la création de bibliothèques de composants agnostiques quant au domaine métier.

### Syntaxe et Règles d'Écriture
La définition de propriétés avancées nécessite une syntaxe TypeScript précise et idiomatique. Il est recommandé d'utiliser des alias de type (`type`) ou des interfaces (`interface`) pour définir les contrats de propriétés, en privilégiant les alias de type pour les unions et les intersections complexes. L'utilisation de génériques doit être explicite et contrainte lorsque cela est nécessaire pour guider l'inférence de type. Pour les composants polymorphes, la syntaxe implique souvent l'utilisation de `ElementType` et de types conditionnels pour extraire les propriétés natives.

```tsx
import type { ElementType, ComponentPropsWithoutRef, ReactNode } from 'react';

type PolymorphicProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
} & ComponentPropsWithoutRef<T>;
```

Les règles d'écriture imposent également de documenter les propriétés complexes à l'aide de commentaires JSDoc. Cette pratique améliore considérablement l'autocomplétion, la vérification des types et la compréhension contextuelle dans les environnements de développement intégrés (IDE), facilitant ainsi l'intégration par d'autres développeurs.

### Workflows Communs et Exemples Concrets
L'un des workflows les plus courants est la création d'un système de conception (Design System) robuste. Voici un exemple de production d'un composant Bouton polymorphe, typé avec précision, utilisant les pratiques modernes de React 19.

```tsx
import { ElementType, ComponentPropsWithoutRef, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger';

interface BaseButtonProps<T extends ElementType> {
  as?: T;
  variant?: ButtonVariant;
  isLoading?: boolean;
  children: ReactNode;
}

type ButtonProps<T extends ElementType> = BaseButtonProps<T> & 
  Omit<ComponentPropsWithoutRef<T>, keyof BaseButtonProps<T>>;

/**
 * Composant Button polymorphe.
 * Peut être rendu en tant que `button`, `a`, ou tout autre élément via la prop `as`.
 */
export const Button = <T extends ElementType = 'button'>({
  as,
  variant = 'primary',
  isLoading = false,
  children,
  ...restProps
}: ButtonProps<T>) => {
  const Component = as || 'button';
  
  const baseStyles = "px-4 py-2 rounded font-medium transition-colors";
  const variantStyles = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-gray-200 text-gray-800 hover:bg-gray-300",
    danger: "bg-red-600 text-white hover:bg-red-700"
  };

  return (
    <Component 
      className={`${baseStyles} ${variantStyles[variant]} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      disabled={isLoading || (restProps as any).disabled}
      aria-busy={isLoading}
      {...restProps}
    >
      {isLoading ? <span className="spinner" aria-hidden="true" /> : null}
      {children}
    </Component>
  );
};
```

Un autre exemple courant est l'utilisation d'unions discriminées pour gérer des états exclusifs, par exemple pour un composant d'alerte qui nécessite des propriétés différentes selon son type.

```tsx
type AlertSuccessProps = {
  status: 'success';
  onConfetti?: () => void;
};

type AlertErrorProps = {
  status: 'error';
  errorDetails: string;
  onRetry: () => void;
};

type AlertProps = (AlertSuccessProps | AlertErrorProps) & {
  message: string;
};

export const Alert = (props: AlertProps) => {
  if (props.status === 'error') {
    return (
      <div role="alert" className="bg-red-100 text-red-900 p-4 rounded">
        <p>{props.message}</p>
        <details className="text-sm mt-2">{props.errorDetails}</details>
        <button onClick={props.onRetry} className="mt-2 underline">Réessayer</button>
      </div>
    );
  }

  return (
    <div role="status" className="bg-green-100 text-green-900 p-4 rounded">
      <p>{props.message}</p>
      {props.onConfetti && (
        <button onClick={props.onConfetti} className="mt-2 underline">Célébrer</button>
      )}
    </div>
  );
};
```

### Bonnes Pratiques
L'adoption de motifs avancés doit être guidée par la recherche de la simplicité et de la maintenabilité. Il est impératif de ne pas sur-ingénieriser les composants. Un composant polymorphe n'est justifié que s'il existe un besoin réel de modifier l'élément sémantique sous-jacent. De plus, il convient de privilégier la composition (passer des composants enfants) plutôt que la configuration (passer de multiples objets de configuration via des propriétés). L'utilisation de types stricts et d'unions discriminées doit être préférée aux propriétés optionnelles multiples qui peuvent conduire à des états incohérents. Enfin, la documentation des interfaces de propriétés via JSDoc est une pratique non négociable pour les composants destinés à être largement réutilisés, car elle constitue la première ligne d'assistance pour les développeurs consommateurs.

### Erreurs Courantes à Éviter
Une erreur fréquente consiste à créer des interfaces de propriétés monolithiques contenant des dizaines de propriétés optionnelles, ce qui rend le composant difficile à comprendre et à maintenir. Une autre erreur est la mauvaise gestion des références dans les Render Props, où des fonctions anonymes passées directement dans le JSX peuvent provoquer des rendus inutiles si le compilateur React n'est pas actif ou ne peut pas optimiser le composant. L'utilisation excessive du type `any` ou d'assertions de type (`as Type`) annule les avantages du typage strict et doit être rigoureusement proscrite. Enfin, ignorer la transmission des attributs natifs (via la déstructuration et `...restProps`) limite sévèrement l'utilisabilité des composants de base, empêchant l'ajout d'attributs ARIA ou de gestionnaires d'événements standard nécessaires à l'intégration.

### Techniques Avancées
Parmi les techniques les plus avancées, on trouve l'utilisation de types conditionnels pour lier les propriétés entre elles. Par exemple, exiger une propriété `onChange` uniquement si la propriété `value` est fournie, transformant ainsi dynamiquement un composant non contrôlé en composant contrôlé de manière sûre du point de vue des types.

```tsx
type ControlledProps<T> = {
  value: T;
  onChange: (value: T) => void;
};

type UncontrolledProps<T> = {
  value?: never;
  onChange?: never;
  defaultValue?: T;
};

type InputProps<T> = (ControlledProps<T> | UncontrolledProps<T>) & {
  label: string;
};
```

Une autre technique implique l'utilisation de l'inférence de type avancée pour les composants de liste ou de tableau, où le type des éléments de la liste détermine le type des arguments passés aux fonctions de rendu ou de rappel. React 19 simplifie également l'utilisation des références en les passant directement comme propriétés standard (`ref`), rendant l'utilisation historique de `forwardRef` obsolète dans la majorité des cas modernes, ce qui allège considérablement la syntaxe des composants enveloppants.

### Considérations d'Accessibilité, de Performance et de Sécurité
Du point de vue de l'accessibilité (a11y), les motifs avancés doivent garantir que les attributs ARIA peuvent être transmis et appliqués correctement aux éléments DOM sous-jacents. Les composants polymorphes doivent conserver une sémantique HTML appropriée (par exemple, ne pas utiliser un `div` avec un rôle de bouton si un véritable élément `button` peut être rendu). Concernant les performances, bien que le compilateur React gère la majorité des optimisations de rendu, la conception des propriétés doit éviter la création d'objets profondément imbriqués qui compliquent la comparaison des propriétés. Sur le plan de la sécurité, lors de l'injection de composants ou de la transmission de contenu via des propriétés, il est crucial de s'assurer que les données utilisateur sont correctement échappées par React pour prévenir les attaques par injection de scripts intersites (XSS), en évitant l'utilisation de `dangerouslySetInnerHTML` à moins d'une nécessité absolue et d'une sanitisation préalable rigoureuse.

### Recommandations de Production
Pour les environnements de production, il est recommandé d'établir des conventions strictes sur la création de composants complexes. Les bibliothèques de composants internes doivent être accompagnées de tests de types (type testing) utilisant des outils comme `tsd` ou `ts-expect-error` pour valider que le compilateur rejette effectivement les combinaisons de propriétés invalides. L'utilisation d'outils d'analyse statique (linters) configurés avec des règles strictes pour TypeScript et React est indispensable pour maintenir la qualité du code. Enfin, la mise en place d'un catalogue de composants permet de documenter visuellement et interactivement les différents états et motifs de propriétés, facilitant ainsi l'adoption par l'ensemble des équipes de développement et garantissant une source de vérité unique pour l'interface utilisateur.

### Références Officielles
* [React Documentation - Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component)
* [TypeScript Handbook - Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
* [TypeScript Handbook - More on Functions](https://www.typescriptlang.org/docs/handbook/2/functions.html)
* [React Documentation - React Compiler](https://react.dev/learn/react-compiler)