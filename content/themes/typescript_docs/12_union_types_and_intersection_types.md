# TypeScript
## Union Types and Intersection Types

### Vue d'ensemble

Les types d'union et d'intersection constituent l'un des piliers fondamentaux du système de types structurel de TypeScript. Ils offrent aux développeurs la capacité de composer des types existants pour exprimer des structures de données complexes et des flux de contrôle dynamiques avec une précision mathématique. Contrairement aux langages à typage nominal stricts, TypeScript permet de modéliser des valeurs qui peuvent adopter plusieurs formes (union) ou qui doivent satisfaire simultanément plusieurs contrats (intersection). Cette flexibilité est essentielle pour typer correctement le code JavaScript idiomatique, où les fonctions acceptent souvent des arguments polymorphes et retournent des objets enrichis dynamiquement.

### Concepts clés et terminologie

Le concept de type d'union, représenté par l'opérateur barre verticale (`|`), permet de déclarer qu'une valeur peut appartenir à l'un des plusieurs types spécifiés. Mathématiquement, cela correspond à une union d'ensembles de valeurs possibles. Par exemple, un type `string | number` indique que la variable peut contenir soit une chaîne de caractères, soit un nombre.

À l'inverse, le type d'intersection, désigné par l'opérateur esperluette (`&`), exige qu'une valeur satisfasse toutes les contraintes des types combinés. Il s'agit d'une intersection des ensembles de propriétés requises. Si l'on combine deux types d'objets `A & B`, l'objet résultant doit posséder toutes les propriétés définies dans `A` ainsi que toutes celles définies dans `B`.

| Concept | Opérateur | Signification logique | Comportement sur les objets |
|---------|-----------|-----------------------|-----------------------------|
| Union | `\|` | OU (Logique disjonctive) | La valeur possède les propriétés communes à tous les membres de l'union. |
| Intersection | `&` | ET (Logique conjonctive) | La valeur possède la totalité des propriétés de tous les membres combinés. |

### Mécanismes internes et comportement du système de types

Le système de types de TypeScript évalue les unions et les intersections de manière structurelle. Lorsqu'une variable est typée avec une union, le compilateur restreint l'accès aux seules propriétés qui sont communes à tous les membres de cette union. Ce mécanisme de sécurité garantit qu'aucune opération invalide ne sera effectuée à l'exécution, quelle que soit la forme réelle de la valeur. Pour accéder aux propriétés spécifiques d'un membre de l'union, le développeur doit utiliser des techniques de restriction de type (type narrowing), telles que les gardiens de type (type guards).

Pour les intersections, le compilateur fusionne les signatures des types. Si deux types définissent la même propriété avec des types incompatibles, le type résultant pour cette propriété sera `never`, représentant un état impossible. Ce comportement souligne la rigueur mathématique du compilateur : une valeur ne peut pas être simultanément de type `string` et `number`.

### Comportement du compilateur et syntaxe

La syntaxe de déclaration est directe et s'intègre naturellement dans les annotations de type, les alias de type et les interfaces. Le compilateur TypeScript effectue une analyse de flux de contrôle (control flow analysis) sophistiquée pour affiner les types d'union au fil de l'exécution du code.

```typescript
// Définition d'alias de types pour illustrer l'union et l'intersection
type Identifiant = string | number;

interface UtilisateurBase {
    id: Identifiant;
    nom: string;
}

interface DroitsAdmin {
    niveauAcces: number;
    peutSupprimer: boolean;
}

// Création d'un type d'intersection
type Administrateur = UtilisateurBase & DroitsAdmin;

// Fonction démontrant le comportement du compilateur avec une union
function formaterIdentifiant(id: Identifiant): string {
    // Le compilateur exige une vérification avant d'utiliser des méthodes spécifiques
    if (typeof id === "string") {
        // Dans ce bloc, 'id' est restreint au type 'string'
        return id.toUpperCase();
    }
    // Ici, le compilateur déduit que 'id' est de type 'number'
    return id.toFixed(2);
}
```

### Bonnes pratiques et techniques avancées

