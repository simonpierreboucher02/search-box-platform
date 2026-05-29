# TSX
## Refs and DOM Interaction

### Aperçu (Overview) et Concepts clés

Dans l'écosystème React, la manipulation directe du Document Object Model (DOM) est généralement découragée au profit d'une approche déclarative où React gère les mises à jour du DOM en fonction de l'état de vos composants. Cependant, il existe des scénarios où l'accès direct à un nœud DOM ou à une instance de composant est nécessaire. C'est là qu'interviennent les **Refs** (références).

Une Ref est un mécanisme fourni par React pour accéder aux éléments DOM ou aux instances de composants React créés dans la méthode de rendu. Elles agissent comme une « porte dérobée » pour interagir avec le DOM de manière impérative, en dehors du flux de données unidirectionnel de React [1].

Les Refs sont des objets mutables qui peuvent contenir une référence à un élément DOM ou à une instance de composant React. Elles sont créées via le Hook `useRef` dans les composants fonctionnels. L'interaction DOM fait référence aux opérations directes sur les éléments du DOM, telles que la gestion du focus, le défilement, la mesure de la taille ou de la position, ou l'intégration avec des bibliothèques tierces qui manipulent directement le DOM.

Le Hook `useRef` est l'outil principal pour créer des refs dans les composants fonctionnels. Il retourne un objet dont la propriété `.current` est initialisée à la valeur passée en argument (souvent `null`) et conserve cette valeur entre les rendus [1]. L'attribut `ref` est l'attribut JSX utilisé pour attacher une ref à un élément DOM ou à un composant React. Lorsque React crée le nœud DOM, il place une référence à ce nœud dans la propriété `.current` de l'objet ref [1].

La fonction utilitaire `forwardRef` permet aux composants parents de passer une ref à un composant enfant, qui peut ensuite la transmettre à un élément DOM interne. Le Hook `useImperativeHandle` est souvent utilisé avec `forwardRef` pour personnaliser l'instance exposée au composant parent, permettant de restreindre l'API exposée [1].

### Terminologie

| Terme | Définition |
| :--- | :--- |
| **Ref** | Un objet mutable fourni par React pour accéder directement à un nœud DOM ou à une instance de composant. |
| **`useRef`** | Un Hook React qui retourne un objet ref mutable dont la propriété `.current` est initialisée à l'argument passé. |
| **Attribut `ref`** | Un attribut JSX spécial utilisé pour attacher un objet ref à un élément React. |
| **Callback Ref** | Une fonction passée à l'attribut `ref` qui reçoit l'élément DOM ou l'instance de composant en argument. |
| **`forwardRef`** | Une fonction React qui permet à un composant de transférer une ref qu'il reçoit à un de ses enfants. |
| **`useImperativeHandle`** | Un Hook React utilisé avec `forwardRef` pour personnaliser la valeur de l'instance exposée au composant parent. |

### Comportement du système de types (Type system behavior)

En TypeScript, les refs sont typées en utilisant des génériques pour spécifier le type de l'élément DOM ou du composant qu'elles référencent. Le Hook `useRef` prend un paramètre de type qui définit le type de la propriété `.current`.

Lors de la création d'une ref pour un élément DOM, il est courant d'utiliser les types d'éléments HTML fournis par TypeScript, tels que `HTMLInputElement`, `HTMLDivElement`, etc. Par exemple, `const inputRef = useRef<HTMLInputElement>(null);` crée une ref qui peut contenir un élément `<input>` ou `null`.

Il est important de noter que la propriété `.current` d'une ref initialisée avec `null` peut être `null` au moment de l'accès, en particulier avant le premier rendu ou si l'élément a été démonté. TypeScript vous obligera à vérifier si `.current` est défini avant d'accéder à ses propriétés ou méthodes, généralement en utilisant l'opérateur de chaînage optionnel (`?.`) ou une vérification explicite.

Lors de l'utilisation de `forwardRef`, les types doivent être spécifiés pour le type de la ref et le type des props du composant. La signature de `forwardRef` est `React.forwardRef<RefType, PropsType>((props, ref) => ...)`.

### Comportement du rendu (Rendering behavior)

Une caractéristique fondamentale des refs est que la modification de la propriété `.current` d'une ref **ne déclenche pas de re-rendu** du composant [1]. Cela contraste avec l'état (`useState`), où la mise à jour de la valeur déclenche un nouveau rendu.

Les refs sont idéales pour stocker des valeurs mutables qui n'affectent pas l'interface utilisateur visuelle, telles que des identifiants de minuteur, des références à des bibliothèques externes, ou des valeurs précédentes d'état ou de props.

