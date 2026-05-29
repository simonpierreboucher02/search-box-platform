# Shell
## Streams and Data Processing

En Unix, le traitement des flux de données (**streams**) repose sur le principe de la programmation par flux, où les données sont lues continuellement depuis une source, transformées par des filtres successifs en cours de route, puis écrites vers une destination finale [1]. Cette approche permet de traiter des fichiers de plusieurs gigaoctets sans saturer la mémoire vive du système [1] [2].

### Le Concept de Stream

Un flux est une séquence d'octets lue ou écrite de manière séquentielle. Contrairement au chargement complet d'un fichier en mémoire (comme le ferait un éditeur de texte graphique), les utilitaires de ligne de commande traitent les données au fur et à mesure de leur arrivée, souvent ligne par ligne [2].

### Conception de Pipelines de Traitement Complexes

En combinant intelligemment les outils de redirection, les tubes et le trio de traitement de texte, on peut concevoir des requêtes d'analyse de données extrêmement performantes directement depuis le Shell.

#### Exemple Pratique : Analyse d'un Journal de Serveur Web

Supposons que nous disposions d'un fichier journal d'accès Apache/Nginx `/var/log/nginx/access.log` dont les lignes respectent le format standard suivant :

```
192.168.1.50 - - [29/May/2026:12:00:01 +0000] "GET /index.html HTTP/1.1" 200 4096 "http://example.com" "Mozilla/5.0..."
```

Nous souhaitons identifier les 5 adresses IP ayant effectué le plus grand nombre de requêtes sur notre serveur. Nous pouvons construire le pipeline suivant :

```bash
cat /var/log/nginx/access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head -n 5
```

Analysons le rôle de chaque filtre dans ce flux de données :
1. `cat` : Lit le fichier journal et injecte son contenu dans le pipeline [3].
2. `awk '{print $1}'` : Extrait uniquement le premier champ de chaque ligne, qui correspond à l'adresse IP de l'appelant [2].
3. `sort` : Trie les adresses IP par ordre alphabétique. Cette étape est obligatoire car la commande suivante, `uniq`, ne regroupe que les lignes doublons consécutives [3].
4. `uniq -c` : Élimine les doublons consécutifs et préfixe chaque adresse IP unique par son nombre d'occurrences (compteur) [3].
5. `sort -rn` : Trie le résultat numériquement (`-n`) et dans l'ordre inverse (`-r`), plaçant les compteurs les plus élevés au sommet du flux [3].
6. `head -n 5` : Tronque le flux pour ne conserver et afficher que les 5 premières lignes (les 5 IP les plus actives) [3].

### Avantages de l'Approche par Flux

Cette méthode de traitement présente des avantages architecturaux majeurs en production :
* **Efficacité Mémoire** : Chaque utilitaire du pipeline ne conserve en mémoire qu'une quantité minimale de données (souvent une seule ligne à la fois), permettant d'analyser des fichiers de logs de 50 Go sur un serveur doté de seulement 1 Go de RAM.
* **Parallélisme Naturel** : Le noyau Unix exécute chaque commande du pipeline sur un thread ou un cÅur de processeur distinct, parallélisant naturellement le traitement des données.

### Références
* [1] [Learn to Process Text in Linux using Grep, sed, and AWK - Linode](https://www.linode.com/docs/guides/differences-between-grep-sed-awk/)
* [2] [Linux Text Processing: awk, sed, Pipes & Redirections - YouTube](https://www.youtube.com/watch?v=Jr_VjjPozQg)
* [3] [Package Management Essentials: apt, yum, dnf, pkg - DigitalOcean](https://www.digitalocean.com/community/tutorials/package-management-basics-apt-yum-dnf-pkg)
