# Java
## Networking and Distributed Communication

### Overview
Le développement d'applications d'entreprise modernes repose massivement sur la communication réseau et la distribution des systèmes. Java fournit un ensemble complet d'API pour concevoir des architectures réseau robustes, allant des sockets bas niveau (TCP/UDP) de l'API `java.net` historique jusqu'à l'API moderne `HttpClient` introduite de manière stable dans Java 11. De plus, l'avènement des threads virtuels dans Java 21 a profondément modifié la manière de concevoir des serveurs réseau hautement concurrents, en redonnant une pertinence majeure aux sockets synchrones et bloquants face aux architectures asynchrones complexes. Ce document détaille le fonctionnement de la pile réseau Java, compare les modèles d'exécution et présente l'utilisation du client HTTP moderne [1].

### Core Concepts and Terminology
*   **Socket :** Point de terminaison d'une communication bidirectionnelle entre deux programmes s'exécutant sur le réseau.
*   **TCP (Transmission Control Protocol) :** Protocole de transport orienté connexion, fiable et garantissant la livraison ordonnée des paquets de données.
*   **UDP (User Datagram Protocol) :** Protocole de transport sans connexion, rapide mais sans garantie de livraison ou d'ordre des paquets.
*   **HttpClient :** API moderne introduite dans Java 11 pour envoyer des requêtes HTTP/1.1 et HTTP/2 de manière synchrone ou asynchrone [2].
*   **Non-blocking I/O (NIO Selector) :** Mécanisme permettant à un seul thread de surveiller plusieurs canaux réseau (sockets) simultanément pour détecter les événements de lecture/écriture, popularisé par des frameworks comme Netty [3].

### Models of Network Execution
L'évolution de Java a vu coexister plusieurs modèles pour gérer les connexions réseau simultanées sur un serveur.

| Modèle d'Exécution | Complexité du Code | Consommation Mémoire | Scalabilité (Connexions Simultanées) | Cas d'Usage Idéal |
| :--- | :--- | :--- | :--- | :--- |
| **Thread-Per-Connection (Classique)** | Très faible | Très élevée (1 Mo par thread système) | Faible (limité à quelques milliers de connexions) | Applications intranet simples, serveurs à faible charge |
| **Non-blocking NIO (Selector / Netty)**| Très élevée | Faible | Très élevée (des dizaines de milliers) | Passerelles API, serveurs de chat, proxy de streaming |
| **Thread-Per-Connection (Virtual Threads - Java 21)** | **Très faible** | **Faible (quelques Ko par thread virtuel)** | **Maximale (des millions de connexions simultanées)** | **Microservices modernes, serveurs HTTP d'entreprise, REST APIs** [4] |

### JVM Behavior: Socket Block and Thread Scheduling
Dans le modèle classique d'E/S réseau, lorsqu'un thread appelle la méthode `socket.read()`, il est suspendu par le système d'exploitation si aucune donnée n'est disponible sur le buffer réseau. Ce blocage libère le processeur, mais le thread reste alloué en mémoire.

Avec l'introduction des **Virtual Threads** dans Java 21, ce comportement est transfiguré au niveau de la JVM [4] :
1.  **Interception du blocage :** Lorsqu'un thread virtuel appelle une opération réseau bloquante (comme `InputStream.read()`), la JVM intercepte l'appel sous le capot.
2.  **Détachement (Yielding) :** La JVM détache le thread virtuel de son thread système porteur (*carrier thread*). L'état d'exécution du thread virtuel est copié sur le tas (Heap).
3.  **Réallocation du thread porteur :** Le thread système porteur devient immédiatement libre pour exécuter d'autres threads virtuels actifs.
4.  **Réactivation sur événement :** Lorsque le système d'exploitation signale que des données sont disponibles sur la socket (via un mécanisme asynchrone comme `epoll` sous Linux), la JVM planifie à nouveau le thread virtuel pour qu'il reprenne son exécution sur un thread porteur disponible.
*Le développeur écrit ainsi du code synchrone et séquentiel extrêmement simple à déboguer, tout en bénéficiant de la scalabilité d'une architecture asynchrone non bloquante.*

### Key Language Features: Modern HttpClient (Java 11+)
L'API `HttpClient` remplace l'ancienne et problématique classe `HttpURLConnection`. Elle supporte nativement HTTP/2, le protocole WebSocket, la compression de données et les requêtes asynchrones [2].

