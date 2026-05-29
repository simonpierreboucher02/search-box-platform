# Java
## Control Flow and Program Logic

### Overview
Les structures de contrôle de flux déterminent l'ordre d'exécution des instructions au sein d'un programme Java en fonction de conditions logiques et d'itérations. Java propose un ensemble complet de structures décisionnelles (`if-else`, `switch`) et de boucles (`for`, `while`, `do-while`). Avec l'introduction de fonctionnalités modernes dans les versions récentes du JDK (notamment le Pattern Matching pour `switch` dans Java 21), le contrôle de flux est devenu plus expressif, plus sûr et moins sujet aux erreurs de programmation classiques [1].

### Core Concepts and Terminology
*   **Structure Décisionnelle :** Bloc de code exécuté uniquement si une condition booléenne spécifique est remplie.
*   **Boucle (Loop) :** Structure permettant de répéter un bloc d'instructions tant qu'une condition reste vraie.
*   **Expression Switch (Switch Expression) :** Évolution de l'instruction classique `switch` qui retourne directement une valeur, éliminant le besoin d'utiliser des clauses `break` [2].
*   **Pattern Matching :** Mécanisme permettant de tester la forme d'une variable et d'extraire des composants si elle correspond au motif recherché [3].

### Structure Comparison
Java offre plusieurs façons de gérer les embranchements et les répétitions.

