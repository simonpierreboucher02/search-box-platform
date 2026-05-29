# TSX
## TSX Syntax and Language Rules

### Aperçu et Concepts clés

TSX est une extension syntaxique de TypeScript qui permet d'intégrer du code JSX (JavaScript XML) directement dans les fichiers TypeScript. Développé initialement par Facebook pour son framework React, JSX, et par extension TSX, offre une manière déclarative de décrire l'interface utilisateur. Il combine la puissance de JavaScript (ou TypeScript) avec la familiarité de la syntaxe HTML, facilitant ainsi la création de composants d'interface utilisateur dynamiques et réutilisables. TSX apporte en outre la robustesse du système de types de TypeScript à JSX, permettant une vérification statique des types pour les éléments, les propriétés et les enfants des composants, ce qui réduit considérablement les erreurs à l'exécution et améliore la maintenabilité du code.

### Terminologie

*   **JSX (JavaScript XML)** : Une extension syntaxique pour JavaScript qui permet d'écrire du code ressemblant à du HTML au sein de fichiers JavaScript. Il est transpilé en appels de fonction JavaScript (par exemple, `React.createElement`).
*   **TSX (TypeScript XML)** : L'équivalent de JSX pour TypeScript. Il permet d'utiliser la syntaxe JSX dans des fichiers `.tsx`, bénéficiant de la vérification de type de TypeScript.
*   **Éléments Intrinsèques (Intrinsic Elements)** : Des éléments HTML ou SVG natifs (par exemple, `<div>`, `<span>`, `<svg>`). En JSX/TSX, ils commencent par une lettre minuscule et sont émis comme des chaînes de caractères lors de la compilation (par exemple, `React.createElement("div")`).
*   **Éléments Basés sur la Valeur (Value-based Elements)** : Des composants React personnalisés (par exemple, `<MyComponent>`). Ils commencent par une lettre majuscule et sont émis comme des références à des fonctions ou des classes lors de la compilation (par exemple, `React.createElement(MyComponent)`).
*   **Compilateur React (React Compiler)** : Un optimiseur de performance introduit avec React 19 qui automatise la mémoïsation des composants et des hooks, réduisant le besoin de `useMemo` et `useCallback` manuels.
*   **Actions (Actions)** : Une nouvelle fonctionnalité de React 19 pour gérer les mutations de données et les mises à jour d'état en réponse à des événements (par exemple, soumissions de formulaires). Elles gèrent automatiquement les états d'attente, les erreurs et les mises à jour optimistes.
*   **`useOptimistic` Hook** : Un hook de React 19 qui permet d'afficher immédiatement un état optimiste de l'interface utilisateur pendant qu'une opération asynchrone est en cours, avec la possibilité de revenir à l'état précédent en cas d'échec.
*   **`useFormStatus` Hook** : Un hook de React 19 qui permet aux composants enfants d'un `<form>` d'accéder à l'état de soumission de ce formulaire (par exemple, `pending`).
*   **`use` Hook** : Un hook de React 19 qui permet de lire la valeur d'une promesse ou d'un contexte directement dans le rendu d'un composant, simplifiant la gestion des données asynchrones avec Suspense.

### Comportement du système de types

Le système de types de TypeScript joue un rôle crucial dans la validation de la syntaxe TSX. Il distingue les éléments intrinsèques des éléments basés sur la valeur et applique des règles de typage différentes pour chacun.

#### Le namespace `JSX`

Le typage de JSX dans TypeScript est géré par le namespace `JSX`. Ce namespace peut être défini à différents endroits selon l'option de compilation `jsx`.

*   **Modes `preserve`, `react`, `react-native` (runtime classique)** : Le namespace `JSX` doit être défini sur l'identifiant de niveau supérieur de la fabrique JSX (par exemple, `React.JSX` pour `React.createElement`).
    ```typescript
    export function createElement(): any;
    export namespace JSX { /* ... */ }
    ```
    L'importation de React doit se faire via `import * as React from 'react';`.

*   **Modes `react-jsx`, `react-jsxdev` (runtime automatique)** : Le namespace `JSX` doit être exporté depuis les points d'entrée correspondants (par exemple, `${jsxImportSource}/jsx-runtime` ou `${jsxImportSource}/jsx-dev-runtime`).
    ```typescript
    export namespace JSX { /* ... */ }
    ```

Si le namespace `JSX` n'est pas disponible à l'emplacement approprié, les runtimes classique et automatique se rabattent sur le namespace `JSX` global.

#### Éléments Intrinsèques

