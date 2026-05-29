# TSX
## Generic Components

Les composants génériques en React, combinés avec TypeScript (TSX), représentent une approche puissante pour construire des interfaces utilisateur hautement réutilisables, flexibles et sécurisées en termes de types. Cette technique permet de créer des composants qui peuvent opérer sur une variété de types de données sans sacrifier la vérification statique des types offerte par TypeScript [1].

### Aperçu et Concepts Clés

Les **composants génériques** sont des composants React qui acceptent un ou plusieurs paramètres de type, similaires aux fonctions génériques ou aux classes génériques en programmation orientée objet. Cela leur permet de s'adapter à différents types de données passés via leurs `props`, tout en garantissant que les interactions avec ces données sont correctement typées à la compilation [2].

Le concept fondamental est de paramétrer le type des `props` d'un composant avec un type générique (`T`, `U`, etc.). Lorsque le composant est utilisé, TypeScript infère le type spécifique à partir des `props` fournies, ou le développeur peut explicitement spécifier le type [1].

### Terminologie

*   **Générique (Generic)** : Un concept en programmation qui permet de définir des fonctions, des classes ou des composants qui peuvent fonctionner avec n'importe quel type de données, tout en maintenant la sécurité des types.
*   **Paramètre de type (Type Parameter)** : Un identifiant (`T`, `U`, `K`, etc.) utilisé pour représenter un type inconnu qui sera spécifié lors de l'utilisation du générique.
*   **Contrainte de type (Type Constraint)** : Une restriction appliquée à un paramètre de type, spécifiant que le type doit étendre une certaine interface ou un certain type. Par exemple, `T extends { id: string }` signifie que `T` doit avoir une propriété `id` de type `string` [4].
*   **Inférence de type (Type Inference)** : La capacité de TypeScript à déterminer automatiquement le type d'une variable ou d'un paramètre sans que le développeur n'ait à le spécifier explicitement.

### Comportement du Système de Types

L'intégration des génériques dans les composants React avec TypeScript est cruciale pour la sécurité des types. Lorsque vous définissez un composant fonctionnel générique, le paramètre de type est généralement placé après le nom de la fonction et avant les parenthèses des `props` [1].

```typescript
interface ListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T) => string | number;
}

function List<T>(props: ListProps<T>): React.ReactElement {
  // ... implémentation ...
}
```

Pour les fonctions fléchées, une syntaxe légèrement différente est requise pour éviter l'ambiguïté avec le JSX, souvent en ajoutant une virgule après le paramètre de type ou en utilisant `extends unknown` [4].

```typescript
const List = <T,>(props: ListProps<T>): React.ReactElement => {
  // ... implémentation ...
};

// Alternative:
const List = <T extends unknown>(props: ListProps<T>): React.ReactElement => {
  // ...
};
```

Les contraintes de type (`extends`) sont essentielles pour garantir que les types génériques possèdent les propriétés nécessaires pour l'implémentation du composant. Cela permet à TypeScript de valider l'accès aux propriétés et aux méthodes sur le type générique [4].

### Comportement du Rendu

Le comportement de rendu des composants génériques est identique à celui de tout autre composant React. La généricité affecte la manière dont les `props` sont typées et utilisées *à l'intérieur* du composant, mais n'a pas d'impact direct sur le cycle de vie ou le processus de rendu de React. Le composant générique recevra ses `props` typées et rendra le JSX en conséquence.

Cependant, la sécurité des types apportée par les génériques peut indirectement améliorer la robustesse du rendu en prévenant les erreurs liées à des `props` mal typées qui pourraient autrement entraîner des erreurs d'exécution ou des rendus inattendus.

### Architecture des Composants

L'architecture des composants génériques favorise la création de bibliothèques de composants UI agnostiques aux données. Au lieu de créer des composants spécifiques pour chaque type de données (par exemple, `UserList`, `ProductList`), un seul `GenericList` peut être conçu pour gérer n'importe quel tableau d'éléments, à condition qu'il reçoive les fonctions de rendu et d'extraction de clé appropriées [2].

