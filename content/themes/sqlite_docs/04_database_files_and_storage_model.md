# SQLite
## Database Files and Storage Model

### Overview
SQLite se distingue par son modèle de stockage "tout-en-un". Contrairement aux SGBDR traditionnels qui gèrent des répertoires complexes de fichiers de données, de fichiers journaux et de métadonnées, une base de données SQLite complète est contenue dans un unique fichier ordinaire sur le disque dur [1]. Ce modèle simplifie grandement la sauvegarde, le transfert et le déploiement des données.

### Core Concepts and Terminology
* **Main Database File (Fichier de base de données principal)** : Le fichier physique qui contient le schéma de la base de données, les tables, les index et l'ensemble des données utilisateur [1].
* **Page (Page physique)** : L'unité de stockage fondamentale de SQLite. Le fichier de base de données est découpé en pages de taille identique (généralement 4096 octets) [1].
* **Freelist (Liste des pages libres)** : Une structure interne qui répertorie les pages qui ont été libérées (par exemple, après la suppression de lignes ou de tables) afin qu'elles puissent être réutilisées pour de futures écritures sans augmenter la taille du fichier [1].
* **Hot Journal (Journal actif)** : Un fichier temporaire créé lors d'une transaction pour permettre la récupération (rollback) en cas de crash, garantissant l'atomicité [1] [2].

### Storage Model and File Layout
Le fichier de base de données SQLite est un fichier binaire structuré de manière rigoureuse. Il commence par un en-tête de 100 octets situé au tout début de la page 1 [1].

#### L'en-tête de la base de données (100 octets)
Cet en-tête contient des métadonnées critiques sur la configuration de la base de données [1] :

| Offset | Taille (octets) | Description |
| :--- | :--- | :--- |
| 0 | 16 | Chaîne magique de signature : `"SQLite format 3\000"` |
| 16 | 2 | Taille de page en octets (puissance de 2 entre 512 et 65536) |
| 18 | 1 | Version de format d'écriture (1 pour classique, 2 pour WAL) |
| 19 | 1 | Version de format de lecture (1 pour classique, 2 pour WAL) |
| 20 | 1 | Espace réservé à la fin de chaque page (généralement 0) |
| 24 | 4 | Compteur de modifications du fichier (File change counter) |
| 32 | 4 | Numéro de page de la première page de la Freelist |
| 36 | 4 | Nombre total de pages dans la Freelist |
| 40 | 4 | Cookie de schéma (Schema cookie) |
| 56 | 4 | Encodage du texte (1: UTF-8, 2: UTF-16le, 3: UTF-16be) |
| 60 | 4 | Version utilisateur (`user_version` définie par l'application) |

#### Structure des Pages
Toutes les pages du fichier ont la même taille, qui est définie lors de la création de la base de données. Chaque page a un rôle spécifique [1] :
1. **Pages B-Tree** : Stockent les données des tables (Table B-Tree) ou des index (Index B-Tree) [1] [3].
2. **Pages de débordement (Overflow Pages)** : Lorsqu'une ligne de données (payload) est trop grande pour tenir dans une seule cellule de page B-Tree, l'excédent est stocké dans une chaîne de pages de débordement [1].
3. **Pages de Freelist** : Contiennent les pages inutilisées prêtes à être réallouées [1].
4. **Pages de Pointer Map (Ptrmap)** : Utilisées uniquement en mode auto-vacuum pour stocker des informations de liaison arrière, permettant de déplacer les pages pour réduire la taille du fichier sur le disque [1].

### File System Interactions and Concurrency
SQLite interagit avec le système de fichiers de manière synchrone pour garantir la durabilité. Lors de l'écriture de données, il utilise des appels système comme `fsync()` (sous Unix) ou `FlushFileBuffers()` (sous Windows) pour forcer le système d'exploitation à écrire physiquement les données sur le support de stockage non volatile [2] [4].

Pour gérer les accès concurrents sans corrompre le fichier, SQLite utilise un mécanisme de verrouillage de fichier progressif géré par le Pager [2] :
* **UNLOCKED** : Aucun accès en cours.
* **SHARED** : Lecture seule. Plusieurs processus peuvent détenir un verrou SHARED simultanément [2].
* **RESERVED** : Un processus planifie d'écrire dans le futur. Les lecteurs actifs peuvent continuer, mais aucun autre processus ne peut obtenir un verrou RESERVED [2].
* **PENDING** : Le rédacteur attend que tous les lecteurs actifs (verrous SHARED) terminent pour obtenir un accès exclusif. Aucun nouveau lecteur n'est autorisé [2].
* **EXCLUSIVE** : Requis pour écrire physiquement dans le fichier. Aucun autre processus ne peut lire ou écrire [2].

### Best Practices and Production Recommendations
* **Activer `auto_vacuum` avec précaution** : Par défaut, la suppression de données n'entraîne pas la réduction de la taille du fichier sur le disque (les pages sont simplement placées dans la Freelist) [1]. Pour réduire physiquement le fichier, vous pouvez utiliser `PRAGMA auto_vacuum = FULL;` (ou `INCREMENTAL`), mais cela peut augmenter la fragmentation du fichier et dégrader les performances d'écriture [1]. L'alternative recommandée est de lancer périodiquement la commande `VACUUM;` pendant les heures creuses.
* **Optimiser la taille de page** : Pour la majorité des applications modernes, la taille de page par défaut de 4096 octets est idéale car elle correspond à la taille de bloc physique de la plupart des disques durs et des SSD modernes, minimisant ainsi l'amplification d'écriture.
* **Éviter les écritures fréquentes sur mémoire Flash brute** : Si vous déployez SQLite sur des systèmes embarqués avec de la mémoire flash de faible qualité (sans contrôleur d'usure avancé), réduisez le nombre de synchronisations physiques en configurant judicieusement le mode WAL et le niveau de synchronisation (`PRAGMA synchronous = NORMAL;`) [4].

### Common Mistakes
* **Mesurer la taille des données par la taille du fichier** : Croire qu'un fichier de base de données de 10 Mo contient 10 Mo de données actives. En raison de la Freelist, le fichier peut contenir un espace vide important qui sera réutilisé lors des prochaines insertions [1].
* **Supprimer manuellement les fichiers temporaires** : Supprimer de force les fichiers `-journal`, `-wal` ou `-shm` pendant que l'application est en cours d'exécution ou après un crash. Ces fichiers contiennent les données nécessaires pour restaurer la base de données dans un état cohérent lors de sa prochaine ouverture [1]. Leur suppression manuelle peut corrompre définitivement la base de données.

### References
[1] Database File Format. https://sqlite.org/fileformat.html  
[2] File Locking And Concurrency In SQLite Version 3. https://sqlite.org/lockingv3.html  
[3] Exploring SQLite's Internals. https://www.bswanson.dev/blog/exploring-sqlite-internals/  
[4] Write-Ahead Logging. https://sqlite.org/wal.html
