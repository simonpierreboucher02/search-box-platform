# Java
## Operators and Expressions

### Overview
Les opérateurs en Java sont des symboles spéciaux qui effectuent des opérations spécifiques sur un, deux ou trois opérandes, puis renvoient un résultat. Les expressions sont des combinaisons de variables, de littéraux, d'appels de méthodes et d'opérateurs qui sont évaluées pour produire une valeur unique. Comprendre la priorité des opérateurs, les règles d'évaluation à court-circuit et le comportement des opérations binaires au niveau du processeur est essentiel pour écrire du code Java correct, performant et exempt d'effets de bord indésirables [1].

### Core Concepts and Terminology
*   **Opérande :** L'entité (variable, constante, expression) sur laquelle l'opérateur agit.
*   **Opérateur Unaire / Binaire / Ternaire :** Opérateur agissant respectivement sur un, deux ou trois opérandes.
*   **Priorité (Precedence) :** Règle déterminant l'ordre dans lequel les différents opérateurs d'une expression complexe sont évalués.
*   **Associativité :** Règle déterminant l'ordre d'évaluation (de gauche à droite ou de droite à gauche) lorsque des opérateurs de même priorité apparaissent côte à côte.
*   **Évaluation à court-circuit (Short-Circuit) :** Comportement des opérateurs logiques `&&` et `||` où le second opérande n'est pas évalué si le résultat final peut être déterminé uniquement à l'aide du premier [2].

### Operator Precedence and Associativity
Le tableau suivant résume la hiérarchie des opérateurs Java, du niveau de priorité le plus élevé au plus bas.

| Priorité | Opérateurs | Description | Associativité |
| :--- | :--- | :--- | :--- |
| 1 | `[]`, `.`, `()`, `expr++`, `expr--` | Suffixes, accès membres, appels | De gauche à droite |
| 2 | `++expr`, `--expr`, `+expr`, `-expr`, `~`, `!` | Préfixes unaires, négation logique/binaire | De droite à gauche |
| 3 | `*`, `/`, `%` | Multiplicatifs | De gauche à droite |
| 4 | `+`, `-` | Additifs, concaténation de chaînes | De gauche à droite |
| 5 | `<<`, `>>`, `>>>` | Décalages binaires | De gauche à droite |
| 6 | `<`, `>`, `<=`, `>=`, `instanceof` | Relationnels, comparaison de types | De gauche à droite |
| 7 | `==`, `!=` | Égalité | De gauche à droite |
| 8 | `&` | ET logique ou binaire | De gauche à droite |
| 9 | `^` | OU exclusif (XOR) logique ou binaire | De gauche à droite |
| 10 | `\|` | OU inclusif logique ou binaire | De gauche à droite |
| 11 | `&&` | ET logique avec court-circuit | De gauche à droite |
| 12 | `\|\|` | OU logique avec court-circuit | De gauche à droite |
| 13 | `? :` | Opérateur conditionnel ternaire | De droite à gauche |
| 14 | `=`, `+=`, `-=`, `*=`, `/=`, `%=`, `&=`, `^=`, `\|=`, `<<=`, `>>=`, `>>>=` | Affectations | De droite à gauche |

### JVM Behavior and Expression Evaluation
La JVM évalue les expressions à l'aide d'une architecture basée sur une **pile d'opérandes** (Operand Stack) au sein de chaque cadre d'appel de méthode.
*   **Ordre d'évaluation des opérandes :** Contrairement à d'autres langages comme le C/C++, Java garantit strictement que les opérandes d'un opérateur sont évalués de gauche à droite, indépendamment de la priorité de l'opérateur lui-même [3].
*   **Gestion du débordement (Overflow) :** En Java, les opérations arithmétiques sur les entiers ne lèvent jamais d'exception en cas de débordement. Si une valeur dépasse la limite maximale du type (par exemple `Integer.MAX_VALUE + 1`), elle "boucle" vers la valeur minimale correspondante (comportement du complément à deux au niveau du processeur) [4].

### Key Language Features and Specific Operators

#### Évaluation à Court-Circuit
L'évaluation à court-circuit est une fonctionnalité essentielle pour écrire du code sûr. Elle permet d'éviter des exceptions comme la `NullPointerException`.
```java
// Sûr : si 'client' est nul, la seconde partie n'est pas évaluée et l'exception est évitée
if (client != null && client.estActif()) {
    System.out.println("Client actif");
}
```
*Note : Les opérateurs `&` et `|` n'appliquent pas le court-circuit. Ils évaluent systématiquement les deux côtés, ce qui peut provoquer des erreurs s'ils sont mal utilisés pour des validations logiques.*

