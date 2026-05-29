# Redis  
## Persistence with Append Only Files (AOF)

### 1. Overview & Introduction historique/conceptuelle

Redis est une base de données en mémoire très performante, conçue pour offrir à la fois rapidité et persistance des données. Parmi les mécanismes de persistance proposés, l’Append Only File (AOF) occupe une place centrale en garantissant une durabilité fine et progressive des modifications. Introduit dès les premières versions de Redis, le système AOF a évolué pour répondre aux exigences croissantes en termes de fiabilité, de performance et de scalabilité.

Historiquement, Redis utilisait principalement deux méthodes de persistance : le snapshotting via RDB (Redis Database Backup) et l’AOF. Le snapshot RDB consiste à sauvegarder périodiquement l’état complet de la base, tandis que l’AOF journalise chaque commande modifiant la base, permettant ainsi une reconstruction plus précise et incrémentale. Depuis Redis 7.0, une avancée majeure a été introduite avec le multi-part AOF, qui segmente le fichier AOF en plusieurs parties, facilitant la gestion, la réécriture et la récupération des données. Cette évolution améliore significativement la flexibilité et la performance du système de persistance.

L’AOF est particulièrement apprécié pour sa capacité à minimiser la perte de données en cas de crash, grâce à un enregistrement quasi-immédiat des commandes. Il permet également une meilleure compréhension des opérations effectuées, car il conserve un historique lisible des commandes exécutées.

### 2. Core concepts & Terminology

La compréhension de la persistance AOF repose sur plusieurs concepts fondamentaux et terminologies spécifiques. Le tableau ci-dessous synthétise ces notions clés :

| Terme                  | Description                                                                                         |
|------------------------|---------------------------------------------------------------------------------------------------|
| Append Only File (AOF) | Fichier journal qui enregistre toutes les commandes modifiant la base, dans l’ordre d’exécution.  |
| fsync                  | Opération système qui force l’écriture des données en mémoire tampon vers le disque physique.     |
| BGREWRITEAOF            | Commande Redis qui lance une réécriture en arrière-plan du fichier AOF pour le compacter.         |
| appendfsync            | Configuration définissant la fréquence d’appel à fsync (always, everysec, no).                     |
| fork()                 | Système de création d’un processus enfant pour effectuer des opérations de réécriture sans bloquer.|
| copy-on-write (COW)    | Mécanisme mémoire permettant au processus enfant de partager la mémoire avec le parent jusqu’à modification.|
| multi-part AOF         | Nouvelle architecture depuis Redis 7.0 divisant le fichier AOF en plusieurs segments.             |
| RESP                   | Redis Serialization Protocol, format utilisé pour encoder les commandes dans le fichier AOF.      |
| AOF buffer             | Mémoire tampon où les commandes sont stockées avant d’être écrites sur disque.                    |
| fsync thread           | Thread dédié à l’exécution asynchrone des opérations fsync pour ne pas bloquer le thread principal.|

### 3. Internal mechanisms & Data structure internals

Le fonctionnement interne de l’AOF repose sur une série de mécanismes sophistiqués visant à assurer la cohérence, la durabilité et la performance. Lorsqu’une commande modifiant la base est exécutée (par exemple SET, DEL, INCR), Redis l’enregistre dans un buffer mémoire sous forme de chaîne RESP (Redis Serialization Protocol). Ce format est un protocole textuel binaire simple, structuré pour représenter les commandes sous forme d’array d’éléments, facilitant la lecture et la réécriture.

Le buffer AOF accumule ces commandes jusqu’à ce qu’une opération d’écriture sur disque soit déclenchée, selon la politique définie par la directive `appendfsync`. Pour éviter de bloquer le thread principal, Redis utilise un thread dédié à la synchronisation (fsync thread) qui s’occupe d’écrire les données sur le disque en arrière-plan.

Lorsqu’une réécriture du fichier AOF est nécessaire (pour réduire sa taille et optimiser la lecture au redémarrage), Redis lance un processus enfant via `fork()`. Ce mécanisme crée une copie du processus principal, partageant la mémoire grâce au copy-on-write (COW). Ainsi, seul le contenu modifié après le fork est dupliqué, minimisant la consommation mémoire. Le processus enfant génère un nouveau fichier AOF compacté en réécrivant uniquement l’état actuel de la base sous forme de commandes, ce qui élimine les redondances et commandes obsolètes.

Depuis Redis 7.0, le multi-part AOF segmente le fichier en plusieurs parties, ce qui permet une gestion plus fine des réécritures et une meilleure parallélisation des opérations. Chaque segment est un fichier AOF indépendant, facilitant la maintenance et la récupération.

### 4. Memory behavior & Network behavior

La gestion mémoire autour de l’AOF est cruciale pour garantir la performance et la stabilité. Le buffer AOF, situé en mémoire, stocke temporairement les commandes avant leur écriture sur disque. Sa taille varie en fonction du volume d’écritures et de la fréquence de fsync. Une taille trop importante peut entraîner une consommation mémoire excessive et un risque accru de perte de données en cas de crash, tandis qu’une taille trop faible peut provoquer des écritures fréquentes et coûteuses.

Le mécanisme copy-on-write lors du fork pour la réécriture AOF est également un facteur important. Si la base subit de nombreuses modifications pendant la réécriture, la mémoire utilisée peut augmenter significativement, car chaque page mémoire modifiée est copiée.

