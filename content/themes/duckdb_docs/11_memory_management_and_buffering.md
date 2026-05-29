# DuckDB
## Memory Management and Buffering

La gestion de la mémoire est une composante essentielle pour tout moteur de traitement analytique performant. Dans le contexte du traitement de grands volumes de données, la mémoire agit comme une couche de cache ultra-rapide capable d'accélérer considérablement l'exécution des requêtes. Cependant, la mémoire étant une ressource finie et coûteuse, il est fréquent que les ensembles de données dépassent la capacité disponible. Une gestion efficace de la mémoire est donc critique pour un moteur de requêtes haute performance : elle doit être exploitée au maximum pour garantir la rapidité, tout en évitant une surconsommation qui pourrait entraîner des erreurs de dépassement de mémoire (Out-Of-Memory) ou l'intervention fatale de l'OOM killer du système d'exploitation [1].

DuckDB a été conçu pour utiliser efficacement la mémoire disponible tout en évitant les pannes liées à son épuisement. Son architecture repose sur trois piliers fondamentaux : un moteur d'exécution en flux (streaming execution), un mécanisme de déversement sur disque des résultats intermédiaires (intermediate spilling), et un gestionnaire de tampons (buffer manager) innovant [1].

### Core concepts

Les concepts fondamentaux de la gestion de la mémoire dans DuckDB s'articulent autour de la nécessité de traiter des volumes de données potentiellement plus grands que la mémoire vive (RAM) disponible, une capacité souvent appelée traitement *out-of-core*.

**Streaming Execution** : Le moteur d'exécution de DuckDB traite les requêtes en flux. Les sources de données, qu'il s'agisse de tables internes, de fichiers CSV ou Parquet, ne sont jamais entièrement matérialisées en mémoire. Au lieu de cela, les données sont lues et traitées par petits blocs (chunks). Cette approche permet à de petites quantités de données de traverser le système sans nécessiter le chargement complet des ensembles de données en mémoire [1].

**Intermediate Spilling** : Lorsque l'exécution en flux ne suffit pas, notamment lors d'opérations complexes générant des résultats intermédiaires volumineux (comme des jointures massives ou des tris), DuckDB est capable de déverser temporairement ces données sur le disque. Cela libère de l'espace en mémoire et permet le calcul de requêtes complexes qui, autrement, dépasseraient la mémoire disponible [1].

**Buffer Manager** : Le gestionnaire de tampons de DuckDB est responsable de la mise en cache des pages provenant du stockage persistant de la base de données. Il maintient autant de pages que possible en mémoire sans dépasser les limites prédéfinies, optimisant ainsi les accès répétés aux mêmes données [1].

### Terminology

Pour bien comprendre l'architecture de DuckDB, il est crucial de définir précisément les termes techniques employés dans son modèle de gestion de la mémoire.

| Terme | Définition |
|---|---|
| **Buffer Manager** | Composant du système de base de données responsable de la gestion de la mémoire allouée aux pages de données, décidant quelles pages conserver en mémoire et lesquelles évincer vers le disque [2]. |
| **Buffer Pool** | Zone de la mémoire vive réservée par le gestionnaire de tampons pour stocker les pages de données lues depuis le disque [2]. |
| **Spilling** | Processus consistant à écrire temporairement des données intermédiaires de la mémoire vers le disque lorsque la mémoire vive est saturée [1]. |
| **Out-of-core** | Capacité d'un système à traiter des ensembles de données plus grands que la mémoire principale disponible, en utilisant le stockage secondaire (disque) comme extension de la mémoire [1]. |
| **Morsel** | Unité de travail dans le modèle de parallélisme de DuckDB, représentant un bloc d'environ 100 000 lignes de données assigné à un thread pour traitement [2]. |
| **OOM (Out-Of-Memory)** | État d'erreur survenant lorsqu'un système ou un processus ne dispose plus de mémoire vive suffisante pour allouer de nouvelles structures de données [1]. |

### Internal architecture

