# Shell
## Shell Scripting Fundamentals

Le développement de scripts Shell est l'art d'assembler des commandes individuelles au sein d'un fichier texte structuré pour créer de nouveaux programmes réutilisables. Pour garantir la maintenabilité et la fiabilité en production, un script Shell doit respecter des règles syntaxiques et des structures de contrôle rigoureuses [1].

### La Structure de Base d'un Script

Un script Shell commence obligatoirement par une ligne spéciale appelée le **Shebang** (ou Sha-bang), représentée par les caractères `#!` suivis du chemin absolu de l'interpréteur de commandes à utiliser [1] [2].

```bash
#!/bin/bash
# Le Shebang ci-dessus indique au noyau Unix que ce script doit être exécuté par Bash [1].
```

Pour pouvoir être exécuté directement, le fichier du script doit se voir attribuer le droit d'exécution [1] :

```bash
chmod +x mon_script.sh
./mon_script.sh
```

### Variables et Paramètres de Position

Le Shell permet de manipuler des variables pour stocker des données dynamiques. De plus, lors de l'appel d'un script, le Shell lui transmet automatiquement des variables spéciales appelées **paramètres de position** représentant les arguments de la ligne de commande [2].

Le tableau suivant présente les variables système et paramètres de position indispensables :

| Variable Spéciale | Rôle et Contenu |
| :---: | :--- |
| `$0` | Contient le nom du script lui-même (ex: `./mon_script.sh`) [2]. |
| `$1`, `$2`, ... | Représentent respectivement le premier, le second argument passé au script [2]. |
| `$#` | Contient le nombre total d'arguments passés au script [2]. |
| `$@` | Représente la liste complète de tous les arguments (sous forme de mots distincts) [2]. |
| `$?` | Contient le code de retour (exit status) de la toute dernière commande exécutée [2]. |
| `$$` | Contient le PID (Process ID) du processus du script en cours d'exécution. |

### Structures de Contrôle Fondamentales

Le langage Shell propose des structures décisionnelles et des boucles d'itération similaires aux langages de programmation de haut niveau [2].

#### 1. La Structure Conditionnelle (if/else)

```bash
# Vérifier si le premier argument est fourni
if [ -z "$1" ]; then
    echo "Erreur : Vous devez spécifier un argument." >&2
    exit 1
fi
# Note : Toujours entourer les variables de guillemets doubles dans les tests [1].
```

#### 2. La Boucle d'Itération (for)

```bash
# Parcourir une liste de fichiers log pour les analyser
for log_file in /var/log/nginx/*.log; do
    echo "Analyse du fichier : $log_file"
    grep "500" "$log_file" | wc -l
done
```

### Références
* [1] [The Shell Scripting Tutorial](https://www.shellscript.sh/)
* [2] [GNU Bash Reference Manual - Basic Shell Features](https://www.gnu.org/s/bash/manual/bash.html#Basic-Shell-Features)