Les éléments intrinsèques sont vérifiés par l'interface spéciale `JSX.IntrinsicElements`. Par défaut, si cette interface n'est pas spécifiée, tous les éléments intrinsèques sont acceptés sans vérification de type. Cependant, si elle est présente, le nom de l'élément intrinsèque est recherché comme une propriété de cette interface.

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: any;
  }
}

<foo />; // ok
<bar />; // erreur, car 'bar' n'est pas défini dans IntrinsicElements
```

Il est également possible de spécifier un indexeur de chaîne générique sur `JSX.IntrinsicElements` pour accepter tous les noms d'éléments intrinsèques:

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
```

#### Éléments Basés sur la Valeur (Composants)

Les éléments basés sur la valeur sont simplement recherchés par les identifiants qui sont dans la portée. TypeScript tente de résoudre l'expression JSX d'abord comme un **Composant Fonctionnel (Function Component - FC)**, puis comme un **Composant de Classe (Class Component)** si la première tentative échoue.

*   **Composant Fonctionnel** : La fonction reçoit un objet `props` comme premier argument. Le type de retour doit être assignable à `JSX.Element`.
    ```typescript
    interface FooProp { name: string; X: number; Y: number; }
    function ComponentFoo(prop: FooProp) {
      return <AnotherComponent name={prop.name} />;
    }
    ```
    Les surcharges de fonction peuvent également être utilisées pour les composants fonctionnels.

*   **Composant de Classe** : Le type de la classe du composant doit être assignable à `JSX.ElementClass`. Par défaut, `JSX.ElementClass` est `{}` (n'importe quelle classe), mais il peut être augmenté pour limiter l'utilisation de JSX aux types qui se conforment à une interface spécifique (par exemple, avoir une méthode `render`).
    ```typescript
declare namespace JSX {
  interface ElementClass { render: any; }
}
class MyComponent { render() {} }
<MyComponent />; // ok
class NotAValidComponent {} 
<NotAValidComponent />; // erreur, car NotAValidComponent n'a pas de méthode render
    ```

#### Vérification de type des attributs

La vérification de type des attributs dépend du type d'élément. Pour les éléments intrinsèques, c'est le type de la propriété sur `JSX.IntrinsicElements`. Pour les éléments basés sur la valeur, c'est le type d'une propriété sur le type d'instance de l'élément, déterminée par `JSX.ElementAttributesProperty`.

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: { bar?: boolean };
  }
}
// Le type d'attributs d'élément pour 'foo' est '{bar?: boolean}'
<foo bar />;
```

Si `JSX.ElementAttributesProperty` n'est pas fourni, le type du premier paramètre du constructeur de l'élément de classe ou de l'appel du composant fonctionnel est utilisé à la place. Le type d'attribut d'élément est utilisé pour vérifier les attributs dans le JSX, supportant les propriétés optionnelles et requises. L'opérateur de propagation (`...props`) est également supporté.

#### Vérification de type des enfants (Children Type Checking)

TypeScript 2.3 a introduit la vérification de type des enfants. `children` est une propriété spéciale dans un type d'attributs d'élément où les `JSXExpression` enfants sont insérés dans les attributs. `JSX.ElementChildrenAttribute` est utilisé pour déterminer le nom des enfants au sein de ces propriétés.

```typescript
declare namespace JSX {
  interface ElementChildrenAttribute { children: {}; // spécifie le nom des enfants à utiliser }
}
```

Le type des enfants peut être spécifié comme n'importe quel autre attribut, ce qui permet de surcharger le type par défaut.

#### Type de résultat JSX

Par défaut, le résultat d'une expression JSX est typé comme `any`. Il est possible de personnaliser ce type en spécifiant l'interface `JSX.Element`. Cependant, cette interface ne permet pas de récupérer des informations de type sur l'élément, les attributs ou les enfants du JSX.

#### Type de retour de fonction JSX

Par défaut, les composants fonctionnels doivent retourner `JSX.Element | null`. Depuis TypeScript 5.1, `JSX.ElementType` peut être spécifié pour remplacer ce qui est un type de composant JSX valide.

### Comportement du rendu

Le comportement du rendu en TSX est intrinsèquement lié à la manière dont le code JSX est transpilé en JavaScript. Historiquement, JSX était transpilé en appels à `React.createElement`. Avec l'introduction de la nouvelle transformation JSX (New JSX Transform) et de React 17+, le processus a évolué pour ne plus nécessiter l'importation explicite de React dans chaque fichier.

#### Options du compilateur `jsx`

TypeScript offre plusieurs modes `jsx` qui influencent la sortie de la transpilation :

| Mode             | Entrée      | Sortie                               | Extension du fichier de sortie |
| :--------------- | :---------- | :----------------------------------- | :----------------------------- |
| `preserve`       | `<div />`   | `<div />`                            | `.jsx`                         |
| `react`          | `<div />`   | `React.createElement("div")`         | `.js`                          |
| `react-native`   | `<div />`   | `<div />`                            | `.js`                          |
| `react-jsx`      | `<div />`   | `_jsx("div", {}, void 0);`           | `.js`                          |
| `react-jsxdev`   | `<div />`   | `_jsxDEV("div", {}, void 0, false, {...}, this);` | `.js`                          |

*   **`preserve`** : Conserve le JSX tel quel dans la sortie, nécessitant une étape de transformation ultérieure (par exemple, Babel).
*   **`react`** : Émet `React.createElement`. C'est le mode classique.
*   **`react-jsx`** : Utilise la nouvelle transformation JSX, émettant `_jsx` ou `_jsxs` depuis `react/jsx-runtime`. Ce mode est recommandé pour les applications modernes car il n'exige pas l'importation de React dans chaque fichier et peut potentiellement offrir de meilleures performances.
*   **`react-jsxdev` :** Similaire à `react-jsx` mais inclut des informations de débogage supplémentaires, utile pour le développement.

L'option `jsx` est configurée dans le fichier `tsconfig.json`.

### Architecture des composants

L'architecture des composants en TSX suit les principes de React, mais avec l'avantage du typage statique. Les composants sont les blocs de construction fondamentaux des interfaces utilisateur React.

*   **Composants Fonctionnels (Functional Components)** : Avec l'avènement des Hooks, les composants fonctionnels sont devenus la norme pour la plupart des cas d'utilisation. Ils sont plus simples à écrire, à tester et à raisonner. TypeScript permet de typer précisément les `props` et l'état des hooks.
    ```tsx
    import React, { useState, FC } from 'react';