L'architecture interne de la gestion de la mémoire de DuckDB se distingue nettement des systèmes de bases de données traditionnels. Dans la plupart des systèmes, les données persistantes sont stockées sur des pages de taille fixe, gérées par un gestionnaire de tampons qui réserve une portion spécifique de la mémoire (le *buffer pool*). Le reste de la mémoire est alloué aux données temporaires, comme les tables de hachage pour les agrégations, gérées séparément par les opérateurs de requêtes [2].

DuckDB adopte une approche unifiée. Son gestionnaire de tampons n'est pas traditionnel : il gère **toute** la mémoire, qu'il s'agisse de données persistantes ou temporaires. La majorité de ces données est stockée sur des pages de taille fixe. Cette conception permet à DuckDB de ne pas réserver une portion fixe de mémoire pour un *buffer pool*. Ainsi, le système peut utiliser toute la mémoire pour les données persistantes si nécessaire, ou évincer ces données pour faire place à une grande table de hachage lors d'une agrégation massive [2].

> "Because DuckDB’s buffer manager manages all memory, both persistent and temporary data, it is much better at choosing when to write temporary data to storage than operators like aggregation could ever be." [2]

Cette centralisation de la gestion de la mémoire évite aux opérateurs individuels de devoir implémenter leurs propres logiques de lecture et d'écriture de fichiers temporaires. Cependant, la gestion des données temporaires pose deux défis majeurs : la fragmentation de la mémoire et les références invalides (pointeurs) [2].

Pour éviter la fragmentation, DuckDB utilise des tailles fixes pour presque toutes ses allocations. Les allocations à courte durée de vie sont gérées par *jemalloc*, qui catégorise les allocations par classes de taille et maintient des arènes séparées, évitant ainsi la fragmentation avec les pages de taille fixe [2].

Concernant les références invalides, les données temporaires contiennent souvent des pointeurs (par exemple, pour les chaînes de caractères de plus de 12 caractères). Si une page contenant ces chaînes est déversée sur le disque puis rechargée, elle se retrouvera probablement à une adresse mémoire différente, invalidant les pointeurs. Au lieu d'utiliser une sérialisation coûteuse, DuckDB a créé une disposition de page spécialisée orientée ligne (row-major) qui utilise les anciens pointeurs invalidés pour recalculer de nouveaux pointeurs valides après le rechargement des données en mémoire [2].

### Query execution behavior

Le comportement de DuckDB lors de l'exécution des requêtes est fondamentalement basé sur le *streaming execution*. Les données sont lues et traitées par blocs (chunks), ce qui permet de calculer des résultats de manière incrémentale. Par exemple, lors d'une agrégation simple, DuckDB lit un fichier CSV par morceaux et met à jour l'agrégation en continu. Ce processus se déroule en parallèle, chaque thread exécutant son propre flux de données, et les résultats sont combinés à la fin [1].

Ce modèle est suffisant pour traiter des données plus grandes que la mémoire dans des cas simples, tels que les agrégations avec peu de groupes uniques, la conversion de formats (CSV vers Parquet), ou le calcul d'un Top-N [1].

Cependant, lorsque les résultats intermédiaires dépassent la mémoire disponible (par exemple, une agrégation avec des millions de groupes uniques, un tri massif, ou une jointure complexe), le moteur d'exécution s'appuie sur le *spilling*. Les données intermédiaires sont partiellement écrites sur le disque dans un répertoire temporaire. DuckDB minimise ce déversement adaptatif pour préserver les performances, ne l'activant que lorsque la limite de mémoire est atteinte [1].

### Storage behavior

Au niveau du stockage physique et de la mémoire, le gestionnaire de tampons de DuckDB met en cache les pages provenant de son propre stockage persistant. Conceptuellement, il fonctionne de manière similaire au déversement intermédiaire : les pages sont conservées en mémoire autant que possible et évincées lorsqu'il faut de l'espace pour d'autres structures de données [1].

