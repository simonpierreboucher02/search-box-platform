# Redis
## 18. Key Expiration, TTL, and Lifecycle Management

### 1. Overview & Introduction historique/conceptuelle

Redis, en tant que base de données clé-valeur en mémoire, est largement utilisé pour le caching, la gestion de sessions, les files d'attente de messages et d'autres scénarios nécessitant un accès rapide aux données. Une fonctionnalité essentielle qui contribue à son efficacité et à sa gestion des ressources est la capacité de définir une **durée de vie (Time-To-Live - TTL)** pour les clés. Cette fonctionnalité permet aux développeurs de spécifier une période après laquelle une clé doit être automatiquement supprimée de la base de données. L'expiration des clés est fondamentale pour maintenir la fraîcheur des données, optimiser l'utilisation de la mémoire et simplifier la logique applicative en déléguant à Redis la tâche de nettoyage des données temporaires.

Historiquement, la gestion de la durée de vie des clés a évolué avec Redis pour s'adapter à des charges de travail de plus en plus complexes et à des volumes de données croissants. Initialement, les mécanismes étaient plus simples, mais avec les versions successives, Redis a introduit des algorithmes plus sophistiqués pour gérer l'expiration de manière efficace, même avec des millions de clés. Cette capacité à gérer le cycle de vie des données de manière automatique est cruciale pour les applications modernes qui nécessitent une haute performance et une gestion proactive de la mémoire.

### 2. Core Concepts & Terminology

La gestion de l'expiration des clés dans Redis repose sur plusieurs concepts fondamentaux et une terminologie spécifique :

*   **Clé Volatile :** Une clé à laquelle une durée de vie (TTL) a été associée. Elle est destinée à être supprimée automatiquement après l'expiration de son TTL.
*   **Clé Persistante :** Une clé sans durée de vie associée. Elle reste dans la base de données indéfiniment, à moins d'être explicitement supprimée par une commande `DEL` ou une politique d'éviction.
*   **Expiration Passive :** Ce mécanisme se déclenche lorsqu'un client tente d'accéder à une clé. Si la clé est expirée, Redis la supprime immédiatement et retourne `nil` [1]. C'est une méthode semi-paresseuse qui garantit qu'une clé expirée n'est jamais retournée à un client.
*   **Expiration Active :** Pour éviter que des clés expirées mais jamais accédées ne consomment de la mémoire indéfiniment, Redis exécute périodiquement un processus en arrière-plan pour échantillonner et supprimer les clés expirées [1].
*   **Time-To-Live (TTL) :** Le temps restant avant qu'une clé ne soit considérée comme expirée et supprimée. Il peut être exprimé en secondes ou en millisecondes.

| Terme | Description |
| :--- | :--- |
| **Volatile Key** | Clé avec un TTL défini, destinée à être supprimée automatiquement. |
| **Persistent Key** | Clé sans TTL, conservée indéfiniment sauf suppression explicite. |
| **Passive Expiration** | Suppression d'une clé expirée lors d'une tentative d'accès par un client. |
| **Active Expiration** | Processus périodique d'échantillonnage et de suppression des clés expirées en arrière-plan. |
| **TTL (Time-To-Live)** | Durée de vie restante d'une clé avant son expiration. |

### 3. Internal Mechanisms & Data Structure Internals

La gestion interne de l'expiration des clés dans Redis est un équilibre délicat entre la précision temporelle et l'efficacité de l'utilisation du processeur et de la mémoire. Redis maintient un dictionnaire séparé, souvent appelé `expires dict`, qui associe les clés volatiles à leur timestamp d'expiration (exprimé en millisecondes UNIX). Ce dictionnaire permet à Redis de vérifier rapidement si une clé a expiré sans avoir à parcourir l'ensemble de l'espace de clés.

**Mécanisme d'Expiration Passive :**
Lorsqu'une commande tente de lire ou de modifier une clé, Redis vérifie d'abord si la clé existe dans le dictionnaire `expires`. Si c'est le cas, il compare le timestamp d'expiration avec l'heure actuelle du système. Si l'heure actuelle est supérieure au timestamp d'expiration, la clé est considérée comme expirée. Redis la supprime alors de l'espace de clés principal et du dictionnaire `expires`, puis retourne `nil` (ou l'équivalent d'une clé inexistante) au client. Ce mécanisme garantit qu'aucune donnée périmée n'est jamais servie.

