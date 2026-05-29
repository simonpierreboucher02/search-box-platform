# SQLite
## Production Deployment and Serverless SQLite

### Overview
L'utilisation de SQLite en production a connu une révolution majeure ces dernières années. Historiquement cantonné au stockage local et à l'embarqué, SQLite est désormais déployé à grande échelle sur des serveurs de production web et au sein d'architectures cloud modernes (serverless) [1] [2]. Grâce à des projets innovants qui étendent ses capacités de réplication, de mise en réseau et de stockage distribué, SQLite s'impose comme une alternative sérieuse et ultra-rapide aux SGBDR traditionnels pour de nombreuses applications web modernes [1] [2].

### Core Concepts and Terminology
* **Serverless SQLite (SQLite sans serveur)** : L'utilisation de SQLite dans des environnements de conteneurs éphémères ou de fonctions cloud (comme AWS Lambda ou Cloudflare Workers) où la base de données est stockée sur un support distribué.
* **Database Replication (Réplication de base de données)** : Le processus consistant à copier en temps réel les modifications d'une base de données SQLite vers plusieurs machines distantes pour assurer la haute disponibilité.
* **LiteFS / Litestream** : Des technologies open-source modernes conçues pour répliquer physiquement des fichiers de bases de données SQLite au niveau de la page ou du journal WAL vers des stockages objets (comme AWS S3) ou d'autres nœuds serveurs.
* **Turso / libSQL** : Une distribution forkée de SQLite conçue spécifiquement pour le cloud et le serverless, offrant un accès réseau ultra-rapide via des protocoles optimisés.

### Production Deployment Architectures for SQLite

#### 1. Le modèle classique "Single-Server" (Monolithe rapide)
Pour de nombreuses applications web, l'architecture la plus simple et la plus rapide consiste à déployer l'application web et la base de données SQLite sur un unique serveur virtuel (VPS) performant équipé d'un SSD NVMe.
* **Avantages** : Latence d'accès à la base de données quasi nulle (inférieure à 100 microsecondes, contre 1 à 5 millisecondes pour une base de données réseau comme PostgreSQL). L'application s'exécute à une vitesse spectaculaire.
* **Configuration requise** : Activez impérativement le mode WAL et configurez `PRAGMA synchronous = NORMAL;` pour maximiser le débit d'écriture [3].
* **Limitation** : Pas de haute disponibilité native (Single Point of Failure). Si le serveur tombe en panne, l'application est indisponible.

#### 2. Réplication en continu avec Litestream
**Litestream** est un outil open-source qui s'exécute sous forme de processus d'arrière-plan à côté de votre application [4].
* **Fonctionnement** : Litestream écoute en continu les modifications écrites dans le fichier WAL de SQLite et les réplique de manière incrémentielle et en temps réel (toutes les secondes) vers un stockage objet cloud (comme AWS S3, Cloudflare R2 ou Backblaze B2) [4].
* **Reprise après sinistre** : Si votre serveur principal brûle ou est détruit, Litestream peut restaurer instantanément la base de données à partir de la dernière sauvegarde S3 avec une perte de données maximale d'une seconde, offrant une solution de reprise après sinistre (RPO d'une seconde) extrêmement économique et simple à administrer [4].

#### 3. Haute disponibilité distribuée avec LiteFS
**LiteFS** est un système de fichiers virtuel (FUSE) conçu spécifiquement pour SQLite [5].
* **Fonctionnement** : LiteFS intercepte les opérations d'écriture de SQLite au niveau de la page et réplique automatiquement ces modifications vers d'autres nœuds serveurs distants via un protocole de consensus (Raft) [5].
* **Avantage** : Vous pouvez déployer votre application web dans plusieurs régions du monde (par exemple, à Paris, New York et Tokyo). Le nœud principal (Primary) gère les écritures, tandis que les nœuds secondaires (Replicas) locaux répondent instantanément aux requêtes de lecture, offrant une latence de lecture ultra-faible à l'échelle mondiale [5].

### SQLite in Serverless and Edge Environments
Le déploiement de SQLite dans des environnements éphémères (fonctions Serverless ou Edge) présente un défi : ces environnements détruisent et recréent les conteneurs fréquemment, ce qui brise le modèle de stockage persistant local de SQLite.
* **La Solution Cloudflare Workers (D1)** : Cloudflare propose **D1**, une base de données SQLite distribuée et gérée au niveau de l'Edge. Les requêtes SQL s'exécutent au plus près de l'utilisateur final avec des performances optimales.
* **La Solution Turso (libSQL)** : Turso utilise un fork open-source de SQLite nommé **libSQL**. Il permet d'interroger des bases de données SQLite hébergées dans le cloud via des connexions WebSocket ultra-rapides et légères adaptées aux fonctions serverless, tout en supportant la réplication locale sur disque pour les nœuds d'exécution persistants.

### Best Practices and Production Recommendations
* **Automatiser les sauvegardes physiques** : Même si vous utilisez Litestream, planifiez une tâche quotidienne de sauvegarde complète à l'aide de l'API de sauvegarde en ligne (`.backup` dans le CLI) pour disposer d'un point de restauration figé et testé [6].
* **Configurer les limites de taille** : En production, définissez une taille maximale pour votre fichier de base de données à l'aide de `PRAGMA max_page_count = N;` pour éviter qu'une boucle infinie d'écriture ou qu'une attaque par déni de service ne sature l'intégralité du disque dur de votre serveur de production.

### Common Mistakes
* **Tenter de monter un fichier SQLite sur un volume réseau partagé (EFS, NFS)** : Tenter de déployer SQLite dans un cluster Kubernetes ou ECS en stockant le fichier de base de données sur un volume réseau partagé comme AWS EFS ou NFS. Les performances d'écriture s'effondreront (multipliées par 100 ou 1000) en raison de la latence du réseau sur chaque appel de verrouillage physique, et vous risquez des corruptions de données massives. Utilisez Litestream ou LiteFS pour la réplication, et conservez le fichier SQLite physique sur un disque local rapide (SSD NVMe ou EBS gp3 localisé).

### References
[1] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[2] SQLite Home Page (Famous Users). https://sqlite.org/famous.html  
[3] Write-Ahead Logging. https://sqlite.org/wal.html  
[4] Litestream Project. https://litestream.io/  
[5] LiteFS Project. https://fly.io/docs/litefs/  
[6] Command Line Shell For SQLite. https://sqlite.org/cli.html
