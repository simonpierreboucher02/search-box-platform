# Redis
## Architecture de Redis Cluster

### 1. Introduction et Vue d'Ensemble

Redis Cluster représente une implémentation distribuée de Redis, conçue pour adresser les limitations des déploiements mono-nœuds en matière de **scalabilité horizontale** et de **haute disponibilité**. Introduit pour la première fois avec Redis 3.0, il permet de répartir automatiquement les données sur plusieurs instances Redis, offrant ainsi une solution robuste pour les applications nécessitant de gérer de grands ensembles de données et un trafic élevé. L'objectif principal de Redis Cluster est de garantir que le système reste opérationnel et performant même en cas de défaillance de certains nœuds, tout en permettant une expansion facile de la capacité de stockage et de traitement.

Historiquement, les déploiements Redis autonomes, bien qu'extrêmement rapides, étaient limités par la capacité de mémoire et de CPU d'une seule machine. Pour surmonter ces contraintes, des solutions comme la réplication maître-esclave et Redis Sentinel ont été développées pour la haute disponibilité, mais elles ne résolvaient pas le problème de la scalabilité horizontale. Redis Cluster a été créé pour combler cette lacune, en introduisant un mécanisme de partitionnement automatique des données (sharding) et un système de failover intégré, permettant à Redis de fonctionner comme un système distribué cohérent.

### 2. Concepts Clés et Terminologie

Redis Cluster repose sur plusieurs concepts fondamentaux qui définissent son fonctionnement et sa robustesse :

*   **Slots de Hachage (Hash Slots)** : L'espace de clés de Redis Cluster est divisé en 16384 slots de hachage. Chaque clé est mappée à l'un de ces slots en utilisant un algorithme de hachage (CRC16). Cette distribution permet de répartir les données de manière uniforme entre les nœuds du cluster. Chaque nœud maître est responsable d'un sous-ensemble de ces slots.
*   **Nœuds (Nodes)** : Un cluster Redis est composé de plusieurs instances Redis, appelées nœuds. Chaque nœud peut agir soit comme **maître** (master), détenant un ensemble de slots de hachage et gérant les opérations de lecture/écriture pour ces slots, soit comme **réplique** (replica), qui est une copie exacte d'un nœud maître et est prête à prendre le relais en cas de défaillance de son maître.
*   **Bus de Cluster Redis (Redis Cluster Bus)** : C'est un canal de communication TCP binaire dédié que les nœuds utilisent pour échanger des informations sur l'état du cluster. Il est utilisé pour la détection de nœuds, la propagation des pings/pongs, la synchronisation de l'état du cluster, la gestion des failovers et la propagation des messages Pub/Sub.
*   **Redirection Client (-MOVED, -ASK)** : Les clients Redis Cluster ne sont pas tenus de connaître la topologie complète du cluster. Lorsqu'un client envoie une commande à un nœud pour une clé qui n'appartient pas aux slots gérés par ce nœud, le nœud répond avec une erreur de redirection (`-MOVED <slot> <ip>:<port>`). Le client doit alors rediriger sa requête vers le nœud correct. L'erreur `-ASK` est utilisée lors des migrations de slots pour indiquer qu'une clé spécifique est en cours de déplacement.
*   **Gossip Protocol** : Les nœuds du cluster utilisent un protocole de type 