# Redis
## Installation and Environment Setup

L'installation et la configuration de l'environnement constituent la première étape critique pour déployer Redis de manière performante, sécurisée et évolutive. Bien que Redis soit réputé pour sa simplicité d'utilisation et sa rapidité de mise en œuvre, une configuration inadéquate de l'environnement hôte ou des paramètres internes peut gravement compromettre ses performances en production. Ce document détaille les procédures d'installation, les concepts fondamentaux liés à l'environnement, les mécanismes internes de gestion de la mémoire et du réseau, ainsi que les meilleures pratiques pour une configuration optimale.

### Overview & Introduction historique/conceptuelle

Historiquement, Redis a été conçu pour fonctionner principalement sur des systèmes POSIX, avec Linux comme plateforme de prédilection [1]. L'objectif initial de Salvatore Sanfilippo était de créer un magasin de données en mémoire extrêmement rapide, ce qui impliquait une forte dépendance aux appels système de bas niveau pour la gestion de la mémoire et les entrées/sorties asynchrones. Par conséquent, bien que Redis puisse être compilé et exécuté sur macOS ou via des solutions de compatibilité sur Windows (comme WSL2 ou des portages spécifiques), Linux reste le seul système d'exploitation recommandé pour les déploiements en production [1].

L'installation de Redis ne se limite pas à la simple compilation du code source ou à l'installation d'un paquet binaire. Elle englobe la préparation du système d'exploitation hôte, la configuration des limites de ressources (comme les descripteurs de fichiers et la mémoire), et l'ajustement des paramètres réseau pour garantir une communication fluide et sécurisée entre les clients et le serveur. Une compréhension approfondie de ces aspects est indispensable pour exploiter pleinement le potentiel de Redis.

### Core concepts & Terminology

Le tableau suivant récapitule les concepts et la terminologie essentiels liés à l'installation et à la configuration de l'environnement Redis :

| Concept / Terme | Description | Importance pour l'environnement |
| :--- | :--- | :--- |
| **redis-server** | Le processus principal du serveur Redis qui gère les données en mémoire, les connexions clients et la persistance. | C'est le cœur du système ; son exécution nécessite des privilèges appropriés et une configuration adéquate des ressources système. |
| **redis-cli** | L'interface en ligne de commande fournie avec Redis pour interagir avec le serveur. | Outil indispensable pour tester la connectivité, envoyer des commandes et diagnostiquer l'état du serveur. |
| **redis.conf** | Le fichier de configuration principal de Redis. | Il centralise tous les paramètres de fonctionnement, de la gestion de la mémoire aux politiques de sécurité et de persistance. |
| **maxmemory** | Directive de configuration définissant la limite maximale de mémoire que Redis est autorisé à utiliser pour stocker des données. | Crucial pour éviter que Redis ne consomme toute la mémoire du système hôte, ce qui pourrait déclencher le mécanisme OOM (Out Of Memory) killer du noyau Linux [2]. |
| **maxclients** | Directive définissant le nombre maximum de connexions clients simultanées autorisées. | Nécessite un ajustement correspondant de la limite des descripteurs de fichiers (file descriptors) au niveau du système d'exploitation [3]. |
| **bind** | Directive réseau spécifiant les interfaces réseau sur lesquelles Redis écoute les connexions entrantes. | Fondamental pour la sécurité ; par défaut, Redis n'écoute que sur l'interface de bouclage (localhost) pour prévenir les accès non autorisés [1]. |
| **daemonize** | Paramètre indiquant si Redis doit s'exécuter en arrière-plan (comme un démon) ou au premier plan. | Essentiel pour les déploiements en production où Redis est géré par un système d'initialisation comme systemd [1]. |

### Internal mechanisms & Data structure internals

Bien que l'installation elle-même ne manipule pas directement les structures de données internes, la configuration de l'environnement a un impact direct sur la manière dont Redis alloue et gère la mémoire pour ces structures. Redis utilise des structures de données hautement optimisées pour minimiser l'empreinte mémoire, et ces optimisations peuvent être ajustées via le fichier de configuration.

Redis emploie des encodages spéciaux pour les petits types de données agrégés afin d'économiser de la mémoire. Par exemple, les petits Hashes, Lists, Sets composés uniquement d'entiers, et Sorted Sets sont encodés de manière très efficace en mémoire, utilisant jusqu'à dix fois moins d'espace [2]. Historiquement, Redis utilisait des structures comme la `ziplist` pour ces petits agrégats. Une `ziplist` est une structure de données séquentielle compacte qui stocke les éléments de manière contiguë en mémoire, éliminant ainsi la surcharge des pointeurs [4]. Cependant, en raison de problèmes de performances lors de la modification d'éléments (nécessitant souvent la réallocation de toute la liste), Redis a introduit de nouvelles structures.

