# Java
## Synchronization, Locks, and Concurrent Collections

### Overview
Dans un environnement de programmation multi-thread, la coordination de l'accès aux ressources partagées est indispensable pour garantir l'intégrité des données et éviter les conditions de concurrence. Java propose un éventail complet de mécanismes de synchronisation, allant du mot-clé natif `synchronized` aux verrous explicites de l'API `java.util.concurrent.locks`. De plus, pour éviter les goulots d'étranglement de performance liés à la synchronisation globale, Java fournit des structures de données concurrentes hautement optimisées et non bloquantes. Ce document explore ces différents mécanismes et guide le choix des outils appropriés pour concevoir des systèmes concurrents à haute performance [1].

### Core Concepts and Terminology
*   **Moniteur (Monitor) :** Mécanisme de synchronisation interne associé à chaque objet Java. Un thread acquiert le moniteur d'un objet lorsqu'il entre dans un bloc `synchronized` sur cet objet [1].
*   **Verrou Explicite (Lock) :** Structure de l'API `java.util.concurrent` offrant un contrôle plus fin sur l'acquisition et la libération des verrous que le mot-clé `synchronized` [2].
*   **Opérations Atomiques :** Opérations s'exécutant de manière unitaire et indivisible, généralement implémentées au niveau matériel via des instructions processeur de type Compare-And-Swap (CAS) [3].
*   **Algorithmes Non Bloquants (Lock-Free) :** Algorithmes permettant à plusieurs threads d'accéder à une ressource partagée sans jamais bloquer l'exécution d'un thread, maximisant ainsi le débit global [4].

### Synchronization Mechanisms Comparison
Le tableau suivant compare les différents outils de synchronisation disponibles en Java.