#### Envoi d'une Requête HTTP Synchrone
```java
HttpClient client = HttpClient.newBuilder()
    .followRedirects(HttpClient.Redirect.NORMAL)
    .build();

HttpRequest requete = HttpRequest.newBuilder()
    .uri(URI.create("https://api.github.com/users/octocat"))
    .header("Accept", "application/json")
    .GET()
    .build();

try {
    HttpResponse<String> reponse = client.send(requete, HttpResponse.BodyHandlers.ofString());
    System.out.println("Code Statut : " + reponse.statusCode());
    System.out.println("Corps : " + reponse.body());
} catch (IOException | InterruptedException e) {
    logger.error("Échec de la requête HTTP", e);
}
```

#### Envoi d'une Requête HTTP Asynchrone (CompletableFuture)
```java
client.sendAsync(requete, HttpResponse.BodyHandlers.ofString())
      .thenApply(HttpResponse::body)
      .thenAccept(System.out::println)
      .join(); // Attente de la fin du traitement asynchrone
```

### Common Mistakes
*   **Ne pas configurer de Timeouts :** Envoyer des requêtes réseau ou ouvrir des sockets sans définir de délai d'attente (*timeout*). Par défaut, certaines opérations de connexion réseau en Java n'ont pas de timeout, ce qui peut bloquer indéfiniment un thread de l'application si le serveur distant ne répond pas, provoquant une panne en cascade. Toujours configurer explicitement les timeouts de connexion et de lecture.
```java
// Configuration recommandée avec timeout
HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(10)) // Timeout de connexion
    .build();

HttpRequest requete = HttpRequest.newBuilder()
    .uri(URI.create("https://api.entreprise.com/donnees"))
    .timeout(Duration.ofSeconds(5)) // Timeout de lecture de la requête
    .GET()
    .build();
```
*   **Créer une nouvelle instance de HttpClient à chaque requête :** Instancier un `HttpClient` pour chaque appel API. C'est une mauvaise pratique majeure. Un `HttpClient` maintient ses propres pools de connexions et de threads. Il doit être instancié une seule fois sous forme de singleton et réutilisé pour l'intégralité de l'application.

### Advanced Techniques: Virtual Thread-Based High-Concurrency Server
Grâce à Java 21, concevoir un serveur TCP capable de gérer des millions de connexions simultanées s'effectue en quelques lignes de code extrêmement simples, sans framework complexe [4].
```java
public class ServeurTCPConcurrent {
    public static void main(String[] args) throws IOException {
        try (ServerSocket serveur = new ServerSocket(8080)) {
            System.out.println("Serveur démarré sur le port 8080...");
            while (true) {
                Socket client = serveur.accept(); // Bloquant jusqu'à une connexion
                // Démarrage d'un thread virtuel dédié pour chaque client
                Thread.startVirtualThread(() -> gererConnexionClient(client));
            }
        }
    }

    private static void gererConnexionClient(Socket client) {
        try (client;
             BufferedReader lecteur = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter ecrivain = new PrintWriter(client.getOutputStream(), true)) {
            
            String ligne;
            while ((ligne = lecteur.readLine()) != null) {
                ecrivain.println("Écho : " + ligne);
            }
        } catch (IOException e) {
            System.err.println("Erreur client : " + e.getMessage());
        }
    }
}
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Utiliser HTTP/2 par défaut lors de la communication entre microservices pour bénéficier du multiplexage de requêtes sur une seule connexion TCP physique, réduisant le surcoût de négociation de connexion.
*   **Sécurité :** Ne jamais accepter de certificats SSL invalides ou auto-signés en production (éviter de configurer un `TrustManager` vide qui accepte tout). Toujours utiliser des protocoles sécurisés (HTTPS, TLS 1.3) et configurer correctement les suites de chiffrement autorisées.

### Production Recommendations
*   Utiliser l'API `HttpClient` moderne du JDK à la place de bibliothèques tierces obsolètes comme Apache HttpClient (3.x) ou `HttpURLConnection`.
*   Dans une architecture distribuée, encapsuler tous les appels réseau dans des mécanismes de résilience (comme des disjoncteurs / *circuit breakers* avec la bibliothèque Resilience4j) pour éviter que la défaillance d'un service distant ne provoque l'effondrement de l'ensemble du système.

### References
*   [1] [Oracle Java Tutorials: Custom Networking](https://docs.oracle.com/javase/tutorial/networking/index.html)
*   [2] [Java API Documentation: java.net.http.HttpClient](https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpClient.html)
*   [3] [Java API Documentation: java.nio.channels.Selector](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/channels/Selector.html)
*   [4] [JEP 444: Virtual Threads / Networking Internals](https://openjdk.org/jeps/444)