L'attachement de la ref au nœud DOM se produit pendant la phase de validation (commit phase) de React, après que le DOM a été mis à jour. Par conséquent, la propriété `.current` n'est garantie d'être définie qu'après le montage du composant. Tenter d'accéder à `ref.current` pendant la phase de rendu (render phase) est une erreur courante et peut conduire à des comportements imprévisibles.

### Architecture des composants

L'utilisation des refs influence l'architecture des composants en introduisant des interactions impératives dans un paradigme déclaratif. Il est crucial de limiter l'utilisation des refs aux cas où l'approche déclarative n'est pas possible ou pratique.

Lorsqu'un composant parent a besoin d'interagir avec un élément DOM à l'intérieur d'un composant enfant, l'approche recommandée est d'utiliser `forwardRef` pour transmettre la ref du parent à l'enfant. Cela permet au parent de conserver le contrôle sur l'élément DOM tout en encapsulant la structure interne de l'enfant.

Cependant, exposer directement un nœud DOM interne peut violer le principe d'encapsulation. Pour atténuer cela, le Hook `useImperativeHandle` peut être utilisé pour définir une API spécifique que le composant enfant expose au parent via la ref. Au lieu d'exposer l'élément DOM complet, l'enfant peut exposer uniquement les méthodes nécessaires, telles que `focus()` ou `scrollIntoView()`, masquant ainsi les détails d'implémentation [1].

### Syntaxe et règles d'écriture

La création d'une ref dans un composant fonctionnel s'effectue à l'aide du Hook `useRef`. La valeur initiale est passée en argument.

```typescript
import React, { useRef } from 'react';

const MyComponent: React.FC = () => {
  const myRef = useRef<HTMLDivElement>(null);

  return <div ref={myRef}>Contenu</div>;
};
```

L'accès à la valeur de la ref se fait via la propriété `.current`. Il est essentiel de vérifier si `.current` n'est pas `null` avant de l'utiliser.

```typescript
const handleClick = () => {
  if (myRef.current) {
    myRef.current.focus();
  }
};
```

Pour transmettre une ref à un composant enfant, la fonction `forwardRef` est utilisée.

```typescript
import React, { forwardRef } from 'react';

interface ChildProps {
  label: string;
}

const ChildComponent = forwardRef<HTMLInputElement, ChildProps>(({ label }, ref) => {
  return (
    <div>
      <label>{label}></label>
      <input ref={ref} />
    </div>
  );
});
```

### Workflows communs et Exemples concrets du monde réel

Les cas d'utilisation les plus courants pour les refs incluent la gestion du focus, le défilement vers un élément spécifique, et la mesure des dimensions d'un élément.

**Exemple 1 : Gestion du focus dans un formulaire**

Dans cet exemple, nous utilisons une ref pour donner le focus au champ du nom d'utilisateur lors du montage du composant, améliorant ainsi l'expérience utilisateur.

```tsx
import React, { useRef, useEffect } from 'react';

interface MyInputProps {
  label: string;
  type?: string;
}

const MyInput = React.forwardRef<HTMLInputElement, MyInputProps>(({ label, type = 'text' }, ref) => {
  return (
    <div>
      <label>{label}</label>
      <input type={type} ref={ref} />
    </div>
  );
});

interface FormProps {
  onSubmit: (data: { username: string; email: string }) => void;
}

const UserForm: React.FC<FormProps> = ({ onSubmit }) => {
  const usernameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const username = usernameRef.current?.value || '';
    const email = emailRef.current?.value || '';
    onSubmit({ username, email });
  };

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  return (
    <form onSubmit={handleSubmit}>
      <MyInput label="Nom d'utilisateur" ref={usernameRef} />
      <MyInput label="Email" type="email" ref={emailRef} />
      <button type="submit">Soumettre</button>
    </form>
  );
};

export default UserForm;
```

**Exemple 2 : Défilement vers un élément spécifique dans une liste (React 19)**

React 19 simplifie la gestion des refs en permettant de passer `ref` comme une prop normale, éliminant ainsi le besoin de `forwardRef` dans de nombreux cas [3]. De plus, les callbacks de ref peuvent désormais retourner une fonction de nettoyage [3]. Cet exemple illustre comment gérer le défilement vers un élément spécifique dans une liste dynamique en utilisant un `useRef` pour stocker une `Map` des éléments [1].

```tsx
import React, { useRef, useState } from 'react';

interface Cat {
  id: number;
  name: string;
  imageUrl: string;
}

const initialCats: Cat[] = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  name: `Chat ${i + 1}`,
  imageUrl: `https://placekitten.com/g/200/300?image=${i}`,
}));

