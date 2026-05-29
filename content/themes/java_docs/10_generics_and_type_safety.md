# Java
## Generics and Type Safety

### Overview
Introduits en Java 5, les **Génériques** (Generics) ont révolutionné la sécurité des types en permettant d'abstraire les types de données manipulés par les classes, les interfaces et les méthodes. Avant les génériques, les collections Java manipulaient exclusivement des objets de type `Object`, ce qui nécessitait des transtypages (*casts*) explicites et augmentait le risque d'erreurs d'exécution de type `ClassCastException`. Les génériques permettent de détecter ces erreurs dès la compilation. Ce document détaille le fonctionnement du système de génériques de Java, le concept d'effacement de type (Type Erasure), l'utilisation des jokers (Wildcards) et les meilleures pratiques pour concevoir des API génériques robustes [1].

### Core Concepts and Terminology
*   **Paramètre de Type (Type Parameter) :** Un espace réservé pour un type, déclaré entre chevrons `<T>` dans la définition d'une classe ou d'une méthode (ex. `T` pour Type, `E` pour Element, `K` pour Key, `V` pour Value) [1].
*   **Type Paramétré (Parameterized Type) :** Une instanciation d'un type générique avec des arguments de type réels (ex. `List<String>`).
*   **Effacement de Type (Type Erasure) :** Processus par lequel le compilateur Java élimine toutes les informations de génériques lors de la compilation pour assurer la compatibilité avec les anciennes versions de la JVM [2].
*   **Joker (Wildcard) :** Représenté par le point d'interrogation `?`, il représente un type inconnu et permet d'assouplir les règles de covariance et de contravariance [3].

### Covariance, Contravariance, and PECS
Par défaut, les génériques en Java sont **invariants**. Cela signifie que même si `Integer` est une sous-classe de `Number`, `List<Integer>` n'est **pas** une sous-classe de `List<Number>`. Pour permettre des relations de sous-typage plus flexibles, Java utilise des jokers bornés.

Pour s'en souvenir, on applique la règle d'or **PECS : Producer Extends, Consumer Super** [3].

| Structure syntaxique | Type de Borne | Rôle (PECS) | Opération Autorisée | Exemple typique |
| :--- | :--- | :--- | :--- | :--- |
| `<? extends T>` | Borne Supérieure (Upper Bound) | **Producer** (Fournisseur) | Lecture seule de données de type `T` | `public void copier(List<? extends T> source)` |
| `<? super T>` | Borne Inférieure (Lower Bound) | **Consumer** (Consommateur) | Écriture seule de données de type `T` | `public void copier(..., List<? super T> destination)` |
| `<?>` | Joker non borné | Inconnu | Lecture seule en tant qu' `Object` | `public int taille(List<?> liste)` |

