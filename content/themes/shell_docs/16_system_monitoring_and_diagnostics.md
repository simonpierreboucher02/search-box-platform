# Shell
## System Monitoring and Diagnostics

En production, un système Unix doit faire l'objet d'une surveillance continue pour garantir sa disponibilité et ses performances. Le Shell fournit une suite d'utilitaires spécialisés pour diagnostiquer en temps réel l'utilisation des quatre ressources clés du système : le **Processeur (CPU)**, la **Mémoire vive (RAM)**, le **Stockage (Disque I/O)** et le **Réseau** [1].

### 1. Surveillance du Processeur et de l'Activité Globale

* `top` : L'interface de surveillance système classique en temps réel. Elle affiche la charge globale, le temps d'activité (uptime), l'utilisation du processeur par cÅur et la liste des processus actifs triés par consommation de ressources [2].
* `htop` : Une alternative moderne et interactive à `top`, offrant une visualisation colorée de l'activité des cÅurs CPU et une navigation plus ergonomique pour trier et arrêter des processus.

```bash
# Lancer htop pour une surveillance interactive
htop
```

### 2. Surveillance de la Mémoire Vive et de la Swap

La commande `free` affiche la quantité totale de mémoire physique (RAM) et d'espace d'échange (Swap) libre et utilisée, ainsi que les tampons et caches gérés par le noyau [1].

```bash
# Afficher la mémoire dans un format lisible par l'homme (en gigaoctets ou mégaoctets)
free -m
```

L'utilitaire `vmstat` (Virtual Memory Statistics) fournit des rapports détaillés sur l'activité de la mémoire virtuelle, de la swap, des interruptions système et du processeur [1] [2].

```bash
# Afficher les statistiques de mémoire toutes les 2 secondes
vmstat 2
```

### 3. Surveillance du Stockage et des Entrées/Sorties (I/O)

La surveillance du stockage se divise en deux aspects : l'espace disque disponible et la vitesse de transfert physique.

```bash
# 1. Afficher l'espace disque disponible sur les partitions montées
df -h
# L'option '-h' (human-readable) affiche les tailles en Go ou Mo.

# 2. Estimer l'espace disque consommé par un répertoire spécifique
du -sh /var/log
# -s : résumé (affiche uniquement la taille totale du dossier ciblé)
# -h : format lisible.
```

L'utilitaire `iostat` (Input/Output Statistics) permet d'identifier si les disques physiques constituent un goulot d'étranglement pour les performances du système [1] [2].

```bash
# Afficher les statistiques de transfert des disques toutes les 5 secondes
iostat -xz 5
# L'option '-x' affiche des statistiques étendues, notamment le taux d'utilisation du disque (%util).
```

### 4. Synthèse des Métriques de Monitoring

Le tableau suivant récapitule les commandes de diagnostic recommandées selon la ressource ciblée :

| Ressource à Surveiller | Commande Principale | Métrique Clé à Analyser |
| :--- | :--- | :--- |
| **CPU** | `top` / `htop` | Load Average (Charge moyenne sur 1, 5 et 15 minutes) [2]. |
| **Mémoire RAM** | `free -m` | Mémoire disponible réelle (colonne `available`) [1]. |
| **Mémoire Virtuelle** | `vmstat` | Activité de pagination (colonnes `si` / `so` indiquant des swaps) [1] [2]. |
| **Espace Disque** | `df -h` | Taux d'occupation des partitions (colonne `%Use`). |
| **I/O Disque** | `iostat -xz` | Temps d'attente des requêtes d'écriture (`await`) [2]. |

### Références
* [1] [How to Monitor Linux System Performance - Medium](https://medium.com/@sainath.814/how-to-monitor-linux-system-performance-using-top-htop-iostat-vmstat-netstat-ss-and-dstat-bb4face902c5)
* [2] [Linux Performance Monitoring: top, vmstat, iostat - Linux Journal](https://www.linuxjournal.com/content/linux-performance-monitoring-using-tools-top-vmstat-and-iostat)