Au niveau réseau, l’AOF n’a pas d’impact direct sur la communication client-serveur, mais la latence induite par les fsync peut affecter la réactivité globale si la configuration n’est pas optimisée. Par exemple, un fsync systématique (`appendfsync always`) garantit une durabilité maximale mais peut ralentir les opérations réseau en raison des blocages fréquents.

### 5. Common workflows & Advanced techniques

Le workflow classique d’utilisation de l’AOF commence par l’activation de la persistance dans le fichier de configuration Redis (`appendonly yes`). La fréquence d’écriture est contrôlée par la directive `appendfsync`, qui peut être réglée sur trois modes : `always`, `everysec` (par défaut recommandé), ou `no`. Le mode `everysec` réalise un fsync toutes les secondes, offrant un compromis optimal entre performance et durabilité.

La commande `BGREWRITEAOF` est un outil essentiel pour maintenir la taille du fichier AOF sous contrôle. Elle lance une réécriture en arrière-plan, générant un nouveau fichier compacté sans interrompre le service. Cette opération est particulièrement utile dans les environnements à forte charge où la taille du fichier AOF peut croître rapidement.

Un autre aspect avancé est la gestion du multi-part AOF introduit dans Redis 7.0. Cette fonctionnalité permet de découper le fichier AOF en plusieurs segments, facilitant la réécriture incrémentale et la récupération rapide. Par exemple, lors d’une réécriture, seul un segment est réécrit, tandis que les autres restent inchangés, ce qui réduit la charge I/O et la latence.

Exemple de commandes courantes liées à l’AOF :

```bash
CONFIG SET appendonly yes
CONFIG SET appendfsync everysec
BGREWRITEAOF
```

Ces commandes activent la persistance AOF, définissent la fréquence fsync et déclenchent une réécriture manuelle.

### 6. Real-world examples & Production recommendations

Dans un contexte de production, la configuration recommandée pour l’AOF est généralement `appendfsync everysec`. Ce réglage offre un équilibre entre la sécurité des données et la performance. Il limite la perte potentielle à une seconde de données en cas de crash, ce qui est acceptable pour la majorité des applications.

L’utilisation régulière de `BGREWRITEAOF` est conseillée pour éviter une croissance excessive du fichier AOF, qui pourrait ralentir le redémarrage du serveur et augmenter la consommation disque. Redis déclenche automatiquement cette réécriture lorsque le fichier AOF dépasse un certain seuil de croissance par rapport à sa taille initiale.

Le multi-part AOF, bien que récent, est particulièrement adapté aux environnements à très grande échelle ou à forte volumétrie d’écriture. Il permet de réduire les temps d’arrêt et d’améliorer la résilience en cas de panne.

Il est également recommandé de surveiller la mémoire utilisée par le buffer AOF et les processus forkés, afin d’éviter des pics de consommation pouvant entraîner des OOM (Out Of Memory). L’utilisation de systèmes de fichiers performants et de disques SSD est un facteur clé pour optimiser les performances fsync.

Enfin, la sécurité des fichiers AOF doit être prise en compte. Les fichiers AOF contiennent toutes les commandes modifiant la base, ce qui peut inclure des données sensibles. Il est donc conseillé de restreindre les permissions d’accès et d’envisager des mécanismes de chiffrement ou de stockage sécurisé.

### 7. Performance, Reliability, Scalability, and Security considerations

La persistance AOF est conçue pour maximiser la fiabilité des données tout en minimisant l’impact sur la performance. Le choix du mode `appendfsync` est crucial : `always` garantit une durabilité maximale mais peut dégrader la latence, tandis que `no` privilégie la performance au détriment de la sécurité des données. Le mode `everysec` est généralement le meilleur compromis.

La réécriture AOF via `BGREWRITEAOF` est un processus coûteux en ressources, notamment en mémoire et CPU, en raison du fork et du copy-on-write. Il est donc important de planifier ces opérations en fonction de la charge et des ressources disponibles.

Le multi-part AOF améliore la scalabilité en permettant une gestion plus modulaire des fichiers de journalisation. Cette architecture réduit les risques liés à la corruption d’un fichier unique et facilite la récupération.

En termes de sécurité, la nature textuelle des fichiers AOF expose potentiellement les données à des risques d’accès non autorisé. Il est donc impératif de mettre en place des contrôles d’accès stricts et, si nécessaire, des solutions de chiffrement au niveau du système de fichiers ou via des outils tiers.

### 8. Official references & Citations

[1] Redis Documentation - Append Only File: https://redis.io/docs/manual/persistence/#append-only-file-aof  
[2] Redis GitHub Repository - Source code and issues: https://github.com/redis/redis  
[3] Redis 7.0 Release Notes - Multi-part AOF: https://raw.githubusercontent.com/redis/redis/7.0/00-RELEASENOTES  
[4] Redis Blog - Understanding AOF Persistence: https://redis.com/blog/redis-persistence-explained/  
[5] Redis Configuration Reference - appendfsync: https://redis.io/docs/manual/config/#appendfsync  

---

# References

1. Redis Documentation - Append Only File: https://redis.io/docs/manual/persistence/#append-only-file-aof  
2. Redis GitHub Repository - Source code and issues: https://github.com/redis/redis  
3. Redis 7.0 Release Notes - Multi-part AOF: https://raw.githubusercontent.com/redis/redis/7.0/00-RELEASENOTES  
4. Redis Blog - Understanding AOF Persistence: https://redis.com/blog/redis-persistence-explained/  
5. Redis Configuration Reference - appendfsync: https://redis.io/docs/manual/config/#appendfsync