#### Opérateurs de Décalage Binaire (Bitwise Shift)
*   `>>` (Décalage à droite signé) : Décale les bits vers la droite en conservant le bit de signe (remplit à gauche avec `0` pour les positifs, `1` pour les négatifs).
*   `>>>` (Décalage à droite non signé) : Décale les bits vers la droite en remplissant systématiquement à gauche avec des `0`, quel que soit le signe de la valeur d'origine [5].

#### Opérateur d'Égalité et de Concaténation
*   **Concaténation de chaînes :** L'opérateur `+` est surchargé pour les objets `String`. Si l'un des opérandes est une `String`, Java convertit automatiquement l'autre opérande en chaîne de caractères. Sous le capot, depuis Java 9, la JVM optimise cette concaténation en utilisant `StringConcatFactory` (basé sur `invokedynamic`) plutôt que de créer de multiples instances de `StringBuilder` intermédiaires [6].

### Common Mistakes
*   **Effets de bord avec les opérateurs d'incrémentation :** Utiliser `i++` ou `++i` au sein d'expressions complexes peut rendre le code illisible et induire des erreurs logiques subtiles.
```java
int i = 5;
int resultat = i++ + ++i; // À éviter absolument ! (resultat vaut 12, i vaut 7)
```
*   **Confondre `=` (affectation) et `==` (comparaison) :** Bien que le compilateur rejette généralement cette erreur pour les types numériques, elle peut compiler silencieusement avec des types booléens.
```java
boolean estActif = false;
if (estActif = true) { // Compile ! Affecte true à estActif et évalue la condition comme vraie.
    // ...
}
```
*   **Perte de précision lors de la division entière :** Diviser deux entiers produit un résultat entier, tronquant la partie décimale avant toute affectation à un type réel.
```java
double resultat = 5 / 2; // resultat vaut 2.0, pas 2.5 ! (5 et 2 sont des int)
double resultatCorrect = 5.0 / 2; // resultatCorrect vaut 2.5
```

### Advanced Techniques: Safe Arithmetic with Math.multiplyExact
Pour les applications critiques où le débordement arithmétique doit être impérativement détecté, Java fournit des méthodes d'arithmétique exacte dans la classe `java.lang.Math` (ex. `addExact`, `subtractExact`, `multiplyExact`). Ces méthodes lèvent une `ArithmeticException` si le résultat dépasse les limites du type de données [7].
```java
try {
    int resultatSecurise = Math.multiplyExact(100_000, 30_000);
} catch (ArithmeticException e) {
    System.err.println("Débordement arithmétique détecté !");
}
```

### Performance and Security Considerations
*   **Performance :** Les opérateurs de décalage binaire (`<<`, `>>`) sont extrêmement rapides car ils correspondent à des instructions processeur directes. Ils sont souvent utilisés pour optimiser les calculs de multiplication ou division par des puissances de deux (`x << 1` équivaut à `x * 2`).
*   **Sécurité :** Lors de la manipulation de données binaires sensibles (cryptographie, protocoles réseau), toujours utiliser l'opérateur de décalage non signé `>>>` pour éviter la propagation accidentelle du bit de signe lors de la manipulation d'octets.

### Production Recommendations
*   Utiliser systématiquement des parenthèses explicites dans les expressions complexes pour lever toute ambiguïté de lecture, même si la priorité naturelle des opérateurs s'applique. La lisibilité du code doit toujours primer sur la concision.
*   Interdire l'usage des opérateurs d'incrémentation/décrémentation imbriqués dans d'autres instructions via des règles de linter (comme SonarQube).

### References
*   [1] [The Java Language Specification: Expressions](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html)
*   [2] [Oracle Java Tutorials: Operators](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/operators.html)
*   [3] [The Java Language Specification: Evaluation Order](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.7)
*   [4] [The Java Language Specification: Integer Operations](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.2.2)
*   [5] [The Java Language Specification: Shift Operators](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.19)
*   [6] [JEP 280: Indify String Concatenation](https://openjdk.org/jeps/280)
*   [7] [Java API Documentation: Math.multiplyExact](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Math.html#multiplyExact(int,int))