### JVM Behavior: Type Erasure
Pour préserver la compatibilité ascendante avec le bytecode pré-Java 5, la JVM ne sait pas que les génériques existent à l'exécution. C'est le compilateur `javac` qui effectue l'**effacement de type** [2] :
1.  **Remplacement des paramètres :** Le compilateur remplace tous les paramètres de type par leur première borne (généralement `Object` si aucune borne n'est spécifiée, ou le type de la borne supérieure si `extends` est utilisé).
2.  **Insertion de Casts :** Le compilateur insère automatiquement des casts explicites et sécurisés dans le bytecode lors de la récupération des valeurs.
3.  **Génération de méthodes de pont (Bridge Methods) :** Pour préserver le polymorphisme dans les classes héritant de classes génériques, le compilateur génère des méthodes synthétiques intermédiaires.

```java
// Code source écrit par le développeur
public class Boite<T> {
    private T contenu;
    public T getContenu() { return contenu; }
}

// Code équivalent généré après effacement de type (dans le fichier .class)
public class Boite {
    private Object contenu;
    public Object getContenu() { return contenu; }
}
```

### Key Language Features and Generic Restrictions
L'effacement de type impose des restrictions strictes qu'il convient de comprendre pour éviter les erreurs de compilation :
*   **Pas d'instanciation directe :** Il est impossible de faire `new T()`. Le type exact `T` n'est pas connu à l'exécution.
*   **Pas de création de tableaux génériques :** Il est interdit de faire `new T[10]`. Les tableaux en Java sont covariants et conservent leur type à l'exécution, ce qui entre en conflit direct avec l'effacement de type des génériques [4].
*   **Pas d'utilisation avec `instanceof` :** On ne peut pas tester `if (obj instanceof List<String>)` car l'information de type `<String>` n'existe plus à l'exécution. On doit tester `if (obj instanceof List<?>)`.
*   **Pas de types primitifs :** Les génériques ne acceptent que des types références. `List<int>` est interdit ; il faut utiliser `List<Integer>`.

### Common Mistakes
*   **Utiliser des Raw Types (Types Bruts) :** Déclarer une collection sans spécifier son type (ex. `List liste = new ArrayList();`). Cela désactive complètement la vérification des types par le compilateur et réintroduit les risques de `ClassCastException` à l'exécution.
*   **Confondre les jokers et les paramètres de type :** Utiliser des jokers dans les types de retour de méthodes publiques. C'est une mauvaise pratique majeure car cela force les utilisateurs de l'API à gérer des jokers complexes lors de l'appel de la méthode.
```java
// Mauvaise pratique : force l'utilisateur à manipuler des jokers
public List<? extends Client> obtenirClients() { ... }

// Bonne pratique : retourner un type propre
public List<Client> obtenirClients() { ... }
```

### Advanced Techniques: Reification and Type Tokens
Puisque le type générique est effacé à l'exécution, si l'on a absolument besoin de connaître le type réel d'un paramètre générique (par exemple pour de la désérialisation JSON ou de la persistance), on utilise la technique du **Type Token** (jeton de type) en passant explicitement l'objet `Class<T>` en paramètre [1].
```java
public class ChargeurDeDonnees<T> {
    private final Class<T> type;

    public ChargeurDeDonnees(Class<T> type) {
        this.type = type;
    }

    public T creerNouvelleInstance() throws Exception {
        // Sûr : utilise la réflexion sur le jeton de type réifié
        return type.getDeclaredConstructor().newInstance();
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Les génériques n'introduisent aucun surcoût de performance à l'exécution, car tout le travail de validation et d'insertion des casts est effectué à la compilation. Cependant, l'utilisation obligatoire des classes enveloppes (comme `Integer` pour `int`) induit un surcoût mémoire et d'indirection sur le tas.
*   **Sécurité :** Le compilateur génère des avertissements de sécurité de type (*unchecked warnings*) lorsqu'il ne peut pas garantir la sécurité des types à 100% (par exemple lors de l'utilisation de varargs avec des types génériques). Il est crucial de traiter ces avertissements et d'utiliser l'annotation `@SafeVarargs` uniquement lorsque l'on est certain que le code ne pollue pas le tas (*heap pollution*) [5].

### Production Recommendations
*   Activer les options de compilation strictes (`-Xlint:unchecked` et `-Xlint:deprecation`) dans vos scripts Maven ou Gradle pour détecter immédiatement toute faille dans la sécurité des types.
*   Appliquer scrupuleusement le principe PECS lors de la conception de bibliothèques partagées pour offrir une flexibilité maximale aux utilisateurs de vos API.

### References
*   [1] [The Java Language Specification: Generic Classes and Type Parameters](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.2)
*   [2] [Oracle Java Tutorials: Type Erasure](https://docs.oracle.com/javase/tutorial/java/generics/erasure.html)
*   [3] [Oracle Java Tutorials: Wildcards](https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html)
*   [4] [The Java Language Specification: Array Creation Expressions](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.10.1)
*   [5] [JEP 110: Improve Command-Line Java Tooling / SafeVarargs](https://openjdk.org/jeps/110)
