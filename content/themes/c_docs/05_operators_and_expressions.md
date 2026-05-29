# C
## Operators and Expressions

Le langage C fournit un ensemble riche d'opérateurs de bas niveau qui permettent de manipuler directement les données et les adresses mémoire. La compréhension de la priorité, de l'associativité, et des règles de promotion de type est essentielle pour éviter les bugs subtils et garantir un comportement prévisible du programme. Ce document détaille le fonctionnement des opérateurs, l'évaluation des expressions et les mécanismes de conversion de type.

### Priorité et Associativité des Opérateurs

Les expressions C sont évaluées selon des règles de priorité et d'associativité strictes. L'associativité détermine l'ordre d'évaluation des opérateurs de même niveau de priorité (soit de gauche à droite, soit de droite à gauche).

| Priorité | Opérateurs | Description | Associativité |
| :--- | :--- | :--- | :--- |
| **1 (Max)**| `()`, `[]`, `->`, `.`, `(type){list}` | Postfixés, accès membres, initialisateurs | Gauche à droite |
| **2** | `++`, `--`, `+`, `-`, `!`, `~`, `(type)`, `*`, `&`, `sizeof`, `_Alignof` | Unaires, préfixés, cast, déréférencement | Droite à gauche |
| **3** | `*`, `/`, `%` | Multiplicatifs | Gauche à droite |
| **4** | `+`, `-` | Additifs | Gauche à droite |
| **5** | `<<`, `>>` | Décalages de bits | Gauche à droite |
| **6** | `<`, `<=`, `>`, `>=` | Relationnels | Gauche à droite |
| **7** | `==`, `!=` | Égalité / Inégalité | Gauche à droite |
| **8** | `&` | ET bit-à-bit | Gauche à droite |
| **9** | `^` | OU exclusif (XOR) bit-à-bit | Gauche à droite |
| **10** | `\|` | OU inclusif bit-à-bit | Gauche à droite |
| **11** | `&&` | ET logique (avec court-circuit) | Gauche à droite |
| **12** | `\|\|` | OU logique (avec court-circuit) | Gauche à droite |
| **13** | `? :` | Opérateur ternaire / conditionnel | Droite à gauche |
| **14** | `=`, `+=`, `-=`, `*=`, `/=`, `%=`, `<<=`, `>>=`, `&=`, `^=`, `\|= ` | Affectations | Droite à gauche |
| **15 (Min)**| `,` | Virgule (séquencement) | Gauche à droite |

### Conversions de Type Implicites (Coercition)

Lorsqu'une expression comporte des opérandes de types différents, le compilateur applique des règles de conversion automatique pour harmoniser les types avant d'effectuer l'opération. Ce processus se déroule en deux étapes : la **promotion entière** et les **conversions arithmétiques usuelles**.

#### 1. La Promotion Entière (Integer Promotion)
Tous les types entiers de rang inférieur à `int` (c'est-à-dire `char`, `short`, `_Bool`, et les types énumérés) sont automatiquement convertis en `int` (si `int` peut représenter toutes les valeurs du type d'origine) ou en `unsigned int` (dans le cas contraire) avant toute évaluation.
* **Conséquence** : Aucune opération arithmétique n'est jamais effectuée directement sur des types `char` ou `short` au niveau du CPU ; ils sont d'abord promus.

#### 2. Les Conversions Arithmétiques Usuelles
Pour les opérations binaires (comme `+`, `*`, `==`), le compilateur convertit l'opérande de plus faible rang vers le type de plus haut rang selon la hiérarchie suivante :

$$\text{int} < \text{unsigned int} < \text{long} < \text{unsigned long} < \text{long long} < \text{unsigned long long} < \text{float} < \text{double} < \text{long double}$$

#### Le Piège des Mélanges Signé / Non Signé

Mélanger des entiers signés et non signés de même taille dans une expression arithmétique ou de comparaison conduit souvent à des bugs catastrophiques.

```c
unsigned int u = 10;
int s = -20;

if (s > u) {
    // Cette branche est exécutée !
    printf("-20 est supérieur à 10 ? Oui, en arithmétique C.\n");
}
```
* **Explication** : Selon les règles de conversion arithmétique usuelle, l'opérande signé `s` (`int`) est promu en `unsigned int`. La représentation binaire de `-20` en complément à deux (`0xFFFFFFEC`) est alors interprétée comme un très grand nombre positif ($4,294,967,276$), qui est effectivement bien supérieur à $10$.

### Opérateurs de Manipulation de Bits (Bitwise)

Le C permet une manipulation directe des bits, essentielle pour le développement de pilotes, de protocoles réseau et l'optimisation.

* `&` (ET bit-à-bit) : Utilisé pour masquer (isoler) des bits.
* `|` (OU bit-à-bit) : Utilisé pour forcer des bits à 1.
* `^` (XOR bit-à-bit) : Utilisé pour inverser des bits (bascule) ou pour des algorithmes de cryptographie simples.
* `~` (Complément à un) : Inverse tous les bits d'un opérande.
* `<<` et `>>` (Décalages de bits) : Décale les bits vers la gauche ou la droite.

#### Comportement Matériel et Pièges des Décalages
* **Décalage à gauche (`<<`)** : Équivaut à une multiplication par $2^n$. Pour les entiers signés, si le décalage provoque un changement du bit de signe, le comportement est **indéfini**.
* **Décalage à droite (`>>`)** : Équivaut à une division entière par $2^n$. 
  * Pour un type **non signé**, le décalage est toujours **logique** (remplissage par des `0` à gauche).
  * Pour un type **signé**, le comportement est **implémentation-définie** (la plupart des compilateurs modernes effectuent un décalage **arithmétique**, c'est-à-dire qu'ils propagent le bit de signe pour préserver le signe du nombre, mais on ne peut pas s'y fier de manière portable) [1].

### Opérations Entières Sécurisées en C23

Pour éviter les dépassements d'entiers (integer overflows) qui corrompent la mémoire ou faussent les calculs de sécurité, le standard C23 introduit des macros de calcul vérifié dans l'en-tête `<stdckdint.h>` [2] :
* `ckd_add(result, a, b)`
* `ckd_sub(result, a, b)`
* `ckd_mul(result, a, b)`

Ces macros effectuent l'opération arithmétique et renvoient un booléen indiquant si un dépassement s'est produit, tout en stockant le résultat tronqué dans le pointeur `result`.

```c
#include <stdckdint.h>
#include <stdbool.h>

int a = 2000000000;
int b = 1000000000;
int res;

if (ckd_add(&res, a, b)) {
    // Un dépassement d'entier a été détecté de manière sécurisée
    log_error("Dépassement d'entier détecté !");
} else {
    printf("Résultat : %d\n", res);
}
```

### Références

1. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.5 "Expressions".](https://www.iso.org/standard/74528.html)
2. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 7.20 "Checked Integer Arithmetic <stdckdint.h>".](https://www.iso-9899.info/wiki/The_Standard)
3. [Warren, H. S. (2012). "Hacker's Delight" (2nd ed.). Addison-Wesley.](https://hackersdelight.org/)
