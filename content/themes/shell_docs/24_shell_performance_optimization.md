# Shell
## Shell Performance Optimization

Bien que le Shell soit un excellent outil d'orchestration, il n'a pas été conçu pour rivaliser avec des langages compilés (comme Go) ou optimisés (comme Python) en termes de vitesse d'exécution pure. Cependant, en comprenant le coût architectural des opérations Shell, un ingénieur peut optimiser ses scripts pour diviser leur temps d'exécution par 10 ou 100 [1].

### Le Coût des Processus : Builtins vs Fork

L'optimisation la plus importante consiste à réduire au maximum la création de nouveaux processus. Chaque appel à une commande externe (comme `grep`, `sed`, `cut`, `expr`) nécessite que le noyau Unix effectue un `fork()` et un `execve()`, ce qui est extrêmement coûteux en cycles CPU et en mémoire [2].

À l'inverse, les commandes internes (**builtins**) s'exécutent directement dans l'espace mémoire du processus Shell actif, de manière quasi instantanée [2].

#### Exemple d'Optimisation : Calcul Mathématique

```bash
# INFFICACE : Utilise l'utilitaire externe 'expr' dans une boucle de 1000 itérations
for i in $(seq 1 1000); do
    val=$(expr $i + 1) # Crée 1000 processus externes ! [1]
done

# EFFICACE : Utilise l'expansion arithmétique interne du Shell (builtin)
for i in $(seq 1 1000); do
    val=$((i + 1)) # Zéro processus créé, exécution instantanée [1] [2].
done
```

### Éviter l'Utilisation Inutile de cat (Useless Use of cat)

L'une des inefficacités les plus courantes dans les scripts Shell est le chaînage inutile de la commande `cat` pour lire le contenu d'un fichier et l'envoyer dans un pipeline. La plupart des utilitaires de traitement de texte acceptent directement les chemins de fichiers en argument [1] [3].

```bash
# INFFICACE : Crée un processus 'cat' inutile
cat /var/log/nginx/access.log | grep "404"

# EFFICACE : 'grep' lit directement le fichier
grep "404" /var/log/nginx/access.log # Économise un processus et un pipe [1] [3].
```

### Optimisation du Traitement des Boucles

Le traitement de gros fichiers texte ligne par ligne au sein d'une boucle Shell `while read` est extrêmement lent. Le Shell doit être utilisé pour orchestrer, tandis que le traitement de masse des données doit être délégué à des outils spécialisés comme `awk` ou `sed` qui effectuent ces boucles en langage C natif ultra-rapide [1] [2].

```bash
# INFFICACE : Boucle Shell lisant un fichier de 1 million de lignes
while read -r line; do
    if echo "$line" | grep -q "ERROR"; then
        echo "$line"
    fi
done < gros_fichier.log # Peut prendre plusieurs minutes.

# EFFICACE : Déléguer l'intégralité du traitement à awk
awk '/ERROR/' gros_fichier.log # S'exécute en quelques secondes.
```

### Références
* [1] [Optimizing Your Shell Scripts: Best Practices - CSchad Blog](https://cschad.com/posts/shell_scripting_for_efficiency/)
* [2] [Tips for Optimizing Shell Scripts - Unix Linux Community](https://community.unix.com/t/tips-for-optimizing-shell-scripts-for-better-performance/396047)
* [3] [Bash your stash - optimize - DEV Community](https://dev.to/target-ops/bash-your-stash-optimize-31in)