    interface ButtonProps {
      label: string;
      onClick: () => void;
      variant?: 'primary' | 'secondary';
    }

    const Button: FC<ButtonProps> = ({ label, onClick, variant = 'primary' }) => {
      return (
        <button className={`btn btn-${variant}`} onClick={onClick}>
          {label}
        </button>
      );
    };

    export default Button;
    ```

*   **Composants de Classe (Class Components)** : Bien que toujours supportés, ils sont moins utilisés dans les nouvelles bases de code en raison de la complexité de la gestion de `this` et des méthodes de cycle de vie par rapport aux Hooks. TypeScript permet de typer l'état (`state`) et les propriétés (`props`) de manière rigoureuse.

**React 19 et l'architecture des composants** : React 19 met l'accent sur les composants fonctionnels et les Hooks. Les **Server Components** sont une option nouvelle et importante qui permet de rendre les composants côté serveur, réduisant ainsi la taille du bundle client et permettant un accès direct aux ressources backend. Cette approche est particulièrement pertinente pour les frameworks comme Next.js.

### Syntaxe et règles d'écriture

La syntaxe TSX est une surcouche de JSX, intégrant les règles de typage de TypeScript. Voici les règles fondamentales à respecter pour écrire du code TSX propre et efficace :

1.  **Élément racine unique** : Chaque composant TSX doit retourner un seul élément racine. Pour retourner plusieurs éléments, ils doivent être enveloppés dans un élément parent (par exemple, `<div>`, `<section>`) ou un `Fragment` React (`<>...</>`).
    ```tsx
    // Correct
    function MyComponent() {
      return (
        <>
          <h1>Titre</h1>
          <p>Paragraphe</p>
        </>
      );
    }

    // Incorrect
    // function MyComponent() {
    //   return (
    //     <h1>Titre</h1>
    //     <p>Paragraphe</p>
    //   );
    // }
    ```

2.  **Accolades pour les expressions JavaScript** : Les expressions JavaScript peuvent être intégrées directement dans le TSX en les entourant d'accolades `{}`. Cela permet de rendre dynamiquement des valeurs, d'appeler des fonctions ou d'effectuer des calculs.
    ```tsx
    const name = "Alice";
    const element = <h1>Bonjour, {name}!</h1>;

    function formatUser(user: { firstName: string; lastName: string }) {
      return user.firstName + ' ' + user.lastName;
    }