Cette approche conduit à une base de code plus petite, plus facile à maintenir et plus cohérente. Elle encourage également la séparation des préoccupations, où le composant générique gère la logique de présentation structurelle, tandis que les fonctions de rendu passées en `props` gèrent la présentation spécifique des données.

### Syntaxe et Règles d'Écriture

1.  **Déclaration du paramètre de type** : Pour un composant fonctionnel, le paramètre de type est déclaré entre chevrons (`<T>`) après le nom de la fonction. Pour les fonctions fléchées, utilisez `<T,>` ou `<T extends unknown>` pour éviter les conflits de parsing avec le JSX [1] [4].
2.  **Utilisation dans les `props`** : Le paramètre de type est ensuite utilisé dans l'interface des `props` du composant pour typer les propriétés qui dépendent du type générique (par exemple, `items: T[]`, `renderItem: (item: T) => React.ReactNode`) [2].
3.  **Contraintes de type** : Utilisez le mot-clé `extends` pour ajouter des contraintes aux paramètres de type, assurant que le type générique possède certaines propriétés ou méthodes (par exemple, `function Table<T extends { id: string }>`) [4].
4.  **Inférence ou Spécification explicite** : TypeScript inférera généralement le type générique lors de l'utilisation du composant. Cependant, il est possible de spécifier explicitement le type lors de l'instanciation du composant (par exemple, `<Table<MyDataType> ... />`) [1].

### Workflows Communs et Exemples Concrets

Les composants génériques sont particulièrement utiles pour les composants d'affichage de données, les sélecteurs, les formulaires et les tableaux.

#### Exemple : Composant `Table` Générique

Cet exemple montre un composant `Table` générique qui peut afficher n'importe quel tableau de données, avec des colonnes configurables et une sécurité de type complète [4].

