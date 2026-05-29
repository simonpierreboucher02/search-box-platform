# Shell
## Shell Expansion and Globbing

Avant qu'une commande ne soit transmise au noyau pour exécution, le Shell analyse la ligne saisie et effectue une série de transformations textuelles appelées **expansions** [1]. Ce mécanisme permet d'écrire des commandes concises et dynamiques [1].

### Les Différents Types d'Expansion

Le Shell effectue les expansions dans un ordre strict et bien défini [1] :

1. **Brace Expansion (Expansion d'accolades)** : Génère des combinaisons arbitraires de chaînes de caractères [1] [2].
2. **Tilde Expansion** : Remplace le caractère `~` par le chemin absolu du répertoire personnel de l'utilisateur (`$HOME`) [1] [2].
3. **Parameter and Variable Expansion** : Remplace les variables par leur valeur associée (ex: `$USER`) [1] [2].
4. **Command Substitution** : Exécute une commande interne et remplace l'expression par la sortie standard de cette commande [1] [2].
5. **Arithmetic Expansion** : Évalue des expressions mathématiques entières [1] [2].
6. **Filename Expansion (Globbing)** : Parcourt le disque pour remplacer des motifs par des listes de fichiers correspondants [1] [2].

### Exemples Pratiques d'Expansion

```bash
# 1. Brace Expansion : Créer une structure de dossiers rapidement
mkdir -p project/{src,tests,docs}/sub_dir
# Génère : project/src/sub_dir project/tests/sub_dir project/docs/sub_dir [1].

# 2. Command Substitution : Sauvegarder la date dans un nom de fichier
tar -czf backup-$(date +%Y%m%d).tar.gz /var/www/html
# '$(date ...)' est exécuté en premier, et sa sortie est insérée dans la chaîne [2].

# 3. Arithmetic Expansion : Calcul simple (uniquement des entiers)
echo "Résultat : $(( (5 + 3) * 2 ))"
# Affiche : Résultat : 16 [2].
```

### Le Globbing (Filename Expansion)

Le **globbing** est le mécanisme par lequel le Shell interprète des caractères génériques (wildcards) pour faire correspondre des chemins de fichiers réels sur le disque [2].

Le tableau suivant présente les caractères de globbing standards :

| Caractère | Rôle | Exemple | Correspondance |
| :---: | :--- | :--- | :--- |
| `*` | Correspond à n'importe quelle suite de caractères (y compris vide) [2]. | `*.log` | `access.log`, `error.log` |
| `?` | Correspond à un caractère unique et obligatoire [2]. | `image_??.png` | `image_01.png`, `image_ab.png` |
| `[char]` | Correspond à n'importe quel caractère inclus dans la liste [2]. | `file_[abc].txt` | `file_a.txt`, `file_b.txt` |
| `[!char]` | Correspond à n'importe quel caractère non inclus dans la liste [2]. | `file_[!0-9].txt` | `file_a.txt`, `file_x.txt` |

### L'Importance Fondamentale des Guillemets (Quoting)

Pour éviter que le Shell n'interprète ces caractères spéciaux de manière indésirable, l'utilisateur doit utiliser les mécanismes de protection (quoting) appropriés [1] :

* **Guillemets Simples (Single Quotes `'...'`)** : Suppriment la signification spéciale de **tous** les caractères qu'ils entourent. La chaîne est traitée de manière strictement littérale [1] [2].
* **Guillemets Doubles (Double Quotes `"..."`)** : Protègent la plupart des caractères spéciaux (comme les espaces et le globbing), mais **autorisent** l'expansion des variables (`$`) et la substitution de commandes (`$()`) [1] [2].

```bash
# Comparaison du comportement des guillemets
echo 'Mon nom est $USER'
# Sortie : Mon nom est $USER (littéral)

echo "Mon nom est $USER"
# Sortie : Mon nom est ubuntu (expansion effectuée) [1] [2].
```

### Références
* [1] [GNU Bash Reference Manual - Shell Expansions](https://www.gnu.org/s/bash/manual/bash.html#Shell-Expansions)
* [2] [Expansion - IBM Documentation](https://www.ibm.com/docs/en/zos/3.1.0?topic=shell-expansion)