Depuis Redis 7.0, la structure `listpack` a remplacé la `ziplist` pour de nombreux cas d'usage [4]. Le `listpack` conserve les avantages de compacité de la `ziplist` tout en évitant les effets de cascade coûteux lors des mises à jour. Les paramètres de configuration tels que `hash-max-listpack-entries` et `hash-max-listpack-value` (ou leurs équivalents `ziplist` dans les versions antérieures) déterminent le seuil au-delà duquel Redis convertit ces structures compactes en structures plus classiques (comme des tables de hachage `dict` ou des `skiplist`), qui offrent un accès en temps constant O(1) mais consomment plus de mémoire [2].

Lors de l'installation et de la configuration, il est crucial de comprendre que la modification de ces seuils est un compromis entre l'utilisation du processeur et la consommation de mémoire. Augmenter ces limites permet d'économiser de la mémoire, mais augmente le temps de traitement pour les opérations de recherche et de modification, car les structures compactes nécessitent un parcours séquentiel [2].

### Memory behavior & Network behavior

Le comportement de Redis en matière de gestion de la mémoire et du réseau est intimement lié à la configuration de son environnement d'exécution.

#### Memory behavior

Redis alloue de la mémoire pour stocker les clés des utilisateurs jusqu'à la limite définie par la directive `maxmemory`. Cependant, la gestion de la mémoire par Redis et par le système d'exploitation sous-jacent présente des subtilités importantes. Redis ne restitue pas toujours immédiatement la mémoire libérée au système d'exploitation [2]. Ce comportement est inhérent à la plupart des implémentations de la fonction `malloc()`. Par exemple, si une instance Redis consomme 5 Go de données et que 2 Go sont supprimés, la taille du jeu de résidence (Resident Set Size - RSS), qui représente la mémoire physique réellement occupée par le processus, restera probablement proche de 5 Go [2]. L'allocateur de mémoire sous-jacent conserve cette mémoire pour la réutiliser lors de futures allocations.

Par conséquent, l'environnement doit être dimensionné en fonction de l'utilisation maximale de la mémoire (peak memory usage) [2]. De plus, sur les systèmes Linux, il est impératif de configurer le paramètre du noyau `vm.overcommit_memory` à la valeur `1`. Ce réglage indique au noyau d'autoriser les allocations de mémoire même si la mémoire physique semble insuffisante, ce qui est crucial pour le bon fonctionnement des opérations de sauvegarde en arrière-plan (BGSAVE) de Redis, qui s'appuient sur la sémantique Copy-On-Write (COW) lors de la création de processus enfants.

#### Network behavior

Au niveau du réseau, Redis utilise le multiplexage d'entrées/sorties non bloquantes pour gérer un grand nombre de connexions clients simultanées de manière efficace [3]. Lorsqu'une nouvelle connexion client est acceptée, le socket est placé en mode non bloquant et l'option `TCP_NODELAY` est activée pour minimiser la latence [3].

La directive `maxclients` définit le nombre maximum de connexions simultanées. Par défaut, cette valeur est de 10 000. Cependant, Redis vérifie la limite logicielle (soft limit) du système d'exploitation concernant le nombre maximum de descripteurs de fichiers ouverts. Si cette limite est inférieure à `maxclients` plus 32 (le nombre de descripteurs réservés par Redis pour son usage interne), Redis ajustera automatiquement sa capacité maximale pour correspondre à la limite du système d'exploitation [3]. Il est donc essentiel de configurer correctement les limites du système (via `ulimit` ou `sysctl`) lors de l'installation.

Redis gère également des tampons de sortie (output buffers) pour chaque client. Si un client ne lit pas les données assez rapidement, ces tampons peuvent croître et consommer une quantité excessive de mémoire. Redis implémente des limites strictes (hard limits) et souples (soft limits) pour ces tampons, configurables via la directive `client-output-buffer-limit`, afin de déconnecter les clients problématiques et de protéger la stabilité du serveur [3].

### Common workflows & Advanced techniques

L'installation de Redis peut être réalisée de plusieurs manières, selon les besoins de l'environnement (développement, test, production).

#### Installation à partir des sources (Recommandé pour Linux)

La méthode la plus courante et la plus recommandée pour les environnements de production sous Linux consiste à compiler Redis à partir de son code source. Cela garantit l'utilisation de la dernière version stable et permet une optimisation spécifique à l'architecture matérielle.

```bash
# Téléchargement et extraction du code source
wget https://download.redis.io/redis-stable.tar.gz
tar -xzvf redis-stable.tar.gz
cd redis-stable

# Compilation
make

# Installation des binaires dans /usr/local/bin
sudo make install
```

#### Configuration en tant que service (Daemon)