L'utilisation des unions discriminées (discriminated unions) représente la technique la plus puissante pour gérer des états complexes. En introduisant une propriété littérale commune (souvent nommée `type` ou `kind`) dans chaque membre de l'union, on permet au compilateur de déduire précisément le type exact lors d'une instruction conditionnelle, telle qu'un `switch`.

Pour les intersections, il est recommandé de les utiliser pour composer des comportements ou des traits (mixins) plutôt que de créer des hiérarchies d'héritage profondes et rigides. Cela favorise la composition sur l'héritage, un principe fondamental de l'ingénierie logicielle moderne.

```typescript
// Exemple d'union discriminée
interface ActionChargement {
    type: "CHARGEMENT";
}

interface ActionSucces {
    type: "SUCCES";
    donnees: string[];
}

interface ActionErreur {
    type: "ERREUR";
    message: string;
}

type ActionReseau = ActionChargement | ActionSucces | ActionErreur;

function reduireEtat(action: ActionReseau): void {
    // Le compilateur utilise la propriété 'type' comme discriminant
    switch (action.type) {
        case "CHARGEMENT":
            // Traitement du chargement
            break;
        case "SUCCES":
            // Accès sécurisé à action.donnees
            console.log(action.donnees.length);
            break;
        case "ERREUR":
            // Accès sécurisé à action.message
            console.error(action.message);
            break;
        // L'exhaustivité peut être vérifiée par le compilateur
    }
}
```

### Erreurs courantes et comment les éviter

Une erreur fréquente consiste à confondre le comportement des unions et des intersections sur les types d'objets. Les développeurs débutants s'attendent souvent à ce qu'une union d'objets permette d'accéder à toutes les propriétés de tous les objets, alors qu'elle ne permet d'accéder qu'aux propriétés communes. Pour éviter cela, il faut toujours se rappeler que l'union élargit les valeurs possibles mais restreint les opérations garanties, tandis que l'intersection restreint les valeurs possibles mais élargit les opérations garanties.

Une autre erreur est la création accidentelle du type `never` lors d'une intersection de types primitifs incompatibles (par exemple `string & number`). Il convient de structurer soigneusement les interfaces pour s'assurer que les propriétés partagées lors d'une intersection ont des types compatibles.

### Cas d'usage réels et recommandations pour l'entreprise

Dans les applications d'entreprise, les types d'union sont omniprésents dans la gestion des réponses d'API, où une requête peut retourner soit un objet de données, soit un objet d'erreur. Les unions discriminées sont le standard de facto pour modéliser l'état dans des architectures basées sur des événements, comme Redux ou le pattern State.

Les types d'intersection sont particulièrement utiles dans le développement de bibliothèques et de composants d'interface utilisateur. Par exemple, lors de la création d'un composant React personnalisé, il est courant d'intersecter les propriétés standard d'un élément HTML avec les propriétés spécifiques du composant, garantissant ainsi que le composant accepte à la fois ses propres paramètres et les attributs natifs.

### Considérations de performance et de maintenabilité

Bien que les unions et les intersections n'aient aucun impact sur les performances à l'exécution (puisqu'elles sont effacées lors de la compilation), elles peuvent affecter significativement les performances du compilateur TypeScript (type-checking performance). Des unions excessivement larges ou des intersections profondément imbriquées peuvent ralentir le temps de compilation et dégrader l'expérience de développement dans l'éditeur (IDE).

Pour maintenir une base de code saine, il est conseillé d'extraire les types complexes dans des alias nommés plutôt que de les définir en ligne. Cela améliore non seulement la lisibilité des messages d'erreur du compilateur, mais facilite également la réutilisation et la documentation du code.

### Références officielles

Les concepts abordés dans ce document sont documentés en détail dans les ressources officielles de TypeScript. Pour une exploration plus approfondie, il est recommandé de consulter le manuel TypeScript (TypeScript Handbook), spécifiquement les sections dédiées aux types quotidiens (Everyday Types) et à la manipulation des types (Type Manipulation). Les notes de version (Release Notes) fournissent également un contexte historique sur l'évolution de ces fonctionnalités au fil des versions du langage).
