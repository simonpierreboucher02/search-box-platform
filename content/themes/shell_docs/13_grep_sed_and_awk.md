# Shell
## grep, sed, and awk

Dans l'arsenal du traitement de texte Unix, le trio **grep**, **sed** et **awk** représente le sommet de la puissance et de la flexibilité. Bien qu'ils partagent la capacité de lire et traiter des données ligne par ligne, ils diffèrent fondamentalement par leur complexité et leurs objectifs architecturaux [1].

### Positionnement Fonctionnel du Trio

Pour choisir le bon outil selon la tâche à accomplir, on peut résumer leur rôle ainsi [1] :
* **grep** (Global Regular Expression Print) : Conçu uniquement pour la **recherche** de motifs textuels à l'aide d'expressions régulières [1] [2].
* **sed** (Stream Editor) : Conçu pour la **modification** et la transformation de flux de texte (recherche et remplacement) [1] [2].
* **awk** : Un **langage de programmation complet** conçu pour le traitement de données structurées en colonnes et la génération de rapports [1] [2].

### 1. grep : La Recherche de Motifs

`grep` parcourt un fichier ou un flux d'entrée et affiche uniquement les lignes qui correspondent à une expression régulière spécifiée [1] [2].

```bash
# Syntaxe : grep [options] MOTIF [fichier]
# Rechercher les lignes contenant "ERROR" (insensible à la casse avec -i)
grep -i "error" /var/log/syslog

# Afficher 3 lignes de contexte après le motif trouvé (-A 3)
grep -A 3 "FATAL" /var/log/deploy.log
```

### 2. sed : L'Éditeur de Flux

`sed` applique des commandes d'édition non interactives sur un flux de texte. La commande la plus fréquente est la substitution (`s`) [1] [2].

```bash
# Syntaxe : sed 's/ancien/nouveau/g' fichier
# Remplacer toutes les occurrences de "localhost" par "127.0.0.1"
sed -i 's/localhost/127.0.0.1/g' /etc/nginx/nginx.conf
# L'option '-i' (in-place) modifie directement le fichier d'origine sur le disque [1].
```

### 3. awk : Le Traitement Structuré

`awk` découpe automatiquement chaque ligne lue en champs (fields) en utilisant par défaut les espaces ou tabulations comme délimiteurs [1] [2]. Le premier champ est accessible via `$1`, le second via `$2`, et la ligne complète via `$0` [1].

```bash
# Syntaxe : awk 'condition { action }' fichier
# Afficher le nom (colonne 1) et l'interpréteur (colonne 7) des utilisateurs système
awk -F':' '{print $1 " utilise " $7}' /etc/passwd
# '-F' spécifie le délimiteur de champs (ici, deux-points ':') [1].
```

En tant que langage complet, `awk` prend en charge les variables, les boucles, les conditions et les opérations arithmétiques [1] [2].

```bash
# Calculer la taille totale moyenne des fichiers listés par 'ls -l'
ls -l | awk '{total += $5} END {print "Moyenne: " total/NR " octets"}'
# 'NR' est une variable interne d'awk contenant le nombre total de lignes lues [1].
```

### Synthèse Comparative des Outils

Le tableau suivant permet de comparer les caractéristiques clés de ces trois utilitaires :

| Caractéristique | grep | sed | awk |
| :--- | :--- | :--- | :--- |
| **Objectif Principal** | Recherche de texte [1]. | Transformation de texte [1]. | Analyse et calcul de données [1]. |
| **Complexité** | Simple [1]. | Moyenne [1]. | Élevée (langage complet) [1]. |
| **Traitement des Champs** | Non. | Limité. | Excellent (découpage automatique) [1]. |
| **Opérations Arithmétiques** | Non. | Non. | Oui (calculs, moyennes, sommes) [1]. |

### Références
* [1] [Learn to Process Text in Linux using Grep, sed, and AWK - Linode](https://www.linode.com/docs/guides/differences-between-grep-sed-awk/)
* [2] [grep, awk and sed – three VERY useful command-line utilities - York University](https://www-users.york.ac.uk/~mijp1/teaching/2nd_year_Comp_Lab/guides/grep_awk_sed.pdf)
