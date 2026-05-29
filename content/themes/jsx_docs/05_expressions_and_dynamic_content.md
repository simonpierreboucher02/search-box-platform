# JSX
## Expressions and Dynamic Content

JSX permet d'injecter dynamiquement des expressions JavaScript au sein du balisage statique en utilisant des accolades `{}`. Ces accolades agissent comme une "fenêtre" ouverte sur le monde JavaScript, permettant d'évaluer des variables, d'appeler des fonctions, d'effectuer des opérations arithmétiques ou de manipuler des objets directement lors de la phase de rendu du composant [1].

### Utilisation des Accolades `{}` : Règles de Base

Les accolades ne peuvent être insérées que dans deux contextes précis au sein de JSX [1] :

1.  **Comme contenu textuel** directement à l'intérieur d'une balise : `<h1>{username}</h1>` [1].
2.  **Comme valeur d'un attribut**, immédiatement après le signe `=` : `<img src={avatarUrl} />`. Notez que l'utilisation simultanée de guillemets et d'accolades (ex: `src="{avatarUrl}"`) est incorrecte et passera la chaîne littérale `"{avatarUrl}"` au lieu d'évaluer la variable [1].

#### Ce qui est autorisé entre les accolades :
Toute expression JavaScript qui retourne une valeur peut être placée entre accolades :
*   Variables locales et propriétés d'objets : `{user.name}` [1].
*   Appels de fonctions : `{formatDate(new Date())}` [1].
*   Opérations mathématiques et logiques : `{count + 1}` ou `{isLogged && 'Connecté'}`.
*   Littéraux d'objets (nécessite une double paire d'accolades `{{}}`) : `style={{ color: 'blue' }}` [1].

#### Ce qui est interdit :
Les instructions de contrôle de flux qui ne retournent pas directement de valeur (Statements) ne sont pas autorisées au sein des accolades JSX :
*   Les boucles traditionnelles (`for`, `while`).
*   Les structures conditionnelles complexes (`if`, `switch`).
*   Les déclarations de variables (`let`, `const`).

### Le Phénomène des "Doubles Accolades" `{{}}`

L'utilisation de la syntaxe `{{ ... }}` suscite parfois des interrogations. Il ne s'agit pas d'un opérateur ou d'une syntaxe spéciale de React, mais simplement de **l'imbrication d'un objet JavaScript littéral à l'intérieur d'accolades d'expression JSX** [1].

```tsx
// Exemple d'inline style utilisant les doubles accolades
<div style={{ backgroundColor: 'black', padding: '10px' }}>
  Contenu stylisé
</div>
```

Dans cet exemple, la paire d'accolades externe ouvre la fenêtre JavaScript, et la paire interne définit l'objet de style `{ backgroundColor: 'black', padding: '10px' }` [1].

### Évaluation des Types de Données par React

Lors du rendu d'expressions dynamiques, React traite les différents types de données de manière spécifique :

| Type de Donnée | Comportement de Rendu dans JSX | Exemple |
| :--- | :--- | :--- |
| `string`, `number` | Rendu sous forme de texte brut dans le DOM | `{42}` affiche `42` |
| `boolean` | Ignoré, ne produit aucun rendu (considéré comme un "trou") | `{true}` n'affiche rien |
| `null`, `undefined` | Ignoré, ne produit aucun rendu | `{null}` n'affiche rien |
| `Array` | Chaque élément du tableau est évalué et rendu séquentiellement | `{[<li key={1}>A</li>, <li key={2}>B</li>]}` |
| `Object` | **Erreur fatale de rendu** (sauf s'il s'agit d'un élément React) | `{ {name: 'Jean'} }` fait planter l'application |

### Exemple Pratique d'Expressions Dynamiques

Le composant suivant montre comment combiner variables, objets de configuration, appels de fonctions et formatage conditionnel au sein d'expressions JSX :

```tsx
const CONFIG = {
  theme: {
    dark: { backgroundColor: '#1e1e1e', color: '#ffffff' },
    light: { backgroundColor: '#ffffff', color: '#000000' }
  }
};

function formatUserRole(role: 'admin' | 'user') {
  return role.toUpperCase();
}

interface DashboardProps {
  user: {
    name: string;
    role: 'admin' | 'user';
    loginCount: number;
  };
  isDarkMode: boolean;
}

export default function Dashboard({ user, isDarkMode }: DashboardProps) {
  const currentTheme = isDarkMode ? CONFIG.theme.dark : CONFIG.theme.light;

  return (
    <div style={currentTheme} className="dashboard-panel">
      {/* Expression textuelle simple */}
      <h1>Bienvenue, {user.name} !</h1>

      {/* Appel de fonction dans JSX */}
      <p>Rôle : <strong>{formatUserRole(user.role)}</strong></p>

      {/* Évaluation arithmétique */}
      <p>Visites restantes avant bonus : {10 - user.loginCount}</p>

      {/* Rendu conditionnel d'un message si admin */}
      {user.role === 'admin' && (
        <div className="admin-alert">
          Mode administration activé à : {new Date().toLocaleTimeString()}
        </div>
      )}
    </div>
  );
}
```

### Pièges Courants à Éviter

*   **Rendu accidentel du nombre `0` :** L'utilisation de l'opérateur logique `&&` avec un nombre égal à `0` (ex: `{items.length && <List />}`) entraînera l'affichage du chiffre `0` dans l'interface si le tableau est vide. Pour l'éviter, transformez toujours l'expression en un booléen explicite : `{items.length > 0 && <List />}`.
*   **Tenter d'afficher un objet brut :** Tenter d'injecter directement un objet comme `{user}` dans le texte brut lèvera une erreur d'exécution. Utilisez toujours une propriété spécifique `{user.name}` ou sérialisez l'objet pour le débogage : `{JSON.stringify(user)}`.

### Références

[1] React Official Documentation, "JavaScript in JSX with Curly Braces": https://react.dev/learn/javascript-in-jsx-with-curly-braces
