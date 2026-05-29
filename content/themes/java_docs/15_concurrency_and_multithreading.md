# Java
## Concurrency and Multithreading

### Overview
La programmation concurrente est au cœur du développement d'applications d'entreprise performantes et scalables. Java a été conçu dès l'origine pour supporter le multi-threading de manière native, intégrant la classe `Thread` et le mot-clé `synchronized` dès sa première version en 1995. Avec l'évolution du matériel multi-cœur et l'augmentation des exigences de débit, le modèle de concurrence de Java s'est enrichi de frameworks de haut niveau (comme l'API `java.util.concurrent` introduite en Java 5) et a récemment connu une révolution majeure avec l'introduction des **Virtual Threads** (threads virtuels) dans Java 21 [1].

### Core Concepts and Terminology
*   **Thread de Plateforme (Platform Thread) :** Un thread Java traditionnel qui est mappé de manière unitaire ($1:1$) sur un thread du système d'exploitation (OS). Il est coûteux à créer et possède une pile mémoire fixe importante (généralement 1 Mo) [2].
*   **Thread Virtuel (Virtual Thread) :** Un thread ultra-léger introduit dans Java 21 (Projet Loom) qui est géré par la JVM et mappé de manière $M:N$ sur un pool réduit de threads de plateforme. Il permet d'écrire du code synchrone hautement concurrent sans le surcoût mémoire des threads classiques [3].
*   **Condition de Concurrence (Race Condition) :** Anomalie survenant lorsque plusieurs threads accèdent et modifient une donnée partagée simultanément sans synchronisation adéquate, produisant un résultat final imprévisible.
*   **Verrouillage Mutuel (Deadlock) :** Situation de blocage où deux threads ou plus attendent indéfiniment que l'autre libère un verrou nécessaire [4].

### Structural Comparison: Platform Threads vs Virtual Threads
Le tableau suivant met en évidence la rupture technologique introduite par les threads virtuels dans Java 21.

| Caractéristique | Thread de Plateforme (Classique) | Thread Virtuel (Java 21+) |
| :--- | :--- | :--- |
| **Relation avec l'OS** | $1:1$ (Mappé sur un thread système) | $M:N$ (Plusieurs threads virtuels sur un thread système) |
| **Coût de création** | Élevé (nécessite un appel système) | Négligeable (allocation simple d'un objet Java) |
| **Empreinte mémoire** | Fixe et importante (~1 Mo pour la pile) | Dynamique et minuscule (de quelques octets à quelques Ko) |
| **Nombre d'instances max** | Limité par l'OS (généralement quelques milliers) | Pratiquement illimité (des millions d'instances possibles) |
| **Comportement sur E/S bloquante** | Bloque le thread système sous-jacent | Détache le thread virtuel du thread système pour exécuter un autre travail |
| **Gestion des pools** | Recommandée via `ExecutorService` | Déconseillée (créer un nouveau thread à la demande) |

### JVM Behavior: Thread Scheduling and the Java Memory Model (JMM)
La JVM orchestre l'exécution des threads en s'appuyant sur l'ordonnanceur du système d'exploitation pour les threads de plateforme.
*   **Le Modèle de Mémoire Java (JMM) :** Le JMM définit les règles d'interaction entre les caches locaux des processeurs et la mémoire principale. Pour des raisons de performance, les processeurs et la JVM peuvent réordonner les instructions ou stocker des variables dans des registres locaux propres à chaque cœur CPU.
*   **Le mot-clé `volatile` :** Déclarer une variable `volatile` garantit deux propriétés fondamentales :
    1.  **Visibilité immédiate :** Toute modification de la variable par un thread est immédiatement écrite dans la mémoire principale et visible par tous les autres threads, désactivant la mise en cache locale.
    2.  **Interdiction de réordonnancement (Happens-Before) :** Le compilateur et la JVM s'interdisent de réordonner les instructions de lecture/écriture autour de cette variable [5].

```
┌────────────────────────────────────────────────────────┐
│                  Java Memory Model (JMM)               │
│                                                        │
│  [Thread 1] ──> [Cache CPU 1] ──┐                      │
│                                 v                      │
│  [Thread 2] ──> [Cache CPU 2] ──┼──> [Mémoire Commune] │
│                                 ^                      │
│  [volatile] ────────────────────┘                      │
└────────────────────────────────────────────────────────┘
```

### Key Language Features: Creating and Managing Threads

#### Création de Threads de Plateforme (Classique)
```java
// Approche classique via Runnable
Thread thread = new Thread(() -> {
    System.out.println("Exécution dans un thread de plateforme : " + Thread.currentThread().getName());
});
thread.start();
```

#### Création de Threads Virtuels (Java 21)
Les threads virtuels s'utilisent de la même manière que les threads classiques, facilitant la migration du code existant [3].
```java
// Création et démarrage immédiat d'un thread virtuel
Thread threadVirtuel = Thread.startVirtualThread(() -> {
    System.out.println("Exécution dans un thread virtuel : " + Thread.currentThread().getName());
});

// Utilisation d'un ExecutorService dédié aux threads virtuels
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    executor.submit(() -> {
        // Tâche concurrente
    });
} // Fermeture automatique de l'executor et attente de la fin des tâches (try-with-resources)
```

### Common Mistakes
*   **Créer un Pool de Threads Virtuels :** Tenter de limiter le nombre de threads virtuels en utilisant un pool de threads classique (`ThreadPoolExecutor`). C'est un anti-pattern majeur. Les threads virtuels ne doivent pas être mutualisés car ils sont bon marché et conçus pour être jetables. Créer un thread virtuel par tâche à la demande.
*   **Oublier d'appeler start() :** Instancier un objet `Thread` et appeler sa méthode `run()` au lieu de `start()`. Appeler `run()` exécute le code de manière synchrone dans le thread courant, sans créer de nouveau flux d'exécution.
*   **Épinglage de Thread (Thread Pinning) avec les Threads Virtuels :** Si un thread virtuel exécute du code à l'intérieur d'un bloc `synchronized` ou appelle une méthode native (JNI), il s'**épingle** (*pin*) à son thread de plateforme porteur. Si une opération d'E/S bloquante survient pendant l'épinglage, le thread système est bloqué, annulant le bénéfice de performance des threads virtuels. Pour l'éviter, remplacer les blocs `synchronized` par des verrous de l'API concurrentielle comme `ReentrantLock` [3].

### Advanced Techniques: Structured Concurrency (Java 21 Preview)
La concurrence structurée vise à simplifier la programmation multi-thread en traitant des groupes de tâches concurrentes s'exécutant dans différents threads comme une seule et même unité de travail. Cela garantit que si une sous-tâche échoue, toutes les autres sous-tâches associées sont automatiquement annulées, évitant les fuites de threads orphelins [6].
```java
// Exemple conceptuel de Concurrency Structurée (JEP 453)
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    Subtask<String> utilisateur = scope.fork(() -> recupererUtilisateur());
    Subtask<Integer> solde = scope.fork(() -> recupererSolde());

    scope.join();           // Jointure des deux tâches concurrentes
    scope.throwIfFailed();  // Propage l'exception si l'une des tâches a échoué

    // Traitement sécurisé des résultats
    System.out.println(utilisateur.get() + " a un solde de " + solde.get());
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Pour les applications web de type "un thread par requête" (comme Spring Boot classique), la migration vers les threads virtuels permet d'augmenter drastiquement le débit de requêtes simultanées sans saturer la mémoire du serveur.
*   **Sécurité :** Lors de l'utilisation de variables locales de thread (`ThreadLocal`), être extrêmement vigilant avec les threads virtuels. Puisqu'on peut en créer des millions, l'utilisation de `ThreadLocal` volumineux peut rapidement saturer la mémoire. Préférer l'utilisation des **Scoped Values** (JEP 446 en Preview dans Java 21) conçues spécifiquement pour être légères et adaptées aux threads virtuels [7].

### Production Recommendations
*   Pour les applications d'entreprise s'exécutant sur Java 21, configurer vos serveurs d'applications (comme Tomcat ou Jetty intégrés dans Spring Boot 3.2+) pour utiliser le pool d'exécuteurs de threads virtuels.
*   Utiliser l'outil de diagnostic du JDK `jcmd` pour analyser l'état des threads virtuels et identifier les éventuels goulots d'étranglement liés à l'épinglage de threads.

### References
*   [1] [The Java Language Specification: Threads and Locks](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html)
*   [2] [Oracle Java SE 21 Tools Reference: java](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html)
*   [3] [JEP 444: Virtual Threads](https://openjdk.org/jeps/444)
*   [4] [Oracle Java Troubleshooting Guide: Troubleshooting Deadlocks](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshoot-deadlocks.html)
*   [5] [The Java Language Specification: Shared Variables / Volatile](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)
*   [6] [JEP 453: Structured Concurrency (Preview)](https://openjdk.org/jeps/453)
*   [7] [JEP 446: Scoped Values (Preview)](https://openjdk.org/jeps/446)
