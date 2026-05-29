# SQLite
## WAL Mode (Write-Ahead Logging)

### Overview
Le mode de journalisation par écriture anticipée (Write-Ahead Logging ou WAL), introduit dans SQLite version 3.7.0, est une méthode moderne de gestion des transactions qui offre des gains de performance et de concurrence spectaculaires par rapport au modèle traditionnel de rollback journal [1]. En inversant le sens de la journalisation, le mode WAL permet une séparation complète des opérations de lecture et d'écriture, éliminant ainsi le problème majeur des verrous bloquants [1].

### Core Concepts and Terminology
* **Write-Ahead Log (Fichier WAL)** : Un fichier temporaire persistant (portant l'extension `-wal`) dans lequel SQLite ajoute séquentiellement toutes les nouvelles transactions d'écriture [1].
* **Checkpoint (Point de contrôle)** : L'opération consistant à transférer les transactions accumulées dans le fichier WAL vers le fichier de base de données principal [1].
* **WAL-Index (Fichier SHM)** : Un fichier de mémoire partagée (portant l'extension `-shm`) qui contient un index hautement optimisé permettant aux lecteurs de localiser instantanément la version la plus récente d'une page dans le fichier WAL [1].
* **End Mark (Marque de fin)** : Le point logique dans le fichier WAL correspondant à la dernière transaction validée au moment où un lecteur commence sa transaction [1].

### How WAL Works (Inverted Journaling)
Dans le mode rollback traditionnel, les données d'origine sont copiées dans le journal et les modifications sont écrites directement dans le fichier principal [1]. Le mode WAL inverse ce paradigme :
1. **Écritures séquentielles** : Les données d'origine restent inchangées dans le fichier de base de données principal. Les nouvelles modifications (les pages modifiées) sont simplement ajoutées à la fin du fichier WAL [1].
2. **Validation instantanée** : Une transaction est considérée comme validée (commit) dès qu'un enregistrement spécial de commit est ajouté à la fin du fichier WAL [1]. Cette opération ne nécessite aucune modification du fichier principal et s'effectue par des écritures purement séquentielles extrêmement rapides [1].
3. **Lectures isolées** : Lorsqu'un lecteur démarre une transaction, il détermine l'**End Mark** (la fin du WAL valide à cet instant) [1]. Pour lire une page :
   * Il consulte le **WAL-Index** (dans le fichier `-shm`) [1].
   * Si la page demandée a été modifiée dans le WAL avant son End Mark, il lit la version la plus récente directement depuis le fichier WAL [1].
   * Sinon, il lit la page d'origine depuis le fichier de base de données principal [1].

Cette architecture permet aux lecteurs de s'exécuter simultanément à un rédacteur. Les lecteurs ne bloquent jamais le rédacteur, et le rédacteur ne bloque jamais les lecteurs [1].

```
                     +-----------------------+
                     |  Base de Données      |
                     |  Principale (Original)|
                     +-----------------------+
                        ^                 |
         (Page d'origine|                 | (Page non modifiée)
         si non dans WAL|                 v
                        |              +-----+
                        |              |     |--> Lecteur A (Voit l'état T0)
                        |              |     |
     +---------+     +-----+           | P   |--> Lecteur B (Voit l'état T1)
     | Rédacteur|--->|  W  |           | a   |
     +---------+     |  A  |           | g   |
      (Ajoute à      |  L  |           | e   |
      la fin)        +-----+           | s   |
                        |              |     |--> Lecteur C (Voit l'état T2)
                        +------------->|     |
                        (Page modifiée |     |
                         la plus récente)-----+
```

### Checkpointing (Le Point de Contrôle)
Pour éviter que le fichier WAL ne grandisse indéfiniment (ce qui dégraderait les performances de lecture car les lecteurs doivent scanner le WAL-Index), les données doivent être périodiquement rapatriées dans le fichier principal [1]. C'est l'opération de **Checkpoint** [1].
* Par défaut, SQLite déclenche un checkpoint automatique dès que le fichier WAL atteint une taille de 1000 pages (environ $4\text{ Mo}$) [1].
* Le checkpoint s'exécute de manière concurrente avec les lecteurs actifs. Cependant, il doit s'arrêter s'il rencontre une page du WAL qui est utilisée par un lecteur en cours d'exécution (dont l'End Mark est situé avant cette page) [1]. Il reprendra lors de l'appel suivant dès que le lecteur aura terminé sa transaction [1].
* Une fois que l'ensemble du WAL a été transféré et synchronisé sur le disque, le WAL est "réinitialisé" (rewound) et les prochaines écritures reprennent depuis le début du fichier WAL [1].

### Best Practices and Production Recommendations
* **Utiliser `PRAGMA synchronous = NORMAL;`** : En mode WAL, la configuration de synchronisation recommandée est `NORMAL` [1]. Avec ce réglage, SQLite n'effectue des appels système de synchronisation physique (`fsync()`) que lors des checkpoints, et non à chaque commit de transaction individuelle [1]. Les écritures sont extrêmement rapides, tout en garantissant une sécurité totale contre les corruptions en cas de crash de l'application (seul un risque infime de perte de la toute dernière transaction subsiste en cas de coupure de courant totale du serveur) [1].
* **Gérer la taille du WAL en production** : Si votre application effectue des écritures massives ou possède des lecteurs à exécution très longue, le fichier WAL peut grandir de manière excessive (parfois plusieurs gigaoctets) car le checkpoint est bloqué par les lecteurs actifs [1]. Utilisez `PRAGMA wal_autocheckpoint = 1000;` pour maintenir la limite par défaut, et assurez-vous que votre application ne maintient pas de transactions de lecture ouvertes indéfiniment.
* **Lancer des checkpoints manuels pendant les heures creuses** : Si nécessaire, vous pouvez forcer un checkpoint complet et libérer l'espace disque en exécutant la commande `PRAGMA wal_checkpoint(TRUNCATE);` [3].

### Common Mistakes
* **Ouvrir une base de données WAL en lecture seule sur un support en lecture seule** : Pour ouvrir une base de données en mode WAL, SQLite doit impérativement pouvoir créer et écrire dans le fichier de mémoire partagée `-shm` [1]. Si le dossier ou le support est strictement en lecture seule (comme un CD-ROM ou un montage système verrouillé), l'ouverture échouera, sauf si la base de données est ouverte avec le drapeau `SQLITE_OPEN_READONLY` et est configurée comme immuable (`immutable=1`) [1].
* **Partager un fichier WAL sur un réseau** : Tenter d'utiliser le mode WAL sur un système de fichiers réseau (NFS/SMB). Le mode WAL repose sur l'utilisation de mémoire partagée (le fichier `-shm`) pour coordonner les accès concurrents, ce qui est physiquement impossible entre des processus s'exécutant sur des machines hôtes différentes [1].

### References
[1] Write-Ahead Logging. https://sqlite.org/wal.html  
[2] WAL-mode File Format. https://sqlite.org/walformat.html  
[3] Pragma statements supported by SQLite. https://sqlite.org/pragma.html