    const user = { firstName: 'Bob', lastName: 'Dupont' };
    const greeting = <p>Bienvenue, {formatUser(user)}</p>;
    ```

3.  **`camelCase` pour les attributs** : Contrairement au HTML standard, les attributs en TSX utilisent la convention `camelCase`. Par exemple, `class` devient `className`, et `tabindex` devient `tabIndex`.
    ```tsx
    <button className="my-button" tabIndex={0}>Cliquer</button>
    ```

4.  **Balises auto-fermantes** : Les éléments qui n'ont pas d'enfants doivent être auto-fermants avec une barre oblique finale (`/`).
    ```tsx
    <img src="logo.png" alt="Logo" />
    <input type="text" />
    ```

5.  **Commentaires en TSX** : Les commentaires en TSX sont écrits à l'intérieur d'accolades et utilisent la syntaxe de commentaire JavaScript (`/* ... */` ou `//`).
    ```tsx
    <div>
      {/* Ceci est un commentaire en TSX */}
      <p>Contenu</p>
      {/*
        Ceci est un commentaire
        sur plusieurs lignes
      */}
    </div>
    ```

6.  **Rendu conditionnel** : Le rendu conditionnel peut être réalisé à l'aide d'opérateurs ternaires ou de l'opérateur logique `&&`.
    ```tsx
    interface UserProps { isLoggedIn: boolean; username?: string; }

    const UserGreeting: FC<UserProps> = ({ isLoggedIn, username }) => {
      return (
        <div>
          {isLoggedIn ? (
            <h2>Bienvenue, {username}!</h2>
          ) : (
            <h2>Veuillez vous connecter.</h2>
          )}
          {isLoggedIn && <p>Vous êtes connecté.</p>}
        </div>
      );
    };
    ```

7.  **Propriété `key` pour les listes** : Lors du rendu de listes d'éléments, chaque élément doit avoir une propriété `key` unique. Cela aide React à identifier les éléments qui ont changé, ont été ajoutés ou supprimés, améliorant ainsi les performances et prévenant les problèmes.
    ```tsx
    interface Item { id: number; name: string; }

    const ItemList: FC<{ items: Item[] }> = ({ items }) => {
      return (
        <ul>
          {items.map(item => (
            <li key={item.id}>{item.name}</li>
          ))}
        </ul>
      );
    };
    ```

8.  **Opérateur `as` pour les assertions de type** : En TSX, l'opérateur `as` doit être utilisé pour les assertions de type au lieu des crochets angulaires (`<Type>`) pour éviter les ambiguïtés avec la syntaxe JSX.
    ```typescript
    const myElement = <div /> as HTMLElement;
    ```

### Workflows communs et Exemples concrets du monde réel

Les workflows modernes avec TSX et React 19 en 2025/2026 mettent l'accent sur la performance, la sécurité et une meilleure expérience développeur grâce à TypeScript et aux nouvelles fonctionnalités de React.

#### Exemple : Formulaire de contact typé avec React 19 Actions et `useOptimistic`

Cet exemple illustre un formulaire de contact typé avec TypeScript, utilisant les nouvelles fonctionnalités de React 19 comme les Actions et le hook `useOptimistic` pour une expérience utilisateur fluide et une gestion robuste des données.

`src/actions/contact.ts` (Server Action)
```typescript
'use server';

import { z } from 'zod';

// Définition du schéma de validation avec Zod
const contactFormSchema = z.object({
  name: z.string().min(1, "Le nom est requis."),
  email: z.string().email("L'adresse email n'est pas valide."),
  message: z.string().min(10, "Le message doit contenir au moins 10 caractères."),
});

interface ContactFormState {
  message: string;
  errors?: { name?: string[]; email?: string[]; message?: string[]; };
  success?: boolean;
}

export async function submitContactForm(
  prevState: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const parsed = contactFormSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    message: formData.get('message'),
  });

  if (!parsed.success) {
    return {
      message: 'Erreur de validation.',
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, email, message } = parsed.data;

  // Simuler un appel API ou une logique métier
  await new Promise(resolve => setTimeout(resolve, 1500));

  if (name.includes('erreur')) {
    return { message: 'Une erreur simulée est survenue lors de l\'envoi.', success: false };
  }

  console.log('Formulaire soumis avec succès:', { name, email, message });
  return { message: 'Votre message a été envoyé avec succès !', success: true };
}
```

`src/components/ContactForm.tsx` (Client Component)
```tsx
'use client';

import React, { useRef, useOptimistic } from 'react';
import { useActionState, useFormStatus } from 'react-dom';
import { submitContactForm } from '../actions/contact';

interface ContactFormState {
  message: string;
  errors?: { name?: string[]; email?: string[]; message?: string[]; };
  success?: boolean;
}

const initialState: ContactFormState = { message: '' };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary">
      {pending ? 'Envoi en cours...' : 'Envoyer le message'}
    </button>
  );
}

export default function ContactForm() {
  const [state, formAction] = useActionState(submitContactForm, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  // Utilisation de useOptimistic pour un feedback immédiat
  const [optimisticMessage, addOptimisticMessage] = useOptimistic(
    state.message,
    (currentState, newMessage: string) => newMessage
  );

  React.useEffect(() => {
    if (state.success) {
      addOptimisticMessage(state.message);
      formRef.current?.reset(); // Réinitialiser le formulaire après succès
    } else if (state.message && !state.success) {
      addOptimisticMessage(state.message);
    }
  }, [state, addOptimisticMessage]);

  const handleSubmit = async (formData: FormData) => {
    addOptimisticMessage('Envoi de votre message...');
    formAction(formData);
  };

  return (
    <form ref={formRef} action={handleSubmit} className="space-y-4 p-4 border rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">Contactez-nous</h2>
      {optimisticMessage && (
        <p className={`text-sm ${state.success ? 'text-green-600' : 'text-red-600'}`}>
          {optimisticMessage}
        </p>
      )}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom</label>
        <input
          type="text"
          id="name"
          name="name"
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
          required
        />
        {state.errors?.name && (
          <p className="text-red-500 text-xs mt-1">{state.errors.name.join(', ')}</p>
        )}
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
          required
        />
        {state.errors?.email && (
          <p className="text-red-500 text-xs mt-1">{state.errors.email.join(', ')}</p>
        )}
      </div>
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-gray-700">Message</label>
        <textarea
          id="message"
          name="message"
          rows={4}
          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
          required
        ></textarea>
        {state.errors?.message && (
          <p className="text-red-500 text-xs mt-1">{state.errors.message.join(', ')}</p>
        )}
      </div>
      <SubmitButton />
    </form>
  );
}
```

`src/app/page.tsx` (Root Layout ou Page)
```tsx
import ContactForm from '../components/ContactForm';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-24">
      <ContactForm />
    </main>
  );
}
```

Cet exemple montre comment combiner TypeScript pour la validation et le typage, les Server Actions de React 19 pour la logique métier côté serveur, et les hooks `useActionState` et `useOptimistic` pour une gestion d'état réactive et une expérience utilisateur améliorée.

### Bonnes pratiques (Best practices)

1.  **Utiliser TypeScript de manière stricte** : Configurer `tsconfig.json` avec des options strictes (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, etc.) pour tirer pleinement parti du système de types de TypeScript et prévenir les erreurs courantes.
2.  **Adopter la nouvelle transformation JSX** : Utiliser le mode `jsx: 'react-jsx'` dans `tsconfig.json` pour bénéficier des optimisations et ne plus avoir besoin d'importer `React` explicitement.
3.  **Privilégier les composants fonctionnels et les Hooks** : Pour la plupart des cas d'utilisation, les composants fonctionnels avec Hooks sont plus lisibles, plus faciles à tester et à maintenir que les composants de classe.
4.  **Typer les `props` et l'état de manière explicite** : Toujours définir des interfaces ou des types pour les `props` des composants et l'état des hooks afin d'assurer la sécurité des types et une meilleure autocomplétion.
5.  **Découper les composants en petites unités réutilisables** : Favoriser la composition de composants en créant de petits composants avec une seule responsabilité. Utiliser la prop `children` pour des layouts flexibles.
6.  **Organiser le code par fonctionnalité** : Plutôt que de regrouper les fichiers par type (par exemple, `/components`, `/hooks`), organiser le code par fonctionnalité ou domaine (par exemple, `/features/authentication`, `/features/products`). Cela améliore la modularité et la maintenabilité.
7.  **Utiliser les Server Components de React 19 judicieusement** : Pour le contenu statique et la récupération initiale des données, privilégier les Server Components. Utiliser les Client Components (`'use client'`) uniquement lorsque l'interactivité, l'état ou les API spécifiques au navigateur sont nécessaires.
8.  **Exploiter le Compilateur React** : Avec React 19, faire confiance au compilateur pour la mémoïsation automatique. Réduire l'utilisation manuelle de `useMemo` et `useCallback` sauf dans des cas extrêmes où le compilateur pourrait avoir besoin d'une indication.
9.  **Gérer les mutations de données avec les Actions** : Utiliser les Actions de React 19 pour les soumissions de formulaires et les mutations de données. Cela simplifie la gestion des états d'attente, des erreurs et des mises à jour optimistes.
10. **Optimisations d'accessibilité (ARIA)** : Intégrer les attributs ARIA directement dans le JSX pour améliorer l'accessibilité des applications. Par exemple, `aria-label`, `role`, `aria-labelledby`.
11. **Optimisations de performance** : En plus du Compilateur React, utiliser le lazy loading (`React.lazy` et `Suspense`) et le code splitting pour réduire la taille du bundle initial et améliorer le temps de chargement.
12. **Sécurité (XSS)** : Bien que React échappe par défaut le contenu, être vigilant avec `dangerouslySetInnerHTML`. Utiliser des bibliothèques de sanitisation (par exemple, DOMPurify) et des types de marque (`branded types`) avec TypeScript pour garantir que seul le contenu approuvé est rendu.

### Erreurs courantes à éviter (Common mistakes)

1.  **Oublier la propriété `key` dans les listes** : Cela peut entraîner des problèmes de performance et des comportements inattendus lors de la mise à jour des listes.
2.  **Utiliser des index comme `key`** : Bien que cela puisse fonctionner, l'utilisation d'index comme clés est une anti-pattern si l'ordre des éléments de la liste peut changer, car cela peut entraîner des problèmes de rendu et d'état.
3.  **Ne pas typer les `props` ou l'état** : Cela annule l'un des principaux avantages de TypeScript en perdant la vérification de type et l'autocomplétion.
4.  **Utiliser `any` de manière excessive** : L'utilisation de `any` doit être minimisée car elle désactive la vérification de type pour cette partie du code.
5.  **Mélanger les éléments intrinsèques et les composants avec la même casse** : Les éléments intrinsèques doivent commencer par une minuscule, les composants par une majuscule. Ne pas respecter cette convention peut entraîner des erreurs de compilation ou de rendu.
6.  **Ignorer les avertissements du compilateur TypeScript** : Les avertissements sont souvent des indicateurs de problèmes potentiels qui peuvent devenir des bugs à l'exécution.
7.  **Abuser de `dangerouslySetInnerHTML`** : Cette prop est une porte ouverte aux attaques XSS si le contenu n'est pas correctement sanitisé.
8.  **Ne pas gérer les états de chargement et d'erreur pour les données asynchrones** : Cela conduit à une mauvaise expérience utilisateur et à des applications fragiles.
9.  **Optimisation prématurée** : Avant React 19, l'abus de `useMemo` et `useCallback` pouvait parfois nuire à la performance. Avec le Compilateur React, il est encore plus important de laisser le compilateur faire son travail et de n'optimiser manuellement que lorsque des goulots d'étranglement sont avérés.

### Techniques avancées

1.  **Branded Types pour la sécurité** : Utiliser des types de marque (`branded types`) avec TypeScript pour distinguer les chaînes de caractères sanitisées des non-sanitisées, renforçant ainsi la sécurité contre les attaques XSS.
    ```typescript
    // Exemple de Branded Type pour du HTML sûr
    export type TrustedHtml = string & { readonly __brand: 'TrustedHtml' };

    // Fonction de sanitisation qui retourne un TrustedHtml
    function sanitizeHtml(content: string): TrustedHtml {
      // ... logique de sanitisation avec DOMPurify ou équivalent
      return content as TrustedHtml;
    }

    // Composant qui n'accepte que du TrustedHtml
    interface SafeHtmlProps { content: TrustedHtml; }
    function SafeHtml({ content }: SafeHtmlProps) {
      return <div dangerouslySetInnerHTML={{ __html: content }} />;
    }

    // Utilisation
    const userInput = "<script>alert('XSS')</script><p>Hello</p>";
    const safeContent = sanitizeHtml(userInput);
    <SafeHtml content={safeContent} />;
    // <SafeHtml content={userInput} /> // Erreur TypeScript
    ```

2.  **Génération de types à partir de schémas (Zod, Yup)** : Utiliser des bibliothèques de validation de schémas comme Zod ou Yup pour définir la forme des données (par exemple, les `props` des composants, les données d'API) et générer automatiquement les types TypeScript correspondants. Cela garantit la cohérence entre la validation à l'exécution et le typage statique.
    ```typescript
    import { z } from 'zod';

    const UserSchema = z.object({
      id: z.string().uuid(),
      name: z.string().min(1),
      email: z.string().email(),
    });

    type User = z.infer<typeof UserSchema>; // Génère le type User à partir du schéma

    interface UserProfileProps { user: User; }

    const UserProfile: FC<UserProfileProps> = ({ user }) => {
      return (
        <div>
          <p>ID: {user.id}</p>
          <p>Nom: {user.name}</p>
          <p>Email: {user.email}</p>
        </div>
      );
    };
    ```

3.  **Pattern de Composants Composés (Compound Components)** : Concevoir des composants qui travaillent ensemble pour partager un état implicite et une logique, offrant une API plus flexible et expressive. TypeScript aide à garantir que les composants enfants sont utilisés correctement avec le composant parent.

4.  **Utilisation avancée des Hooks personnalisés** : Créer des Hooks personnalisés pour encapsuler des logiques d'état complexes et réutilisables, améliorant la lisibilité et la maintenabilité du code. Typer rigoureusement les entrées et sorties de ces hooks.

5.  **Suspense pour la gestion des données** : Avec React 19, le hook `use` et `Suspense` permettent une gestion plus élégante des données asynchrones, en suspendant le rendu du composant jusqu'à ce que les données soient prêtes. Cela simplifie la logique de chargement et d'erreur.

### Considérations d'accessibilité (ARIA, etc.)

L'accessibilité est un aspect fondamental du développement web moderne. TSX, en tant qu'extension de JSX, permet d'intégrer directement les attributs ARIA (Accessible Rich Internet Applications) pour améliorer l'expérience des utilisateurs de technologies d'assistance.

*   **Attributs ARIA** : Utiliser des attributs comme `aria-label`, `role`, `aria-labelledby`, `aria-describedby`, `aria-expanded`, `aria-haspopup`, etc., pour fournir des informations sémantiques supplémentaires aux lecteurs d'écran et autres outils d'assistance.
    ```tsx
    <button aria-label="Fermer la modale" onClick={handleClose}>
      X
    </button>

    <div role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h2 id="modal-title">Titre de la modale</h2>
      {/* ... contenu ... */}
    </div>
    ```
*   **Gestion du focus** : Assurer une gestion correcte du focus pour la navigation au clavier, en particulier pour les modales, les menus déroulants et les formulaires. Utiliser `tabIndex` si nécessaire, mais privilégier les éléments interactifs natifs.
*   **Sémantique HTML** : Utiliser les éléments HTML sémantiques (`<button>`, `<nav>`, `<main>`, `<aside>`, `<footer>`, `<header>`, etc.) appropriés plutôt que des `div` génériques pour améliorer la structure du document et l'accessibilité par défaut.
*   **Tests d'accessibilité** : Intégrer des outils de test d'accessibilité (par exemple, Lighthouse, axe-core, Cypress-axe) dans le workflow de développement pour identifier et corriger les problèmes tôt.

### Considérations de performance (optimisations, compilateur React, etc.)

La performance est essentielle pour une bonne expérience utilisateur. TSX, combiné avec React 19 et TypeScript, offre plusieurs leviers d'optimisation.

*   **Compilateur React (React Compiler)** : La plus grande avancée de React 19 est le Compilateur React. Il automatise la mémoïsation des composants et des hooks, éliminant le besoin de `useMemo`, `useCallback` et `React.memo` manuels dans la plupart des cas. Cela simplifie le code et réduit les erreurs potentielles liées à une mémoïsation incorrecte. Les développeurs peuvent se concentrer sur l'écriture de code JavaScript simple, et le compilateur s'occupe des optimisations de performance.
    ```tsx
    // Avant le compilateur (optimisation manuelle)
    const handleClick = useCallback(() => {
      console.log("Clicked with data:", data);
    }, [data]);

    // Avec le compilateur React 19 (code plus simple)
    const handleClick = () => {
      console.log("Clicked with data:", data);
    };
    // Le compilateur optimise automatiquement handleClick
    ```
*   **Server Components** : En déplaçant le rendu et la logique de données vers le serveur, les Server Components réduisent la quantité de JavaScript envoyée au client, améliorant ainsi le temps de chargement initial et la réactivité de l'application.
*   **Lazy Loading et Code Splitting** : Utiliser `React.lazy` et `Suspense` pour charger dynamiquement les composants uniquement lorsque cela est nécessaire. Cela réduit la taille du bundle initial et améliore la performance perçue.
    ```tsx
    import React, { Suspense } from 'react';

    const LazyComponent = React.lazy(() => import('./MyLazyComponent'));

    function App() {
      return (
        <div>
          <Suspense fallback={<div>Chargement...</div>}>
            <LazyComponent />
          </Suspense>
        </div>
      );
    }
    ```
*   **Virtualisation de listes** : Pour les longues listes de données, utiliser des bibliothèques de virtualisation (par exemple, `react-window`, `react-virtualized`) pour ne rendre que les éléments visibles à l'écran, améliorant considérablement les performances de défilement.
*   **Optimisation des images** : Utiliser des formats d'image modernes (WebP, AVIF), des tailles d'image responsives et le lazy loading pour les images afin de réduire le temps de chargement des pages.

### Considérations de sécurité (XSS, etc.)

La sécurité est primordiale dans toute application web. TSX, bien que fournissant des protections par défaut, nécessite une attention particulière pour prévenir les vulnérabilités.

*   **Protection XSS par défaut de React** : React échappe automatiquement les valeurs intégrées dans le JSX avant de les rendre dans le DOM. Cela signifie que les chaînes de caractères contenant des caractères spéciaux HTML (comme `<`, `>`, `"`, `'`) sont converties en leurs entités HTML correspondantes, empêchant ainsi l'exécution de scripts malveillants.
    ```tsx
    const userInput = "<script>alert('XSS')</script>";
    // React rendra ceci comme &lt;script&gt;alert('XSS')&lt;/script&gt;
    <div>{userInput}</div>;
    ```
*   **`dangerouslySetInnerHTML`** : Cette prop doit être utilisée avec une extrême prudence. Elle permet d'injecter du HTML brut dans le DOM. Si le contenu provient d'une source non fiable (par exemple, entrée utilisateur, API externe), il doit impérativement être sanitisé avant d'être utilisé avec `dangerouslySetInnerHTML`.
    ```tsx
    import DOMPurify from 'dompurify';

    function SafeHtmlDisplay({ htmlContent }: { htmlContent: string }) {
      const sanitizedHtml = DOMPurify.sanitize(htmlContent);
      return <div dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />;
    }
    ```
*   **Content Security Policy (CSP)** : Implémenter une politique de sécurité de contenu (CSP) robuste via les en-têtes HTTP pour limiter les sources de contenu (scripts, styles, images, etc.) que le navigateur est autorisé à charger. Cela fournit une couche de défense supplémentaire contre les attaques XSS, même si une injection de code parvient à contourner les protections côté client.
*   **Validation des entrées utilisateur** : Toujours valider et, si nécessaire, nettoyer toutes les entrées utilisateur côté client et côté serveur pour prévenir les injections et autres vulnérabilités.
*   **Dépendances à jour** : Maintenir toutes les bibliothèques et dépendances (React, TypeScript, etc.) à jour pour bénéficier des dernières corrections de sécurité.

### Recommandations de production

Pour des applications TSX/React robustes et performantes en production :

1.  **Build optimisé** : Utiliser des outils de build (Webpack, Vite, Next.js, etc.) configurés pour la production, incluant la minification, l'arborescence (`tree-shaking`), le code splitting et l'optimisation des images.
2.  **Tests complets** : Mettre en place une suite de tests complète (unitaires, d'intégration, de bout en bout) pour garantir la fiabilité du code. Utiliser des outils comme Jest, React Testing Library, Cypress.
3.  **Surveillance des performances et des erreurs** : Intégrer des outils de surveillance des performances (APM) et de suivi des erreurs (Sentry, Datadog) pour détecter et résoudre rapidement les problèmes en production.
4.  **Intégration continue / Déploiement continu (CI/CD)** : Automatiser les processus de build, de test et de déploiement pour assurer des mises à jour rapides et fiables.
5.  **Gestion des secrets** : Ne jamais stocker de secrets (clés API, identifiants de base de données) directement dans le code client. Utiliser des variables d'environnement ou des services de gestion de secrets.
6.  **Audits de sécurité réguliers** : Effectuer des audits de sécurité réguliers et des tests d'intrusion pour identifier et corriger les vulnérabilités.

### Références officielles

*   **React Dev** : La documentation officielle de React, source primaire pour les informations sur React et JSX. [https://react.dev](https://react.dev)
*   **TypeScript Docs** : La documentation officielle de TypeScript, essentielle pour comprendre le typage et la configuration de TSX. [https://www.typescriptlang.org/docs/](https://www.typescriptlang.org/docs/)
*   **TypeScript JSX Handbook** : Section spécifique de la documentation TypeScript sur JSX. [https://www.typescriptlang.org/docs/handbook/jsx.html](https://www.typescriptlang.org/docs/handbook/jsx.html)
*   **React 19 Blog Post** : Annonce officielle des nouveautés de React 19. [https://react.dev/blog/2024/12/05/react-19](https://react.dev/blog/2024/12/05/react-19)
*   **React Compiler Migration Guide** : Guide pour l'adoption du compilateur React. [https://stevekinney.com/courses/react-performance/react-compiler-migration-guide](https://stevekinney.com/courses/react-performance/react-compiler-migration-guide)
*   **DOMPurify GitHub** : Bibliothèque de sanitisation HTML. [https://github.com/cure53/DOMPurify](https://github.com/cure53/DOMPurify)
*   **Zod GitHub** : Bibliothèque de validation de schémas. [https://github.com/colinhacks/zod](https://github.com/colinhacks/zod)
