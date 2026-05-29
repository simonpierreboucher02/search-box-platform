# JSX
## JSX Syntax and Grammar

La syntaxe de JSX est une extension de la grammaire d'ECMAScript (JavaScript). Elle introduit des structures de type XML directement au sein du flux d'instructions JavaScript, créant ainsi un langage hybride puissant mais soumis à des règles grammaticales strictes. Comprendre la grammaire formelle de JSX est essentiel pour écrire du code exempt d'erreurs de compilation et optimiser la structure des arbres de composants [1] [2].

### Règles Grammaticales et Différences Clés avec HTML

Bien que JSX emprunte son apparence visuelle au HTML, sa spécification sous-jacente est radicalement différente. JSX est compilé en JavaScript pur, ce qui impose des contraintes lexicales fortes [1] [2] :

*   **Sensibilité à la casse (Case Sensitivity) :** Les composants personnalisés doivent impérativement commencer par une lettre majuscule (ex: `<MyComponent />`). Les balises commençant par une lettre minuscule sont interprétées comme des éléments HTML intrinsèques (ex: `<div />`, `<span />`) [2].
*   **Expression JavaScript obligatoire pour les valeurs non textuelles :** Contrairement à HTML où toutes les valeurs d'attributs sont des chaînes de caractères, JSX utilise des accolades `{}` pour encapsuler toute expression JavaScript valide (nombres, booléens, objets, fonctions) [1].
*   **Balises auto-fermantes strictes :** En HTML, des balises comme `<img >` ou `<input>` n'ont pas besoin d'être fermées. En JSX, l'omission de la barre oblique de fermeture (`<img />`) lève immédiatement une erreur de syntaxe à la compilation [1].

### Structure d'un Élément JSX

Un élément JSX est composé de trois parties principales : la balise d'ouverture (JSXOpeningElement), les attributs (JSXAttributes), et les enfants (JSXChildren) optionnels suivis de la balise de fermeture (JSXClosingElement).

```
Élément JSX Complet
 ├── Balise d'ouverture : <MyComponent
 ├── Attributs :            id="main" active={true}
 ├── Fin d'ouverture :    >
 ├── Enfants :              <p>Contenu</p>
 └── Balise de fermeture : </MyComponent>
```

#### 1. Balise d'ouverture et Identifiants
L'identifiant de la balise peut être :
*   Un identifiant simple (ex: `div`, `Button`).
*   Un nom qualifié par un point (ex: `Form.Input`), utile pour les espaces de noms de composants.
*   Un Fragment vide (`<>`), qui n'a ni attributs ni identifiant.

#### 2. Les Attributs JSX
Les attributs sont passés sous forme de paires clé-valeur. Les clés doivent être des identifiants valides ou des espaces de noms (comme `aria-*` ou `data-*`) [1]. Les valeurs peuvent être :
*   Des chaînes de caractères littérales entre guillemets doubles ou simples : `label="Nom"`.
*   Des expressions JavaScript complexes enveloppées d'accolades : `count={42}` ou `style={{ color: 'red' }}` [1].
*   Des attributs sans valeur, qui sont implicitement évalués à `true` : `<input disabled />` équivaut à `<input disabled={true} />`.

#### 3. Les Enfants JSX (JSXChildren)
Tout ce qui se trouve entre la balise d'ouverture et de fermeture est considéré comme enfant. JSX accepte plusieurs types d'enfants :
*   **Texte brut :** Les chaînes de caractères littérales.
*   **Éléments JSX imbriqués :** Permet la composition d'arbres complexes.
*   **Expressions JavaScript :** Évaluées dynamiquement à l'aide d'accolades.
*   **Commentaires :** Doivent être écrits sous forme d'expressions JavaScript multi-lignes : `{/* Mon commentaire JSX */}`.

### Gestion des Espaces Blancs (Whitespace)

La grammaire de JSX gère les espaces blancs de manière spécifique pour éviter de polluer le rendu DOM :
1.  Les espaces blancs en début et en fin de ligne sur des lignes multiples sont supprimés.
2.  Les lignes vides sont entièrement ignorées.
3.  Les espaces blancs adjacents au sein d'une même ligne sont condensés en un seul espace.
4.  Pour forcer un espace blanc explicite entre deux éléments sur des lignes différentes, il convient d'utiliser une expression JavaScript : `{' '}`.

### Exemple de Syntaxe et Cas Limites

L'exemple suivant illustre l'utilisation de noms qualifiés, de commentaires, de forçage d'espaces blancs et d'expressions complexes :

```tsx
import React from 'react';

// Espace de noms pour les composants
const UI = {
  Card: ({ children }: { children: React.ReactNode }) => <div className="card">{children}</div>,
  Title: ({ text }: { text: string }) => <h3 className="card-title">{text}</h3>
};

export default function AdvancedSyntaxDemo() {
  const isPremium = true;
  const cardId = "user-card-99";

  return (
    <UI.Card>
      {/* Rendu du titre via un nom qualifié */}
      <UI.Title text="Détails du Compte" />
      
      <p id={cardId} className="description">
        Statut de l'utilisateur : 
        {' '} {/* Espace blanc forcé entre le texte et l'élément dynamique */}
        <span className={isPremium ? 'badge-gold' : 'badge-silver'}>
          {isPremium ? 'Membre Premium' : 'Membre Standard'}
        </span>
      </p>

      <input 
        type="text" 
        placeholder="Modifier le profil..." 
        disabled={!isPremium} // Expression booléenne
      />
    </UI.Card>
  );
}
```

### Pièges Courants et Erreurs de Syntaxe

*   **Utiliser des commentaires HTML :** Écrire `<!-- commentaire -->` en JSX lève une erreur de compilation immédiate. Utilisez toujours `{/* commentaire */}`.
*   **Oublier de fermer une balise vide :** Écrire `<br>` au lieu de `<br />` provoquera l'échec de la compilation du fichier.
*   **Erreur d'échappement de caractères :** Les caractères comme `<` ou `>` dans le texte brut peuvent perturber l'analyseur syntaxique. Utilisez des entités HTML (ex: `&lt;` pour `<`) ou enveloppez le texte dans une chaîne JavaScript : `{'<'}`.

### Références

[1] React Official Documentation, "Writing Markup with JSX": https://react.dev/learn/writing-markup-with-jsx  
[2] TypeScript Official Documentation, "JSX Handbook": https://www.typescriptlang.org/docs/handbook/jsx.html