| Structure | Type | Cas d'Usage Idéal | Particularité / Risque |
| :--- | :--- | :--- | :--- |
| `if-else` | Décision | Conditions complexes basées sur des plages de valeurs ou des variables multiples. | Risque d'imbrications profondes illisibles ("code spaghetti"). |
| `switch` | Décision | Choix multiples basés sur une seule variable (énumérations, chaînes, types scellés). | Nécessite `break` dans sa forme classique pour éviter le *fall-through*. |
| `for` classique | Boucle | Itération avec un compteur dont la limite est connue à l'avance. | Risque d'erreur "off-by-one" (erreur d'un élément sur les indices). |
| `for-each` | Boucle | Parcours complet de collections ou de tableaux (sans besoin de modifier l'index). | Plus sûr, élimine tout risque de dépassement de capacité. |
| `while` | Boucle | Répétition tant qu'une condition dynamique est vraie (nombre d'itérations inconnu). | Risque de boucle infinie si la condition n'est jamais invalidée. |
| `do-while` | Boucle | Identique à `while`, mais garantit au moins une exécution du bloc de code. | La condition est évaluée à la fin du bloc. |

### JVM Behavior and Bytecode Compilation
La JVM traduit les structures de contrôle en instructions de saut au niveau du bytecode.
*   **Instructions de Saut :** Les conditions `if` se traduisent par des opcodes de comparaison et de saut conditionnel comme `ifeq` (saut si égal à zéro) ou `if_icmpne` (saut si les entiers ne sont pas égaux) [4].
*   **Compilation du Switch :** Pour optimiser les structures `switch`, le compilateur utilise deux opcodes distincts selon la densité des clés :
    *   `tableswitch` : Utilisé lorsque les valeurs de cas sont consécutives ou très proches. L'accès s'effectue en temps constant $O(1)$ via une table d'indexation directe.
    *   `lookupswitch` : Utilisé lorsque les valeurs sont dispersées. La recherche s'effectue via une recherche dichotomique en $O(\log N)$ [4].

### Modern Language Features: Switch Expressions and Pattern Matching

#### Expressions Switch (Java 14+)
L'expression `switch` moderne utilise l'opérateur flèche `->` pour retourner directement une valeur et supprime le comportement de cascade (*fall-through*) par défaut, rendant le code beaucoup plus sûr [2].
```java
String jourType = switch (jour) {
    case LUNDI, MARDI, MERCREDI, JEUDI, VENDREDI -> "Travail";
    case SAMEDI, DIMANCHE -> "Weekend";
};
```
*Note : Si le bloc associé à un `case` nécessite plusieurs instructions, on utilise le mot-clé `yield` pour retourner la valeur.*

#### Pattern Matching pour switch (Java 21)
Introduit de manière stable dans Java 21, il permet d'aiguiller le flux d'exécution en fonction du type réel d'un objet et d'effectuer un transtypage automatique et sécurisé [3].
```java
public static String formaterObjet(Object obj) {
    return switch (obj) {
        case Integer i -> String.format("Entier : %d", i);
        case Double d  -> String.format("Réel : %f", d);
        case String s  -> String.format("Chaîne : %s (longueur %d)", s, s.length());
        case null      -> "Valeur nulle";
        default        -> obj.toString();
    };
}
```

### Common Mistakes
*   **Oubli du mot-clé break dans les switchs classiques :** Sans `break`, l'exécution continue dans les cas suivants (*fall-through*), ce qui conduit à des bugs logiques majeurs. Privilégier systématiquement la syntaxe d'expression switch avec `->`.
*   **Modification de la collection pendant un parcours for-each :** Tenter de supprimer ou d'ajouter des éléments à une liste pendant son parcours avec une boucle `for-each` lève immédiatement une `ConcurrentModificationException`. Pour modifier une collection lors de son parcours, il faut utiliser explicitement un `Iterator` ou la méthode `removeIf` [5].
```java
// Incorrect : lève ConcurrentModificationException
for (String s : liste) {
    if (s.isEmpty()) liste.remove(s);
}

// Correct : utilisation de removeIf
liste.removeIf(String::isEmpty);
```

### Advanced Techniques: Labeled Breaks and Continues
Java n'implémente pas l'instruction `goto` (bien que ce soit un mot-clé réservé). Cependant, pour sortir de boucles imbriquées complexes sans utiliser de drapeaux booléens lourds, Java prend en charge les étiquettes (*labels*) combinées avec `break` et `continue` [6].
```java
recherche:
for (int i = 0; i < matrice.length; i++) {
    for (int j = 0; j < matrice[i].length; j++) {
        if (matrice[i][j] == cible) {
            System.out.println("Trouvé à l'index " + i + ", " + j);
            break recherche; // Sort immédiatement des deux boucles imbriquées
        }
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Éviter de créer des objets intermédiaires uniquement pour évaluer des conditions dans des boucles à haute fréquence. Préférer l'utilisation d'expressions switch plutôt que de longues chaînes de `if-else if` car la JVM optimise les switchs via des tables de saut extrêmement rapides.
*   **Sécurité :** Lors de l'évaluation de conditions de sécurité (comme la validation d'identifiants), s'assurer d'utiliser des comparaisons à temps constant pour éviter les attaques par canal auxiliaire (*timing attacks*), et s'assurer que les boucles de traitement réseau possèdent des conditions de sortie strictes (timeout) pour éviter les dénis de service (DoS) par boucle infinie.

### Production Recommendations
*   Configurer des règles d'analyse statique pour interdire l'utilisation de switchs classiques (sans flèche `->`) afin d'éliminer définitivement les bugs de *fall-through*.
*   Garantir que l'imbrication des structures de contrôle ne dépasse jamais trois niveaux de profondeur. Au-delà, extraire le code dans des méthodes privées bien nommées pour préserver la maintenabilité et la lisibilité de l'application.

### References
*   [1] [The Java Language Specification: Blocks and Statements](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html)
*   [2] [JEP 361: Switch Expressions](https://openjdk.org/jeps/361)
*   [3] [JEP 441: Pattern Matching for switch](https://openjdk.org/jeps/441)
*   [4] [The Java Virtual Machine Specification: Compiling Switches](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-3.html#jvms-3.10)
*   [5] [Java API Documentation: ConcurrentModificationException](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ConcurrentModificationException.html)
*   [6] [The Java Language Specification: Labeled Statements](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.7)
