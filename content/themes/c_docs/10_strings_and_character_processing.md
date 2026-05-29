# C
## Strings and Character Processing

La manipulation des chaînes de caractères en C est l'une des sources les plus fréquentes de vulnérabilités de sécurité et de bugs de corruption de mémoire. Contrairement aux langages modernes, le C ne possède pas de type "chaîne de caractères" natif. Une chaîne de caractères en C est simplement un tableau de caractères de type `char` se terminant par un caractère nul spécial, noté `'\0'`.

### Représentation en Mémoire d'une Chaîne

Une chaîne de caractères C est représentée par l'adresse de son premier caractère. Le compilateur et les fonctions de la bibliothèque standard déterminent la fin de la chaîne en balayant la mémoire jusqu'à rencontrer le caractère sentinelle `'\0'` (dont la valeur binaire est `0`).

```c
char msg[] = "Hello";
```

#### Représentation physique :
```
Index :       0     1     2     3     4     5 (Fin de chaîne)
Caractère : ┌─────┬─────┬─────┬─────┬─────┬──────┐
            │ 'H' │ 'e' │ 'l' │ 'l' │ 'o' │ '\0' │
            └─────┴─────┴─────┴─────┴─────┴──────┘
Valeur :     72    101   108   108   111   0      (ASCII / UTF-8)
```
La taille physique du tableau `msg` est de **6 octets**, bien que la longueur de la chaîne "Hello" soit de 5 caractères.

#### Littéraux de Chaînes et Lecture Seule
Un littéral de chaîne (comme `"Hello"`) est stocké par le compilateur dans la section `.rodata` (données en lecture seule) de l'exécutable binaire. Tenter de modifier un littéral de chaîne provoque un **comportement indéfini** (généralement un crash par Segmentation Fault).

```c
char *str = "Hello"; // Stocké en lecture seule
str[0] = 'h';        // CRASH ! Comportement indéfini.

char local_str[] = "Hello"; // Copié sur la pile (stack) à l'exécution
local_str[0] = 'h';        // Valide et sécurisé.
```

### Risques de Sécurité de la Bibliothèque Standard `<string.h>`

La bibliothèque standard C d'origine contient de nombreuses fonctions historiques extrêmement dangereuses car elles ne vérifient pas les limites des tableaux de destination. Leur utilisation dans du code de production moderne est à proscrire.

#### 1. Le danger de `strcpy` et `strcat`
La fonction `strcpy(dest, src)` copie les caractères de `src` vers `dest` jusqu'à rencontrer `'\0'`. Si le tableau `dest` est plus petit que la chaîne `src`, les caractères excédentaires écrasent la mémoire adjacente sur la pile. C'est l'un des vecteurs classiques d'attaques par **dépassement de tampon** (Buffer Overflow).

#### 2. L'illusion de sécurité de `strncpy`
La fonction `strncpy(dest, src, n)` limite la copie à `n` caractères. Cependant, **si la chaîne source est plus longue que `n`, la chaîne de destination ne sera pas terminée par un caractère nul `'\0'`**. Cela signifie que les fonctions ultérieures lisant `dest` continueront à lire au-delà des limites du tableau, provoquant des fuites d'informations ou des crashs.

#### Alternatives Sécurisées en Production

| Fonction Historique | Alternative Sécurisée standard / POSIX | Description et Comportement |
| :--- | :--- | :--- |
| `strcpy` | `strncpy` (avec précaution) / `strdup` | `strdup` (standardisé en C23) alloue dynamiquement une copie exacte de la taille requise [1]. |
| `strcpy` / `strncpy` | **`memset_explicit`** (C23) | Utilisé pour effacer de manière sécurisée des données sensibles (mots de passe) de la mémoire, car le compilateur ne peut pas l'éliminer lors des optimisations [1]. |
| `strcat` | `strncat` / `snprintf` | `snprintf(dest, sizeof(dest), "%s%s", s1, s2)` garantit toujours la présence du caractère nul de fin. |

### Encodages : ASCII, UTF-8 et Caractères Larges

Le type `char` historique est codé sur 8 bits, ce qui est suffisant pour le jeu de caractères ASCII standard (7 bits). Cependant, pour les applications internationales nécessitant le support d'Unicode, le traitement des caractères devient plus complexe.

#### 1. UTF-8 (Multibyte)
L'encodage UTF-8 est le standard de facto pour le web et les systèmes Unix modernes. Il utilise un nombre variable d'octets (de 1 à 4) pour représenter chaque caractère Unicode.
* **Piège** : Avec UTF-8, le nombre de caractères d'une chaîne n'est plus égal à sa taille en octets renvoyée par `strlen()`. Par exemple, la chaîne `"Café"` contient 4 caractères mais occupe 5 octets en mémoire (car le `'é'` est encodé sur 2 octets : `0xC3 0xA9`).

#### 2. Caractères Larges (Wide Characters - `<wchar.h>`)
Le type `wchar_t` représente des caractères de taille fixe (généralement 16 bits sur Windows, et 32 bits sur Linux). Les fonctions associées commencent par `wcs` (comme `wcslen()`).
* **Inconvénient** : Consomme beaucoup plus de mémoire et pose des problèmes de portabilité de fichiers entre Windows et Linux.

#### 3. Support Unicode Moderne en C23
Le standard C23 introduit de meilleurs types pour gérer Unicode de manière portable [1] :
* `char8_t` : Pour stocker des chaînes UTF-8.
* `char16_t` / `char32_t` : Pour stocker explicitement du UTF-16 et UTF-32.
* Les littéraux de chaînes UTF-8 sont préfixés par `u8` (ex: `u8"Bonjour"`).

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 7.24 "String handling <string.h>".](https://www.iso-9899.info/wiki/The_Standard)
2. [Seacord, Robert C. (2013). "Secure Coding in C and C++" (2nd ed.). Addison-Wesley.](https://www.informit.com/store/secure-coding-in-c-and-c-plus-plus-9780321822130)
3. [The Unicode Consortium. "The Unicode Standard, Version 15.0".](https://www.unicode.org/versions/Unicode15.0.0/)
