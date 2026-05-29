# Shell
## Pipes and Command Chaining

L'un des concepts les plus puissants du Shell Unix est la possibilité de combiner des commandes simples et indépendantes pour former des pipelines complexes capables de traiter d'immenses volumes de données. Ce mécanisme repose sur l'opérateur tube (**pipe**), représenté par le caractère barre verticale `|`, ainsi que sur divers opérateurs de chaînage conditionnel [1].

### Le Mécanisme du Pipe (`|`)

Le tube redirige directement la sortie standard (stdout) d'un processus vers l'entrée standard (stdin) du processus suivant [1]. Contrairement à une écriture intermédiaire sur le disque, la communication s'effectue en mémoire vive via un tampon géré par le noyau, ce qui garantit des performances optimales [1] [2].

```
+-------------+               stdout               +-------------+
| Processus A | ---------------------------------> | Processus B |
|  (ex: ls)   |      [Tampon Mémoire Noyau]        | (ex: grep)  |
+-------------+                                    +-------------+
```

Lorsqu'un pipeline est exécuté, le Shell crée simultanément tous les processus du pipeline à l'aide de l'appel système `pipe()` puis de `fork()`. Les processus s'exécutent en parallèle. Si le processus B consomme les données plus lentement que le processus A ne les produit, le noyau suspend temporairement le processus A jusqu'à ce que le tampon se libère [2].

### Opérateurs de Chaînage Conditionnel

En plus des pipelines de flux de données, le Shell permet de lier l'exécution des commandes en fonction de leur succès ou de leur échec (statut de sortie) [1] :

| Opérateur | Nom | Condition d'Exécution | Exemple d'Usage |
| :---: | :--- | :--- | :--- |
| `;` | Point-virgule | Exécute la commande suivante de manière séquentielle, sans condition [1]. | `mkdir src; cd src` |
| `&&` | ET Logique | Exécute la commande suivante **uniquement** si la précédente a réussi (code de retour 0) [1]. | `make && make install` |
| `\|\|` | OU Logique | Exécute la commande suivante **uniquement** si la précédente a échoué (code de retour différent de 0) [1]. | `ping -c1 host \|\| echo "Host down"` |

### Utilitaires de Pipeline Avancés : tee et xargs

Certains flux de travail nécessitent des interactions plus complexes que la simple transmission linéaire de données. Deux utilitaires sont indispensables dans ces scénarios :

1. `tee` : Fonctionne comme un raccord en "T" de plomberie. Il duplique le flux de sortie standard pour l'écrire à la fois dans un ou plusieurs fichiers et l'envoyer vers le processus suivant du pipeline [3].
2. `xargs` : Convertit les données lues depuis son entrée standard en arguments de ligne de commande pour une autre commande. Très utile pour exécuter des commandes qui n'acceptent pas stdin directement [4].

```bash
# Exemple avec tee : Sauvegarder la liste des processus et filtrer simultanément
ps aux | tee processus.log | grep nginx

# Exemple avec xargs : Trouver tous les fichiers log et les compresser
find /var/log -name "*.log" | xargs gzip
# 'find' produit une liste de chemins sur stdout. 'xargs' les passe comme arguments à 'gzip' [4].
```

### Références
* [1] [GNU Bash Reference Manual - Pipelines](https://www.gnu.org/s/bash/manual/bash.html#Pipelines)
* [2] [using Pipes in unix / linux / mac shells - YouTube](https://www.youtube.com/watch?v=j3L_7Wxcl0U)
* [3] [Linux Text Processing: awk, sed, Pipes & Redirections - YouTube](https://www.youtube.com/watch?v=Jr_VjjPozQg)
* [4] [When to use xargs when piping? - Stack Overflow](https://stackoverflow.com/questions/35589179/when-to-use-xargs-when-piping)