Pour une utilisation en production, Redis doit être configuré pour s'exécuter en tant que service d'arrière-plan, géré par le système d'initialisation (comme systemd ou init.d). Le code source de Redis inclut un script utilitaire pour faciliter cette configuration [1].

```bash
# Création des répertoires nécessaires
sudo mkdir /etc/redis
sudo mkdir /var/redis
sudo mkdir /var/redis/6379

# Copie du fichier de configuration modèle
sudo cp redis.conf /etc/redis/6379.conf

# Modification du fichier de configuration (exemples de paramètres clés)
# daemonize yes
# pidfile /var/run/redis_6379.pid
# port 6379
# dir /var/redis/6379
```

#### Utilisation de Docker (Idéal pour le développement)

Pour les environnements de développement ou les architectures basées sur les conteneurs, l'utilisation de l'image Docker officielle de Redis est une technique avancée et très répandue.

```bash
# Lancement d'une instance Redis via Docker
docker run --name my-redis -p 6379:6379 -d redis
```

### Real-world examples & Production recommendations

Dans un environnement de production réel, l'installation par défaut de Redis n'est pas suffisante. Plusieurs ajustements au niveau du système d'exploitation et de la configuration de Redis sont impératifs pour garantir la stabilité et les performances.

1.  **Désactivation du Transparent Huge Pages (THP) :** Le noyau Linux utilise une fonctionnalité appelée THP pour gérer la mémoire par blocs plus importants. Cependant, cette fonctionnalité interagit très mal avec le mécanisme Copy-On-Write utilisé par Redis lors des sauvegardes (RDB ou AOF), entraînant une latence importante et une surconsommation de mémoire. Il est fortement recommandé de désactiver THP au niveau du système d'exploitation.
2.  **Configuration du Swap :** Bien que Redis soit une base de données en mémoire, il est recommandé de configurer un espace d'échange (swap) sur le système hôte. Si Redis vient à manquer de mémoire physique, le système d'exploitation pourra utiliser le swap au lieu de tuer brutalement le processus Redis via l'OOM killer. Cependant, l'utilisation du swap dégradera considérablement les performances, il s'agit donc d'une mesure de sécurité de dernier recours.
3.  **Sécurisation de l'instance :** Par défaut, Redis n'exige aucune authentification et écoute sur toutes les interfaces réseau si la directive `bind` n'est pas configurée. En production, il est crucial de lier Redis uniquement aux interfaces réseau internes (par exemple, `bind 127.0.0.1 10.0.0.5`), de configurer un mot de passe robuste via la directive `requirepass`, et de s'assurer qu'un pare-feu bloque l'accès au port Redis (généralement 6379) depuis l'extérieur [1].

### Performance, Reliability, Scalability, and Security considerations

L'installation et la configuration initiale posent les fondations pour les performances, la fiabilité, l'évolutivité et la sécurité de Redis.

*   **Performance :** Les performances de Redis dépendent fortement de la configuration du réseau et de la mémoire. L'ajustement des limites de descripteurs de fichiers (`ulimit -n`) et la désactivation de THP sont des étapes critiques pour éviter les goulots d'étranglement. L'utilisation d'instances 32 bits peut être envisagée pour des ensembles de données stricts de moins de 4 Go, car les pointeurs plus petits réduisent considérablement l'empreinte mémoire [2].
*   **Reliability :** La fiabilité est assurée par une configuration correcte de la persistance (RDB et/ou AOF) et par la gestion adéquate de la mémoire (configuration de `maxmemory` et d'une politique d'éviction appropriée comme `allkeys-lru` ou `volatile-lru`) pour éviter les plantages dus à un manque de mémoire.
*   **Scalability :** Bien que l'installation initiale concerne souvent une instance unique, la configuration doit anticiper l'évolutivité. La préparation de l'environnement pour Redis Sentinel (pour la haute disponibilité) ou Redis Cluster (pour le partitionnement des données) nécessite une planification minutieuse des ports réseau ouverts et des interfaces d'écoute.
*   **Security :** La sécurité doit être intégrée dès l'installation. Une instance Redis exposée à Internet sans protection est extrêmement vulnérable [1]. L'utilisation de la directive `bind`, l'activation de l'authentification (`requirepass`), et potentiellement l'utilisation de tunnels SSL/TLS (comme spiped) pour chiffrer le trafic entre les clients et le serveur sont des mesures de sécurité fondamentales [1].

### References

[1] [Install Redis | Docs](https://redis.io/docs/latest/operate/oss_and_stack/install/archive/install-redis/)
[2] [Memory optimization | Docs](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/)
[3] [Redis client handling | Docs](https://redis.io/docs/latest/develop/reference/clients/)
[4] [Redis internal: Understand underlying data structures used in Redis](https://blog.hieunt.me/blog/redis-internal-understand-underlying-data-structures-used-in-redis)