const CatGallery: React.FC = () => {
  const itemRefs = useRef<Map<number, HTMLLIElement>>(new Map());
  const [cats] = useState<Cat[]>(initialCats);

  const scrollToCat = (catId: number) => {
    const node = itemRefs.current.get(catId);
    if (node) {
      node.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      });
    }
  };

  const setRef = (catId: number) => (node: HTMLLIElement | null) => {
    if (node) {
      itemRefs.current.set(catId, node);
    } else {
      itemRefs.current.delete(catId);
    }
  };

  return (
    <div>
      <nav style={{ marginBottom: '20px' }}>
        <button onClick={() => scrollToCat(cats[0].id)}>Aller au Chat 1</button>
        <button onClick={() => scrollToCat(cats[4].id)}>Aller au Chat 5</button>
        <button onClick={() => scrollToCat(cats[9].id)}>Aller au Chat 10</button>
      </nav>
      <ul style={{ listStyle: 'none', padding: 0, display: 'flex', overflowX: 'auto' }}>
        {cats.map((cat) => (
          <li key={cat.id} ref={setRef(cat.id)} style={{ margin: '10px', flexShrink: 0 }}>
            <img src={cat.imageUrl} alt={cat.name} style={{ width: '200px', height: '300px', display: 'block' }} />
            <p style={{ textAlign: 'center' }}>{cat.name}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CatGallery;
```

### Bonnes pratiques (Best practices)

L'utilisation des Refs doit être considérée comme une échappatoire et non comme une pratique courante. Il est recommandé de n'utiliser les refs que lorsque vous ne pouvez pas accomplir la tâche avec l'état et les props. La plupart des interactions avec l'interface utilisateur peuvent et doivent être gérées de manière déclarative [1, 4].

Les refs sont excellentes pour des actions non destructives comme la gestion du focus, le défilement, la mesure de la taille ou de la position d'un élément. Il faut éviter de modifier directement le style ou le contenu du DOM si React est censé le gérer [4].

Il est crucial de ne jamais modifier le DOM d'une manière qui pourrait entrer en conflit avec la façon dont React gère le DOM. Cela peut entraîner des comportements imprévisibles et des bugs difficiles à déboguer [4].

Lorsque vous passez une ref à un composant enfant, l'utilisation de `useImperativeHandle` permet d'exposer uniquement les méthodes ou propriétés nécessaires, afin de maintenir une encapsulation saine et d'éviter que le composant parent n'accède à des détails d'implémentation internes [1].

Le Hook `useRef` peut également être utilisé pour stocker n'importe quelle valeur mutable qui persiste entre les rendus sans provoquer de re-rendu, comme des identifiants de minuteur ou des objets de classe [1].

### Erreurs courantes à éviter (Common mistakes)

Tenter de modifier le DOM directement (par exemple, changer le texte d'un élément) alors que cela pourrait être accompli en mettant à jour l'état du composant est une erreur fréquente. Cela va à l'encontre du paradigme de React et peut entraîner des désynchronisations entre le DOM réel et le DOM virtuel de React [2].

Les Hooks doivent être appelés au niveau supérieur de votre composant. Tenter de créer une ref pour chaque élément d'une liste à l'intérieur d'une boucle `map` avec `useRef` ne fonctionnera pas correctement. Il faut utiliser plutôt une ref callback ou une `Map` stockée dans un `useRef` pour gérer des collections de refs [1].

La propriété `ref.current` n'est garantie d'être définie qu'après le montage du composant. Accéder à `ref.current` pendant la phase de rendu peut entraîner des erreurs `null` ou `undefined`.

Modifier `ref.current` directement pendant le rendu peut entraîner des effets de bord inattendus et des problèmes de synchronisation. Les mises à jour de refs doivent généralement se produire dans les gestionnaires d'événements ou les `useEffect`.

Si une valeur affecte le rendu de votre composant, elle doit être gérée par l'état (`useState`) et non par une ref. Les refs sont pour les valeurs qui ne déclenchent pas de re-rendu.

### Techniques avancées

Le Hook `useImperativeHandle` est utilisé en conjonction avec `forwardRef` pour personnaliser la valeur de l'instance de composant exposée aux refs parentes. Cela permet de masquer des détails d'implémentation internes d'un composant enfant et d'exposer uniquement une API spécifique et limitée. C'est particulièrement utile pour les composants réutilisables où vous souhaitez donner au parent un contrôle précis sans exposer l'intégralité de l'instance DOM sous-jacente [1].

```tsx
import React, { useRef, useImperativeHandle, forwardRef } from 'react';

interface CustomInputProps {
  label: string;
}

interface CustomInputHandle {
  focus: () => void;
  clear: () => void;
}

const CustomInput = forwardRef<CustomInputHandle, CustomInputProps>(({ label }, ref) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRef.current?.focus();
    },
    clear: () => {
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    },
  }));

  return (
    <div>
      <label>{label}</label>
      <input type="text" ref={inputRef} />
    </div>
  );
});

