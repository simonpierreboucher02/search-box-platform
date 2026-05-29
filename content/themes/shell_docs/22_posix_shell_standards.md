# Shell
## POSIX Shell Standards

Dans le monde d'Unix et de Linux, la diversité des distributions et des interpréteurs de commandes est immense. Pour garantir que les scripts d'automatisation et d'administration système s'exécutent de manière identique sur n'importe quel système (Linux, BSD, macOS, AIX), les ingénieurs doivent s'appuyer sur la norme **POSIX** [1].

### Qu'est-ce que la Norme POSIX ?

**POSIX** (Portable Operating System Interface) est une famille de normes standardisées par l'IEEE (sous la désignation **IEEE 1003**) et l'ISO, visant à définir une interface de programmation système et d'interpréteur de commandes unique et portable pour tous les systèmes d'exploitation Unix-like [1].

La section **POSIX.1-2024** définit spécifiquement les fonctionnalités du Shell et des outils en ligne de commande standards [1]. Un Shell conforme POSIX doit respecter strictement cette syntaxe et ce comportement de base [2].

### Bash vs sh (POSIX)

Sur la plupart des systèmes Linux modernes, le Shell par défaut de l'utilisateur est **Bash** (Bourne-Again Shell) [2]. Bash est un Shell extrêmement riche qui intègre de nombreuses extensions non standards appelées des **bashismes** (bashisms) [2].

À l'inverse, le Shell `/bin/sh` historique est l'implémentation standard du Shell POSIX sur le système [2]. Sur certaines distributions comme Debian ou Ubuntu, `/bin/sh` pointe physiquement vers **Dash** (Debian Almquist Shell), un Shell extrêmement léger et rapide conçu exclusivement pour exécuter les scripts POSIX avec des performances optimales [2].

Le tableau suivant met en évidence les différences de portabilité entre la syntaxe POSIX et les extensions Bash :

| Fonctionnalité | Syntaxe Standard POSIX (`/bin/sh`) | Syntaxe d'Extension Bash (`/bin/bash`) |
| :--- | :--- | :--- |
| **Shebang Recommandé** | `#!/bin/sh` [3] | `#!/bin/bash` [3] |
| **Test Conditionnel** | `[ "$a" = "valeur" ]` [3] | `[[ $a == valeur ]]` (Double crochets) [3]. |
| **Déclaration de Fonction** | `ma_fonction() { ... }` | `function ma_fonction { ... }` |
| **Comparaison de Chaînes** | `=` (Simple égal) | `==` (Double égal) |
| **Tableaux (Arrays)** | Non supportés par la norme POSIX. | Supportés (`tab=(val1 val2)`). |
| **Substitution locale** | `local var="valeur"` (Non standard mais toléré) | `local var="valeur"` |

### Bonnes Pratiques de Portabilité POSIX

Pour garantir qu'un script d'infrastructure s'exécutera sur n'importe quel serveur Unix sans modification, il est recommandé de respecter les règles suivantes :

1. **Utiliser le bon Shebang** : Commencer systématiquement par `#!/bin/sh` au lieu de `#!/bin/bash` [3].
2. **Éviter les double crochets `[[ ... ]]`** : Utiliser uniquement les crochets simples `[ ... ]` conformes à la commande standard `test` [3].
3. **Valider les scripts avec ShellCheck** : Cet outil d'analyse statique détecte automatiquement les bashismes et les écarts par rapport à la norme POSIX lorsque le Shebang pointe vers `/bin/sh` [3].

```bash
# Exemple de script strictement conforme POSIX
#!/bin/sh
# Utilisation de la syntaxe standard de substitution de commande
current_date=$(date)
echo "Date système : $current_date"
```

### Références
* [1] [POSIX - Wikipedia](https://en.wikipedia.org/wiki/POSIX)
* [2] [IEEE 1003.1-2024 Standard - IEEE SA](https://standards.ieee.org/ieee/1003.1/7700/)
* [3] [Shell Scripting Best Practices for Production Systems - OneUptime](https://oneuptime.com/blog/post/2026-02-13-shell-scripting-best-practices/view)
