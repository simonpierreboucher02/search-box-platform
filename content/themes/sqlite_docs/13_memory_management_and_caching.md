# SQLite
## Memory Management and Caching

### Overview
SQLite intègre un sous-système de gestion de la mémoire et de mise en cache extrêmement sophistiqué, conçu pour minimiser les opérations d'E/S sur le disque dur, qui sont les opérations les plus lentes dans un système de base de données [1] [2]. Grâce à un cache de pages hautement configurable et à des mécanismes d'allocation de mémoire stricts, SQLite peut s'adapter aussi bien aux serveurs de production à haute performance qu'aux systèmes embarqués extrêmement contraints en ressources [1] [3].

### Core Concepts and Terminology
* **Page Cache (Cache de pages)** : L'espace mémoire réservé par SQLite pour conserver en RAM les pages de base de données fréquemment lues ou modifiées, évitant ainsi des accès disques répétitifs [1].
* **PCache (pcache.c / pcache1.c)** : Le module interne de SQLite qui implémente l'algorithme de remplacement de pages et l'allocation de la mémoire du cache [1].
* **Cache Spill (Débordement de cache)** : Le mécanisme par lequel SQLite écrit temporairement des pages modifiées du cache vers le disque avant la fin d'une transaction pour éviter de saturer la mémoire vive [4].
* **Memory-Mapped I/O (E/S projetées en mémoire)** : Une technique permettant à SQLite d'accéder directement au contenu du fichier de base de données via l'espace d'adressage virtuel du processus, contournant le cache de pages traditionnel pour les lectures [5].

### Memory Cache and Allocation Architecture

#### Le Cache de Pages (Page Cache)
Le cache de pages de SQLite fonctionne au niveau de la connexion à la base de données. Chaque connexion alloue son propre cache [1].
* **Taille du cache** : Par défaut, SQLite alloue un cache d'environ 2000 pages (soit environ $8\text{ Mo}$ pour des pages de 4096 octets) [4]. Cette valeur peut être interrogée ou modifiée dynamiquement à l'aide de la commande `PRAGMA cache_size` [4].
* **Algorithme de remplacement** : SQLite utilise par défaut une variante de l'algorithme LRU (Least Recently Used) pour décider quelles pages décharger du cache lorsque celui-ci est plein.
* **Partage de cache (Shared Cache Mode)** : SQLite propose un mode de cache partagé (`sqlite3_enable_shared_cache(1)`) qui permet à plusieurs connexions au sein d'un même thread de partager le même cache de pages et de schémas, réduisant drastiquement l'empreinte mémoire dans les architectures multithreads [6].

#### Memory-Mapped I/O (MMAP)
Depuis la version 3.7.17, SQLite supporte les E/S projetées en mémoire [5].
* Lorsque MMAP est activé (via `PRAGMA mmap_size = N;`), SQLite utilise l'appel système `mmap()` (sous Unix) ou `CreateFileMapping()` (sous Windows) pour projeter tout ou partie du fichier de base de données directement dans l'espace d'adressage virtuel de l'application [5].
* **Avantage** : Pour les opérations de lecture, SQLite accède directement aux données via des pointeurs de mémoire, évitant ainsi de copier les pages du cache du système d'exploitation vers le cache de pages de SQLite [5]. Les performances de lecture sur les grands fichiers de bases de données sont considérablement accrues.
* **Sécurité** : Si MMAP est activé et qu'un autre processus corrompt le fichier sur le disque ou si le disque subit une défaillance d'E/S, l'application peut recevoir un signal de violation d'accès (`SIGSEGV` ou `SIGBUS`) et planter brutalement [5].

### Best Practices and Performance Tuning
* **Ajuster la taille du cache en production** : Pour les applications manipulant des bases de données de taille moyenne (quelques centaines de mégaoctets), augmentez la taille du cache pour qu'elle puisse contenir l'intégralité de la base de données en RAM (par exemple, `PRAGMA cache_size = -64000;` alloue exactement $64\text{ Mo}$ de cache) [4]. Les recherches et les jointures s'exécuteront alors presque instantanément à la vitesse de la mémoire vive.
* **Activer intelligemment MMAP** : Pour les applications de lecture intensive (comme les serveurs de contenu ou les applications d'analyse), activez MMAP en définissant une taille limite appropriée, par exemple `PRAGMA mmap_size = 268435456;` (soit $256\text{ Mo}$) [5]. Assurez-vous de gérer les signaux système si vous évoluez dans un environnement instable.
* **Contrôler le débordement de cache (Cache Spill)** : Si vous effectuez de très grandes transactions d'écriture, SQLite peut manquer de mémoire et vider les pages modifiées sur le disque avant le commit (`cache spill`) [4]. Vous pouvez désactiver ce comportement à l'aide de `PRAGMA cache_spill = OFF;` pour forcer SQLite à conserver toutes les modifications en mémoire jusqu'au commit final, ce qui accélère la transaction mais augmente l'empreinte mémoire [4].

### Common Mistakes
* **Allouer un cache trop grand sur des systèmes contraints** : Définir une valeur de `cache_size` excessive sur un appareil mobile ou un système embarqué, provoquant l'arrêt brutal de l'application par le tueur de processus de l'OS (OOM Killer) pour consommation mémoire excessive.
* **Activer le cache partagé sans gérer les verrous de table** : Utiliser le mode de cache partagé dans une application multithread complexe sans comprendre que ce mode modifie le comportement des verrous (les verrous s'appliquent alors au niveau des tables et non plus du fichier, ce qui peut provoquer des erreurs `SQLITE_LOCKED` inattendues) [6].

### References
[1] Architecture of SQLite (Page Cache). https://sqlite.org/arch.html  
[2] Appropriate Uses For SQLite (Replacement for ad hoc files). https://sqlite.org/whentouse.html  
[3] Defense Against The Dark Arts (Memory limits). https://sqlite.org/security.html  
[4] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[5] Memory-Mapped I/O. https://sqlite.org/mmap.html  
[6] Shared Cache Mode. https://sqlite.org/sharedcache.html