const ParentComponent: React.FC = () => {
  const customInputRef = useRef<CustomInputHandle>(null);

  const handleFocusAndClear = () => {
    customInputRef.current?.focus();
    setTimeout(() => {
      customInputRef.current?.clear();
    }, 2000);
  };

  return (
    <div>
      <CustomInput label="Mon champ personnalisé" ref={customInputRef} />
      <button onClick={handleFocusAndClear}>Focus et Effacer</button>
    </div>
  );
};

export default ParentComponent;
```

Pour gérer un nombre dynamique de refs (par exemple, pour chaque élément d'une liste générée par `map`), il est préférable d'utiliser une ref callback. Cette callback reçoit l'élément DOM ou le composant React comme argument. En stockant ces références dans une `Map` (ou un objet) gérée par un `useRef`, vous pouvez accéder à chaque élément individuellement. React 19 simplifie cette approche en permettant aux ref callbacks de retourner une fonction de nettoyage, ce qui est utile pour la gestion des ressources [1, 3].

### Considérations d'accessibilité, de performance et de sécurité

Les Refs jouent un rôle crucial dans l'amélioration de l'accessibilité des applications React, notamment pour la gestion du focus. Par exemple, après l'ouverture d'une modale, il est essentiel de déplacer le focus sur le premier élément interactif de la modale pour les utilisateurs de clavier ou de lecteurs d'écran. De même, lors de la fermeture d'une modale, le focus doit revenir à l'élément qui l'a déclenchée. Les refs permettent d'implémenter ces comportements de manière impérative, complétant ainsi les attributs ARIA pour une expérience utilisateur inclusive.

L'utilisation judicieuse des refs peut contribuer à la performance en évitant des re-rendus inutiles. Par exemple, si vous avez besoin de mesurer la taille d'un élément, le faire via une ref après le rendu initial est plus performant que de déclencher un re-rendu avec l'état. Cependant, une utilisation excessive ou inappropriée des refs pour manipuler le DOM peut contourner le mécanisme de rendu optimisé de React et potentiellement dégrader les performances. Le compilateur React (React Compiler), bien que principalement axé sur la mémorisation automatique, peut indirectement bénéficier d'un code où les interactions DOM sont clairement séparées de la logique de rendu déclarative.

La manipulation directe du DOM via les refs peut introduire des vulnérabilités de sécurité si elle n'est pas effectuée avec précaution. Par exemple, l'insertion de contenu HTML non nettoyé (`dangerouslySetInnerHTML`) ou la modification de propriétés DOM avec des valeurs provenant de sources non fiables peut ouvrir la porte aux attaques de type Cross-Site Scripting (XSS). Il est impératif de toujours valider et nettoyer les entrées utilisateur avant de les utiliser pour manipuler le DOM via des refs.

### Recommandations de production

Il est recommandé de prioriser l'approche déclarative et de toujours chercher à résoudre les problèmes avec l'état et les props avant de recourir aux refs. Chaque fois qu'une ref est utilisée, il est important de documenter clairement sa raison d'être et les actions impératives qu'elle permet.

Il faut s'assurer que les interactions basées sur les refs fonctionnent comme prévu et ne créent pas d'effets de bord indésirables, en particulier dans les scénarios de montage et de démontage de composants. Le typage strict avec TypeScript aide à prévenir les erreurs courantes liées aux refs, comme l'accès à `null` ou `undefined`.

Enfin, il est essentiel de rester informé des mises à jour de React. Les versions comme React 19 apportent des améliorations significatives à la gestion des refs, telles que la possibilité de passer `ref` comme une prop standard et l'ajout de fonctions de nettoyage pour les callbacks de ref [3].

### Références

[1] [React Documentation: Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs)
[2] [Stack Overflow: What's a bad practice with refs in React?](https://stackoverflow.com/questions/40568385/whats-a-bad-practice-with-refs-in-react)
[3] [Saeloun Blog: React 19 Ref as Prop & Cleanup Functions](https://blog.saeloun.com/2025/03/24/react-19-ref-as-prop/)
[4] [LinkedIn Learning: Best practices for DOM manipulation with refs](https://www.linkedin.com/learning/master-react-19-and-next-js-16-with-hands-on-projects-and-real-world-applications/best-practices-for-dom-manipulation-with-refs)