Il existe deux différences principales entre le gestionnaire de tampons et les structures de données intermédiaires :
1. Les pages gérées par le gestionnaire de tampons existent déjà sur le disque. Lorsqu'elles sont évincées, elles n'ont pas besoin d'être écrites dans le répertoire temporaire ; elles peuvent simplement être relues depuis le fichier de stockage attaché lorsqu'elles sont à nouveau nécessaires [1].
2. Les intermédiaires de requêtes ont un cycle de vie naturel lié à la durée de la requête. En revanche, les pages du stockage persistant sont utiles d'une requête à l'autre et restent en cache jusqu'à la fermeture de la base de données ou jusqu'à ce que l'espace doive être libéré [1].

### Performance model

Le modèle de performance de DuckDB repose sur sa capacité à maximiser l'utilisation de la mémoire rapide tout en gérant gracieusement les débordements. L'architecture vectorisée et le traitement par lots (morsels) permettent une utilisation optimale des caches du processeur (CPU).

La performance du gestionnaire de tampons dépend fortement de la vitesse du support de stockage sous-jacent. Sur un disque NVMe très rapide, le gain de performance lié à la mise en cache est modéré, car la lecture est déjà rapide. En revanche, lorsque les données sont stockées sur un lecteur réseau ou lues via HTTP/S3, la mise en cache évite des requêtes réseau coûteuses, offrant une accélération spectaculaire [1].

De plus, l'approche de DuckDB pour l'agrégation externe (external aggregation) illustre ce modèle. En partitionnant les données au sein des tables de hachage locales aux threads et en évitant de redimensionner ces tables pendant la phase de pré-agrégation, DuckDB réduit les défauts de cache (cache misses) et maintient une faible empreinte mémoire. Les pages de données peuvent être déversées sur le disque par le gestionnaire de tampons de manière transparente [2].

### Common workflows

Un flux de travail classique impliquant la gestion de la mémoire consiste à configurer les limites de mémoire et les répertoires temporaires pour des charges de travail massives.

```sql
-- Définir la limite de mémoire à 10 Go
SET memory_limit = '10GB';

-- Définir le répertoire pour le déversement sur disque (spilling)
SET temp_directory = '/chemin/vers/disque_rapide/duckdb_tmp';

-- Limiter la taille maximale du répertoire temporaire
SET max_temp_directory_size = '100GB';

-- Exécuter une requête d'agrégation massive qui nécessitera probablement du spilling
SELECT 
    client_id, 
    COUNT(*), 
    SUM(montant)
FROM 'ventes_historiques_massives.parquet'
GROUP BY client_id;
```

En Python, la configuration peut se faire lors de la connexion :

```python
import duckdb

### Connexion avec configuration de la mémoire
con = duckdb.connect(database='ma_base.db', config={
    'memory_limit': '8GB',
    'temp_directory': '/tmp/duckdb_swap'
})

### Exécution d'une requête complexe
con.execute("""
    SELECT a.id, b.valeur
    FROM table_massive_a a
    JOIN table_massive_b b ON a.cle = b.cle
    ORDER BY b.valeur DESC
""")
```

### Best practices

1. **Dimensionnement de la mémoire** : Laissez DuckDB gérer la mémoire par défaut (80% de la RAM physique). Si vous exécutez d'autres applications gourmandes en mémoire sur la même machine, réduisez explicitement la limite via `SET memory_limit` pour éviter que l'OOM killer du système d'exploitation ne termine le processus DuckDB [1].
2. **Stockage temporaire rapide** : Configurez le `temp_directory` sur le disque le plus rapide disponible (idéalement un SSD NVMe) pour minimiser la pénalité de performance lors du déversement (spilling) des données intermédiaires [1].
3. **Surveillance** : Utilisez les fonctions intégrées comme `duckdb_memory()` pour profiler l'utilisation de la mémoire et comprendre quels composants (tables de base, tables de hachage, etc.) consomment les ressources [1].

### Common mistakes