**Mécanisme d'Expiration Active :**
L'expiration passive seule n'est pas suffisante, car des clés expirées pourraient ne jamais être accédées, entraînant une fuite de mémoire. Pour pallier cela, Redis utilise un mécanisme d'expiration active. Historiquement, Redis utilisait un algorithme probabiliste qui s'exécutait périodiquement (par défaut 10 fois par seconde). Cet algorithme échantillonnait un petit nombre de clés (par exemple, 20) dans le dictionnaire `expires`. Il supprimait toutes les clés expirées trouvées dans cet échantillon. Si plus de 25 % des clés échantillonnées étaient expirées, le processus se répétait immédiatement [2]. Cette approche visait à maintenir le pourcentage de clés expirées en mémoire en dessous de 25 %, tout en limitant l'impact sur les performances du processeur.

Cependant, dans les versions plus récentes (à partir de Redis 6.0), l'algorithme d'expiration a été considérablement amélioré pour être plus efficace et moins dépendant de l'échantillonnage aléatoire. Les clés sont désormais organisées de manière plus structurée (souvent en utilisant un arbre radix ou des structures similaires) en fonction de leur temps d'expiration, ce qui permet à Redis de trouver et de supprimer les clés expirées beaucoup plus rapidement et avec une plus grande précision, réduisant ainsi les pics d'utilisation de la mémoire et du processeur [2].

### 4. Memory Behavior & Network Behavior

**Comportement en Mémoire :**
L'ajout d'un TTL à une clé implique une légère surcharge de mémoire, car Redis doit stocker le timestamp d'expiration dans le dictionnaire `expires`. Cependant, cette surcharge est généralement négligeable par rapport aux avantages de la libération automatique de la mémoire. Lorsque des clés expirent et sont supprimées (passivement ou activement), la mémoire qu'elles occupaient est libérée et peut être réutilisée par Redis pour de nouvelles données. Il est important de noter que la libération de la mémoire au niveau du système d'exploitation dépend de l'allocateur de mémoire utilisé par Redis (comme jemalloc) et peut ne pas être immédiate.

**Comportement Réseau :**
L'expiration des clés a également des implications sur le comportement réseau, en particulier dans les environnements répliqués (Master-Replica). Les réplicas ne gèrent pas l'expiration des clés de manière indépendante. Au lieu de cela, ils s'appuient sur le nœud maître pour leur indiquer quand une clé a expiré. Lorsqu'une clé expire sur le maître (soit passivement, soit activement), le maître synthétise une commande `DEL` et l'envoie à tous ses réplicas [1]. Cela garantit la cohérence des données entre le maître et les réplicas, mais génère un trafic réseau supplémentaire. Dans les cas où un grand nombre de clés expirent simultanément, cela peut entraîner un pic de trafic réseau et une charge accrue sur les réplicas.

### 5. Common Workflows & Advanced Techniques

L'utilisation de l'expiration des clés est au cœur de nombreux modèles de conception courants avec Redis.

