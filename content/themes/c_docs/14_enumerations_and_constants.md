# C
## Enumerations and Constants

La gestion de la lisibilité du code et de la sécurité des types passe par l'utilisation de constantes et de types énumérés (`enum`). En C, le choix de la méthode de définition d'une constante (via le préprocesseur `#define`, le qualificateur `const`, le mot-clé `constexpr` de C23, ou les énumérations) a des implications profondes sur le typage, l'allocation mémoire, et les optimisations du compilateur.

### 1. Les Énumérations (`enum`)

Une énumération est un type de données entier défini par l'utilisateur, associant des identificateurs nommés à des constantes entières.

```c
enum ProtocolState {
    STATE_DISCONNECTED, // Vaut 0 par défaut
    STATE_CONNECTING,   // Vaut 1
    STATE_CONNECTED,    // Vaut 2
    STATE_ERROR = -1    // On peut forcer une valeur spécifique
};
```

#### Comportement Historique et Limites (Avant C23)
* **Type sous-jacent implicite** : Historiquement, les énumérations en C étaient traitées presque exclusivement comme des entiers de type `int`. Le compilateur choisissait librement le type entier réel sous-jacent (par exemple `char` ou `short` si les valeurs étaient petites), mais l'utilisateur n'avait aucun contrôle direct sur ce choix.
* **Absence de portée** : Les constantes d'énumérations polluent l'espace de noms global de la portée où elles sont définies.

#### Révolution des Énumérations en C23
Le standard C23 apporte des améliorations majeures aux énumérations, s'alignant sur les fonctionnalités modernes du C++ [1] :

* **Spécification du type sous-jacent** : Il est désormais possible de spécifier explicitement le type d'entier utilisé pour stocker l'énumération. Cela garantit la taille exacte de l'énumération en mémoire, ce qui est crucial pour la modélisation de protocoles réseau ou de structures de données binaires portables.

```c
// Force l'énumération à être stockée sur un octet non signé (uint8_t)
enum LEDColor : uint8_t {
    LED_RED,
    LED_GREEN,
    LED_BLUE
};
```

* **Valeurs hors de la plage de `int`** : En C23, si aucun type sous-jacent n'est spécifié, l'énumération peut stocker des valeurs qui dépassent la capacité d'un simple `int` (comme des valeurs sur 64 bits de type `long long`), ce qui était interdit ou non portable auparavant.

---

### 2. Les Différentes Méthodes de Définition de Constantes

Il existe quatre façons principales de définir des constantes en C, chacune ayant des caractéristiques distinctes :

| Méthode | Exemple | Étape de Résolution | Allocation Mémoire | Typage |
| :--- | :--- | :--- | :--- | :--- |
| **Macro** | `#define MAX_BUFFER 1024` | Préprocesseur (Substitution de texte) | Aucune | Aucun (Typé implicitement à l'usage) |
| **Qualificateur** | `const int MaxUsers = 100;` | Compilation | Oui (généralement sur la pile ou dans `.rodata`) | Fort |
| **Énumération** | `enum { MaxPorts = 8 };` | Compilation | Aucune (Traitée comme constante littérale) | Faible (Intégré comme entier) |
| **Constexpr** | `constexpr int MaxSize = 512;` | Compilation (C23) | Aucune (Résolu à la compilation) | Fort |

#### 1. Les Constantes Préprocesseur (`#define`)
Les macros ne sont pas des constantes du langage, mais de simples instructions de substitution de texte appliquées avant la compilation.
* **Inconvénients** : Aucun contrôle de type, aucun respect des portées (scope), et impossibilité de déboguer (les symboles n'existent plus dans la table des symboles du débogueur GDB).

#### 2. Le Qualificateur `const`
Le mot-clé `const` en C signifie "lecture seule" (read-only) plutôt que "constante vraie".
* **Implication** : Une variable `const` locale est allouée sur la pile. On ne peut pas l'utiliser dans des contextes nécessitant une constante connue à la compilation (par exemple pour définir la taille d'un tableau statique non-VLA, ou dans les étiquettes `case` d'un `switch`).
  ```c
  const int size = 10;
  int array[size]; // En C99/C11, c'est traité comme un VLA ! (Allocation dynamique sur la pile)
  ```

#### 3. Le mot-clé `constexpr` (Introduit en C23)
Inspiré du C++, `constexpr` permet de déclarer de **véritables constantes de compilation fortement typées** [1].

```c
constexpr int MaxConnections = 100;
int connection_pool[MaxConnections]; // Véritable tableau statique (non-VLA) !

switch (status) {
    case MaxConnections: // Valide !
        handle_full_pool();
        break;
}
```
* **Restriction en C23** : Contrairement au C++, `constexpr` en C23 ne s'applique qu'aux **objets** (variables) et non aux fonctions. Une variable `constexpr` doit être initialisée avec une expression constante évaluable à la compilation.

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.7.2.2 "Enumeration specifiers" & Section 6.7.1.1 "constexpr specifier".](https://www.iso-9899.info/wiki/The_Standard)
2. [ISO/IEC 9899:2011. "Programming Languages — C", Section 6.7.3 "Type qualifiers".](https://www.iso.org/standard/74528.html)
3. [Meyers, Scott. (2014). "Effective Modern C++" (for constexpr concepts comparison). O'Reilly Media.](https://www.oreilly.com/library/view/effective-modern-c/9781491908419/)