- **Ignorer les limites du système** : Ne pas configurer de `memory_limit` sur une machine partagée peut conduire à l'épuisement de la mémoire système et au crash de l'application hôte (particulièrement critique en Python ou Node.js).
- **Stockage temporaire inadapté** : Laisser le répertoire temporaire par défaut sur un disque réseau lent ou un disque dur mécanique (HDD) dégradera considérablement les performances dès que le *spilling* sera activé.
- **Désactiver le spilling** : Forcer l'exécution entièrement en mémoire sur des ensembles de données massifs entraînera inévitablement des erreurs `OutOfMemoryException` [1].

### Advanced techniques

Pour les utilisateurs avancés, le profilage fin de la mémoire permet d'optimiser les requêtes. La fonction `duckdb_memory()` renvoie une vue détaillée de l'allocation :

```sql
SELECT tag, memory_usage_bytes, temporary_storage_bytes 
FROM duckdb_memory();
```

Cette requête permet de distinguer la mémoire utilisée par le gestionnaire de tampons (`BASE_TABLE`) de celle utilisée par les intermédiaires de requêtes (`HASH_TABLE`, `ORDER_BY`, etc.) [1]. De même, `duckdb_temporary_files()` permet d'inspecter le contenu actuel du répertoire temporaire pour évaluer le volume de données déversées [1].

### Real-world examples

Dans un contexte d'analyse de logs web, une entreprise peut avoir besoin de compter les requêtes par adresse IP sur des années d'historique. 

```sql
SELECT IPNetworkID, count(*)
FROM 'hits.csv'
GROUP BY IPNetworkID;
```

Avec des millions d'IP uniques, la table de hachage dépasse rapidement la mémoire d'un ordinateur portable standard. Grâce à l'agrégation externe (external aggregation) introduite dans DuckDB 0.9.0, le système partitionne les données, déverse les partitions excédentaires sur le SSD, et combine les résultats de manière transparente, permettant à la requête d'aboutir là où d'autres systèmes en mémoire planteraient [1] [2].

### Performance considerations

Le déversement sur disque (spilling) est une fonctionnalité de sauvegarde, pas une optimisation. Bien qu'il permette de traiter des données plus grandes que la mémoire, il introduit des opérations d'entrée/sortie (I/O) supplémentaires qui réduisent les performances. L'objectif doit toujours être de maximiser la mémoire disponible pour DuckDB afin de minimiser le recours au disque [1].

### Scalability considerations

La scalabilité verticale (scale-up) de DuckDB est excellente grâce à son modèle de parallélisme piloté par les données (Morsel-Driven Parallelism). Le gestionnaire de tampons unifié permet au système de s'adapter dynamiquement à la quantité de RAM disponible, de quelques mégaoctets sur un appareil embarqué à des téraoctets sur un serveur de calcul, sans nécessiter de reconfiguration complexe de *buffer pools* multiples [2].

### Reliability considerations

La gestion de la mémoire de DuckDB contribue à sa fiabilité en évitant les plantages brutaux. Lorsqu'une requête nécessite plus de mémoire que la limite autorisée et que le déversement sur disque n'est pas possible (espace disque insuffisant ou désactivé), DuckDB intercepte la situation et renvoie une erreur `OutOfMemoryException` propre, annulant la requête sans faire crasher le processus hôte [1].

### Production recommendations

Pour une mise en production robuste :
- Définissez toujours un `memory_limit` explicite adapté à l'environnement d'hébergement (conteneur Docker, instance cloud).
- Assurez-vous que le volume hébergeant le `temp_directory` dispose d'un espace libre suffisant (souvent plusieurs fois la taille des données brutes pour des requêtes complexes) et d'une bande passante I/O élevée.
- Surveillez l'utilisation du répertoire temporaire en production pour anticiper les besoins de mise à l'échelle matérielle.

### Official references

1. [1] Raasveldt, M. (2024). *Memory Management in DuckDB*. DuckDB Blog. https://duckdb.org/2024/07/09/memory-management.html
2. [2] Kuiper, L. (2024). *No Memory? No Problem. External Aggregation in DuckDB*. DuckDB Blog. https://duckdb.org/2024/03/29/external-aggregation.html