**Commandes de Base :**
*   `EXPIRE key seconds` : Définit un TTL en secondes pour une clé [1].
*   `PEXPIRE key milliseconds` : Définit un TTL en millisecondes [1].
*   `EXPIREAT key timestamp` : Définit l'expiration à un timestamp UNIX spécifique (en secondes) [1].
*   `PEXPIREAT key milliseconds-timestamp` : Définit l'expiration à un timestamp UNIX spécifique (en millisecondes) [1].
*   `TTL key` : Retourne le temps restant à vivre en secondes (-1 si pas de TTL, -2 si la clé n'existe pas) [1].
*   `PTTL key` : Retourne le temps restant à vivre en millisecondes [1].
*   `PERSIST key` : Supprime le TTL d'une clé, la rendant persistante [1].

**Options Avancées (Redis 7+) :**
La commande `EXPIRE` prend désormais en charge des options conditionnelles :
*   `NX` : Définit l'expiration uniquement si la clé n'a pas d'expiration [1].
*   `XX` : Définit l'expiration uniquement si la clé a déjà une expiration [1].
*   `GT` : Définit l'expiration uniquement si la nouvelle expiration est supérieure à l'actuelle [1].
*   `LT` : Définit l'expiration uniquement si la nouvelle expiration est inférieure à l'actuelle [1].

**Cas d'Usage Courants :**

1.  **Mise en Cache Simple :** Stocker des résultats de requêtes de base de données coûteuses avec un TTL.
    ```redis
    SET user:1000:profile "{...json...}" EX 3600
    ```
2.  **Gestion de Sessions :** Stocker les données de session utilisateur avec un TTL qui est réinitialisé à chaque interaction (Sliding Window).
    ```redis
    SET session:xyz123 "{...data...}" EX 1800
    // À chaque accès :
    EXPIRE session:xyz123 1800
    ```
3.  **Limitation de Débit (Rate Limiting) :** Utiliser des clés avec un TTL court pour compter les requêtes dans une fenêtre de temps.
    ```redis
    INCR rate:limit:user:1000
    EXPIRE rate:limit:user:1000 60 NX
    ```

**Techniques Avancées :**

*   **Prévention du "Thundering Herd" (Cache Stampede) :** Lorsqu'une clé très demandée expire, de nombreux clients peuvent tenter de la recalculer simultanément, surchargeant la base de données sous-jacente. Une technique consiste à ajouter un "jitter" (une variation aléatoire) au TTL pour éviter que de nombreuses clés n'expirent exactement au même moment.
*   **Rafraîchissement Anticipé (Early Refresh) :** Vérifier le TTL restant lors de l'accès à une clé. S'il est inférieur à un certain seuil, déclencher un rafraîchissement asynchrone des données en arrière-plan tout en servant l'ancienne valeur, évitant ainsi les temps d'attente pour les clients.

### 6. Real-world Examples & Production Recommendations

Dans les environnements de production, une mauvaise gestion de l'expiration peut entraîner des problèmes de performances ou des pannes.

**Recommandations de Production :**

1.  **Éviter les Expirations Massives :** Si des millions de clés sont configurées pour expirer au même instant, le processus d'expiration active de Redis peut monopoliser le processeur, entraînant une latence accrue pour les autres commandes. Utilisez toujours un "jitter" aléatoire lors de la définition des TTL pour les grands ensembles de données.
2.  **Attention aux Commandes qui Suppriment le TTL :** Des commandes comme `SET` (sans l'option `KEEPTTL`), `GETSET` ou le remplacement d'une clé par `RENAME` suppriment le TTL existant, rendant la clé persistante [1]. Utilisez `SET key value KEEPTTL` (disponible depuis Redis 6.0) pour mettre à jour la valeur tout en conservant le TTL.
3.  **Surveillance :** Surveillez la métrique `expired_keys` via la commande `INFO stats` pour suivre le taux d'expiration. Une augmentation soudaine peut indiquer un problème ou un comportement attendu (comme la fin d'une campagne promotionnelle).
4.  **Notifications d'Espace de Clés (Keyspace Notifications) :** Redis peut publier des événements Pub/Sub lorsqu'une clé expire (`__keyevent@0__:expired`). Cela peut être utile pour déclencher des actions de nettoyage dans l'application, mais attention à l'impact sur les performances si le volume d'expirations est élevé.

### 7. Performance, Reliability, Scalability, and Security considerations

**Performance :**
L'expiration passive a un coût O(1) et n'impacte que la commande qui accède à la clé. L'expiration active est conçue pour être non bloquante et limiter son utilisation du processeur. Cependant, dans les versions antérieures à Redis 6.0, un grand nombre de clés expirant simultanément pouvait provoquer des pics de latence. Les améliorations récentes ont considérablement atténué ce problème, rendant l'expiration beaucoup plus performante et prévisible [2].

**Fiabilité et Scalabilité :**
Dans un cluster Redis, l'expiration est gérée localement par chaque nœud maître pour les clés qu'il héberge. La propagation des expirations sous forme de commandes `DEL` aux réplicas garantit la cohérence éventuelle. Cependant, il peut y avoir un léger délai entre l'expiration sur le maître et la suppression sur le réplica. Si un client lit depuis un réplica, il pourrait théoriquement obtenir une donnée expirée pendant ce court laps de temps, bien que Redis s'efforce de minimiser cette fenêtre.

**Sécurité :**
L'expiration des clés n'est pas un mécanisme de sécurité en soi, mais elle contribue à la sécurité en limitant la durée de vie des données sensibles (comme les jetons de session ou les codes de réinitialisation de mot de passe). Il est crucial de s'assurer que les TTL sont correctement configurés pour minimiser la fenêtre d'exposition de ces données.

### 8. References

[1] Redis Official Documentation: EXPIRE Command. Available at: https://redis.io/docs/latest/commands/expire/
[2] Pankaj Tanwar. "How redis expires keys? A dive into how TTL works internally in Redis." Available at: https://pankajtanwar.in/blog/how-redis-expires-keys-a-deep-dive-into-how-ttl-works-internally-in-redis