```typescript
import React from 'react';

// Interface pour la définition d'une colonne
interface Column<T> {
  key: keyof T | string; // Clé pour l'identification ou un chemin d'accès
  header: string;
  accessor: (row: T) => React.ReactNode; // Fonction pour accéder et rendre la donnée
  sortable?: boolean;
  width?: string | number;
}

// Props pour le composant Table générique
interface TableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (row: T) => string | number; // Fonction pour extraire une clé unique
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

// Composant Table générique
export function Table<T>(props: TableProps<T>): React.ReactElement {
  const {
    data,
    columns,
    keyExtractor,
    onRowClick,
    emptyMessage = 'Aucune donnée disponible',
  } = props;

  if (data.length === 0) {
    return <div className="table-empty">{emptyMessage}</div>;
  }

  return (
    <table className="min-w-full divide-y divide-gray-200">
      <thead className="bg-gray-50">
        <tr>
          {columns.map((column) => (
            <th
              key={String(column.key)}
              scope="col"
              className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${column.sortable ? 'cursor-pointer' : ''}`}
              style={{ width: column.width }}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {data.map((row) => (
          <tr
            key={keyExtractor(row)}
            onClick={() => onRowClick?.(row)}
            className={onRowClick ? 'cursor-pointer hover:bg-gray-100' : ''}
          >
            {columns.map((column) => (
              <td key={String(column.key)} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {column.accessor(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// --- Utilisation du composant Table générique ---

// Définition d'un type de données pour les utilisateurs
interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

const usersData: User[] = [
  { id: '1', name: 'Alice Smith', email: 'alice@example.com', role: 'admin' },
  { id: '2', name: 'Bob Johnson', email: 'bob@example.com', role: 'user' },
  { id: '3', name: 'Charlie Brown', email: 'charlie@example.com', role: 'user' },
];

// Définition des colonnes pour la table des utilisateurs
const userColumns: Column<User>[] = [
  {
    key: 'name',
    header: 'Nom Complet',
    accessor: (user) => user.name,
    sortable: true,
  },
  {
    key: 'email',
    header: 'Email',
    accessor: (user) => user.email,
  },
  {
    key: 'role',
    header: 'Rôle',
    accessor: (user) => (
      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === 'admin' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
        {user.role}
      </span>
    ),
    sortable: true,
  },
];

// Composant parent utilisant la Table générique
function UserTable() {
  const handleUserClick = (user: User) => {
    console.log(`Utilisateur cliqué: ${user.name}`);
    // Logique de navigation ou d'affichage des détails de l'utilisateur
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-4">Liste des Utilisateurs</h2>
      <Table
        data={usersData}
        columns={userColumns}
        keyExtractor={(user) => user.id}
        onRowClick={handleUserClick}
        emptyMessage="Aucun utilisateur trouvé."
      />
    </div>
  );
}

// Pour React 19, l'importation de React n'est plus strictement nécessaire pour le JSX
// mais reste une bonne pratique pour les hooks ou d'autres APIs de React.
// Le compilateur React 19 optimise le rendu des composants.
```

### Bonnes Pratiques

*   **Utiliser des contraintes de type** : Toujours contraindre les génériques autant que possible pour maximiser la sécurité des types et l'autocomplétion [4]. Par exemple, si un composant générique attend un objet avec une propriété `id`, utilisez `T extends { id: string | number }`.
*   **Nommage clair des paramètres de type** : Utilisez des noms descriptifs pour les paramètres de type (par exemple, `TItem`, `TValue`) plutôt que des lettres uniques lorsque le contexte l'exige, bien que `T` soit courant pour le type principal.
*   **Éviter l'excès de généricité** : N'utilisez les génériques que lorsque la flexibilité de type est réellement nécessaire. Une généricité excessive peut rendre le code plus complexe et difficile à comprendre.
*   **Documentation** : Documentez clairement l'usage des génériques dans vos composants, y compris les contraintes de type et les attentes pour les `props`.
*   **Tests unitaires** : Assurez-vous que vos composants génériques sont bien testés avec différents types de données pour valider leur comportement et leur sécurité de type.

### Erreurs Courantes à Éviter

*   **Oublier la syntaxe des fonctions fléchées** : Ne pas utiliser `<T,>` ou `<T extends unknown>` pour les composants génériques définis comme fonctions fléchées peut entraîner des erreurs de parsing [4].
*   **Utiliser `any` au lieu de génériques** : Recourir à `any` pour éviter les problèmes de typage annule tous les avantages de TypeScript et des génériques [4].
*   **Contraintes de type insuffisantes** : Ne pas ajouter de contraintes de type lorsque le composant a besoin d'accéder à des propriétés spécifiques du type générique peut entraîner des erreurs de compilation ou des comportements inattendus.
*   **Problèmes de `key` dans les listes** : Comme pour tout rendu de liste en React, oublier de fournir une `key` unique et stable pour chaque élément rendu dans une liste peut entraîner des problèmes de performance et de comportement [3].

### Techniques Avancées

*   **Génériques avec `forwardRef`** : Combiner les génériques avec `React.forwardRef` pour créer des composants génériques qui peuvent exposer une référence à leur élément DOM sous-jacent. Cela nécessite une syntaxe spécifique pour typer correctement la référence et les `props`.
*   **Génériques conditionnels** : Utiliser des types conditionnels de TypeScript pour modifier le comportement ou les `props` d'un composant générique en fonction du type générique fourni.
*   **Pattern `render props` avec génériques** : Utiliser le pattern `render props` avec des génériques pour une flexibilité maximale, où le composant générique fournit des données ou une logique, et le composant enfant rend l'UI.

### Considérations d'Accessibilité, de Performance et de Sécurité

#### Accessibilité (ARIA, etc.)

Les composants génériques n'ont pas d'impact direct sur l'accessibilité, mais il est crucial de s'assurer que l'implémentation *interne* du composant respecte les directives d'accessibilité [5] [6].

*   **Rôles ARIA et attributs** : Utilisez les rôles ARIA (`role`), les états (`aria-expanded`) et les propriétés (`aria-labelledby`) appropriés pour les éléments interactifs ou structuraux générés par le composant.
*   **Gestion du focus** : Assurez-vous que la navigation au clavier est logique et que le focus est géré correctement, en particulier pour les composants complexes comme les menus déroulants ou les modales génériques.
*   **Sémantique HTML** : Préférez l'utilisation d'éléments HTML sémantiques lorsque cela est possible, plutôt que de s'appuyer uniquement sur ARIA.

#### Performance (Optimisations, Compilateur React, etc.)

La généricité elle-même n'introduit pas de surcharge de performance significative à l'exécution, car TypeScript est un sur-ensemble de JavaScript et ses types sont effacés lors de la compilation. Cependant, les pratiques de performance générales de React restent applicables [7] [8].

*   **`React.memo` et `useCallback`/`useMemo`** : Utilisez ces hooks pour mémoriser les composants génériques et les fonctions/objets passés en `props` afin d'éviter les rendus inutiles, surtout si les `props` sont des objets ou des fonctions créés à chaque rendu du parent.
*   **Compilateur React 19** : Le compilateur React, une fonctionnalité majeure de React 19, vise à optimiser automatiquement les rendus en mémorisant les composants et les expressions JSX. Les composants génériques bénéficieront de ces optimisations sans nécessiter de modifications spécifiques, à condition qu'ils suivent les règles de React [9] [10].
*   **Virtualisation de listes** : Pour les listes génériques affichant un grand nombre d'éléments, implémentez la virtualisation pour ne rendre que les éléments visibles à l'écran, améliorant ainsi considérablement les performances.

#### Sécurité (XSS, etc.)

Les composants génériques n'introduisent pas de vulnérabilités de sécurité inhérentes. Les préoccupations de sécurité sont les mêmes que pour tout autre composant React [11].

*   **Prévention des attaques XSS (Cross-Site Scripting)** : Assurez-vous que tout contenu généré dynamiquement ou provenant de sources non fiables est correctement échappé avant d'être rendu. React échappe automatiquement le contenu textuel, mais soyez vigilant avec `dangerouslySetInnerHTML`.
*   **Validation des `props`** : Validez toujours les `props` reçues, en particulier si elles proviennent d'une entrée utilisateur ou d'une API externe, pour éviter l'injection de données malveillantes.

### Recommandations de Production

*   **Standardisation** : Établissez des conventions claires pour la création et l'utilisation des composants génériques au sein de votre équipe.
*   **Bibliothèque de composants** : Intégrez les composants génériques dans une bibliothèque de composants partagée pour maximiser la réutilisabilité à travers différents projets.
*   **Tests de régression** : Mettez en place des tests de régression robustes pour garantir que les modifications apportées aux composants génériques n'introduisent pas de régressions dans les applications qui les utilisent.
*   **Surveillance des performances** : Surveillez les performances des applications utilisant des composants génériques en production pour identifier et résoudre les goulots d'étranglement potentiels.

### Références Officielles

1.  [Total TypeScript - Use generics in React to make dynamic and flexible components](https://www.totaltypescript.com/tips/use-generics-in-react-to-make-dynamic-and-flexible-components)
2.  [PlainEnglish.io - Utilising TypeScript Generics in React Components](https://javascript.plainenglish.io/utilising-typescript-generics-in-react-components-35e7badb2a14)
3.  [React Dev - Listes et clés](https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key)
4.  [OneUptime - How to Implement Generic Components in React with TypeScript](https://oneuptime.com/blog/post/2026-01-15-generic-components-react-typescript/view)
5.  [React Dev - Accessibilité](https://react.dev/learn/thinking-in-react#step-5-add-any-missing-state-and-derive-its-initial-values)
6.  [MDN Web Docs - Accessibilité dans React](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries/React_accessibility)
7.  [Telerik - React Design Patterns and Best Practices for 2025](https://www.telerik.com/blogs/react-design-patterns-best-practices)
8.  [Manifest Infotech - Top 10 React.js Best Practices Every Developer Should Know in 2026](https://manifestinfotech.com/top-10-react-js-best-practices-every-developer-should-know-in-2025/)
9.  [Inovex - React 19 & React Compiler: Elevating Developer Experience Without Compromising Performance](https://www.inovex.de/de/blog/react-19-react-compiler-elevating-developer-experience-without-compromising-performance/)
10. [Developer Way - I tried React Compiler today, and guess what...](https://www.developerway.com/posts/i-tried-react-compiler)
11. [OWASP - Cross-Site Scripting (XSS)](https://owasp.org/www-community/attacks/xss/)