| Mécanisme | Niveau de Contrôle | Performance (Forte Concurrence) | Caractéristiques Clés | Risques / Inconvénients |
| :--- | :--- | :--- | :--- | :--- |
| **`synchronized`** | Bas (géré par la JVM) | Excellente (optimisé par la JVM) | Simple à utiliser, réentrant, libération automatique du verrou. | Ne supporte pas le timeout d'attente, risque d'épinglage avec les threads virtuels [1]. |
| **`ReentrantLock`** | Élevé | Très élevée | Supporte le timeout d'attente, l'interruption, et l'acquisition équitable (*fairness*) [2]. | Nécessite une libération explicite dans un bloc `finally`. |
| **`ReentrantReadWriteLock`**| Élevé | Élevée (si bcp de lectures) | Sépare les verrous de lecture (partagés) et d'écriture (exclusifs) [2]. | Surcoût de gestion si le ratio écriture/lecture est élevé. |
| **`StampedLock`** | Très élevé | Maximale | Supporte les lectures optimistes (sans acquisition de verrou physique) [2]. | Non réentrant, complexe à programmer correctement. |
| **`AtomicVariables`** | Très élevé | Maximale (sur une seule variable) | Utilise des opérations CAS matérielles sans aucun verrou physique [3]. | Limité aux types simples (`int`, `long`, `boolean`, références d'objets). |

### JVM Behavior: Monitor Internals and Lock Optimization
La JVM HotSpot gère l'acquisition du mot-clé `synchronized` de manière extrêmement sophistiquée grâce à plusieurs niveaux d'optimisation dynamique des verrous au sein de l'en-tête de l'objet (*Mark Word*) :
1.  **Verrou Biaisé (Biased Locking) :** (Désactivé par défaut dans les versions récentes car obsolète sur le matériel moderne) La JVM "biaise" le verrou en faveur du premier thread qui l'acquiert, éliminant tout surcoût de synchronisation tant qu'aucun autre thread ne tente d'y accéder.
2.  **Verrou Léger (Lightweight Locking) :** Si un second thread tente d'acquérir le verrou de manière non conflictuelle, la JVM utilise des opérations CAS pour enregistrer l'état du verrou dans la pile du thread, évitant ainsi un appel système coûteux.
3.  **Verrou Gonflé (Heavyweight Locking) :** En cas de conflit réel et prolongé entre plusieurs threads, le verrou est "gonflé". La JVM fait alors appel aux moniteurs du système d'exploitation sous-jacent, suspendant (bloquant) les threads en attente [1].

### Key Language Features: Locks and Concurrent Collections

#### Utilisation de ReentrantLock
Contrairement à `synchronized`, un verrou explicite doit être libéré manuellement dans un bloc `finally` pour éviter de bloquer indéfiniment l'application en cas d'exception.
```java
private final ReentrantLock verrou = new ReentrantLock();

public void modifierDonnees() {
    verrou.lock(); // Acquisition du verrou
    try {
        // Section critique sécurisée
    } finally {
        verrou.unlock(); // Libération obligatoire garantie
    }
}
```

#### Collections Concurrentes du Package java.util.concurrent
Pour les applications multi-threads, bannir les collections synchronisées globales au profit de collections concurrentes hautement optimisées [4] :
*   **`ConcurrentHashMap` :** Utilise un hachage par segments et des opérations CAS pour permettre à plusieurs threads d'écrire simultanément dans des zones différentes de la map sans se bloquer mutuellement.
*   **`CopyOnWriteArrayList` :** Crée une nouvelle copie du tableau sous-jacent à chaque écriture. Elle est extrêmement rapide pour les scénarios où les lectures sont très fréquentes et les écritures très rares.
*   **`ConcurrentLinkedQueue` / `ArrayBlockingQueue` :** Files d'attente concurrentes idéales pour implémenter des modèles Producteur-Consommateur de manière non bloquante ou bloquante avec capacité limitée.

### Common Mistakes
*   **Oublier de libérer un ReentrantLock dans un bloc finally :** Si une exception survient dans la section critique avant l'appel à `unlock()`, le verrou reste définitivement acquis, provoquant un blocage généralisé de l'application.
*   **Utiliser synchronized avec des Threads Virtuels (Java 21) :** Comme vu dans le chapitre précédent, l'utilisation de `synchronized` bloque le thread système porteur (épinglage). Remplacer systématiquement `synchronized` par `ReentrantLock` dans le code fortement sollicité par des threads virtuels [5].
*   **Effectuer des opérations composites non atomiques sur des collections concurrentes :** Penser qu'une suite d'opérations individuelles sur une collection concurrente est atomique.
```java
// INCORRECT : Condition de concurrence possible entre le 'containsKey' et le 'put'
if (!mapConcurrente.containsKey(cle)) {
    mapConcurrente.put(cle, valeur);
}

// CORRECT : Utiliser les méthodes atomiques composites fournies par l'API
mapConcurrente.putIfAbsent(cle, valeur);
```

### Advanced Techniques: Optimistic Reading with StampedLock
`StampedLock` introduit en Java 8 offre une fonctionnalité unique de **lecture optimiste**. Le thread de lecture valide simplement un "tampon" (*stamp*) sans acquérir de verrou physique. Si aucune écriture n'est survenue pendant la lecture, les données sont valides sans aucun coût de synchronisation. Si une écriture est survenue, le thread bascule alors sur un verrou de lecture classique [2].
```java
private final StampedLock lock = new StampedLock();
private double x, y;

public double calculerDistance() {
    long stamp = lock.tryOptimisticRead(); // Lecture optimiste (pas de verrou)
    double localX = x;
    double localY = y;
    if (!lock.validate(stamp)) { // Validation du tampon
        stamp = lock.readLock(); // Échec : bascule sur un verrou de lecture classique
        try {
            localX = x;
            localY = y;
        } finally {
            lock.unlockRead(stamp);
        }
    }
    return Math.sqrt(localX * localX + localY * localY);
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Préférer l'utilisation des variables atomiques (comme `AtomicLong` ou `LongAdder`) pour les compteurs partagés. `LongAdder` est particulièrement recommandé sous forte concurrence car il utilise un tableau de cellules internes pour répartir les écritures et éviter la contention sur une seule adresse mémoire [3].
*   **Sécurité :** Lors de la conception d'API multi-threads, s'assurer que les objets immuables exposés ne contiennent aucune référence vers des collections internes mutables non sécurisées.

### Production Recommendations
*   Configurer des outils d'analyse statique de code pour détecter l'usage de blocs `synchronized` dans les projets utilisant Java 21 et les threads virtuels.
*   Privilégier systématiquement l'utilisation des collections concurrentes du package `java.util.concurrent` plutôt que d'écrire des mécanismes de synchronisation personnalisés complexes et sujets aux erreurs.

### References
*   [1] [The Java Language Specification: Threads and Locks / Monitors](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.1)
*   [2] [Java API Documentation: java.util.concurrent.locks Package](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/package-summary.html)
*   [3] [Java API Documentation: java.util.concurrent.atomic Package](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/package-summary.html)
*   [4] [Java API Documentation: java.util.concurrent Package](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html)
*   [5] [JEP 444: Virtual Threads / Pinning](https://openjdk.org/jeps/444)
