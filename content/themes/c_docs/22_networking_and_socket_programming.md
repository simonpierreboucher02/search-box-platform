# C
## Networking and Socket Programming

La programmation réseau en C repose sur l'API des **sockets de Berkeley** (BSD Sockets), qui a été standardisée par POSIX. Cette API offre une interface unifiée pour faire communiquer des processus à travers un réseau local ou internet en s'appuyant sur les protocoles de la suite TCP/IP. Ce document détaille l'implémentation d'architectures réseau de type client-serveur robustes en C.

### Le Concept de Socket

Une **socket** est un point de terminaison d'une communication bidirectionnelle entre deux processus. Au niveau du système d'exploitation, une socket ouverte est représentée par un simple **descripteur de fichier** (un entier), ce qui permet d'utiliser les fonctions d'I/O standardisées (comme `read()` et `write()`) pour envoyer et recevoir des données sur le réseau.

#### Les Types de Sockets Principaux :
* **SOCK_STREAM** : Sockets basées sur le protocole **TCP**. Elles offrent une connexion fiable, orientée flux, garantissant que les données arrivent dans l'ordre, sans perte ni duplication.
* **SOCK_DGRAM** : Sockets basées sur le protocole **UDP**. Elles fonctionnent en mode non connecté. Les messages (datagrammes) sont envoyés individuellement, sans garantie de livraison ni d'ordre d'arrivée, mais avec une latence minimale.

---

### Architecture Client-Serveur en TCP

La mise en place d'une communication TCP nécessite des étapes distinctes pour le serveur (qui attend les connexions) et le client (qui initialise la connexion).

```
SERVEUR :                                 CLIENT :
┌──────────────┐
│  socket()    │
└──────┬───────┘
       ▼
┌──────────────┐
│   bind()     │
└──────┬───────┘
       ▼
┌──────────────┐
│  listen()    │
└──────┬───────┘
       ▼                                  ┌──────────────┐
┌──────────────┐                          │  socket()    │
│  accept()    │ <─── Connexion TCP ───── │──────────────│
└──────┬───────┘                          │  connect()   │
       ▼                                  └──────┬───────┘
┌──────────────┐                                 │
│ read/write() │ <─── Échange de Données ───────>│ read/write()
└──────┬───────┘                                 └──────┬───────┘
       ▼                                                ▼
┌──────────────┐                                 ┌──────────────┐
│  close()     │                                 │  close()     │
└──────────────┘                                 └──────────────┘
```

#### Implémentation d'un Serveur TCP Minimaliste en C

Le code ci-dessous montre la structure classique d'un serveur TCP écoutant sur le port 8080.

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <sys/socket.h>

#define PORT 8080
#define BACKLOG 5

int main(void) {
    int server_fd, client_fd;
    struct sockaddr_in address;
    socklen_t addr_len = sizeof(address);
    char buffer[1024] = {0};
    const char *response = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 12\r\n\r\nHello World!";

    // 1. Création de la socket IPv4 / TCP
    if ((server_fd = socket(AF_INET, SOCK_STREAM, 0)) < 0) {
        perror("Échec de création de la socket");
        exit(EXIT_FAILURE);
    }

    // Optionnel : Éviter l'erreur "Address already in use" lors du redémarrage du serveur
    int opt = 1;
    setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

    // 2. Configuration de l'adresse et liaison (bind)
    address.sin_family = AF_INET;
    address.sin_addr.s_addr = INADDR_ANY; // Écoute sur toutes les interfaces réseau
    address.sin_port = htons(PORT);       // Convertit le port au format réseau (Big-Endian)

    if (bind(server_fd, (struct sockaddr *)&address, sizeof(address)) < 0) {
        perror("Échec du bind");
        close(server_fd);
        exit(EXIT_FAILURE);
    }

    // 3. Mise en écoute (listen)
    if (listen(server_fd, BACKLOG) < 0) {
        perror("Échec du listen");
        close(server_fd);
        exit(EXIT_FAILURE);
    }

    printf("Serveur en écoute sur le port %d...\n", PORT);

    // 4. Acceptation d'une connexion entrante (bloquant)
    if ((client_fd = accept(server_fd, (struct sockaddr *)&address, &addr_len)) < 0) {
        perror("Échec de l'accept");
        close(server_fd);
        exit(EXIT_FAILURE);
    }

    // 5. Lecture des données envoyées par le client
    ssize_t bytes_read = read(client_fd, buffer, sizeof(buffer) - 1);
    if (bytes_read > 0) {
        printf("Requête reçue :\n%s\n", buffer);
    }

    // 6. Envoi de la réponse
    write(client_fd, response, strlen(response));

    // 7. Fermeture des sockets
    close(client_fd);
    close(server_fd);
    return 0;
}
```

---

### Gestion du Boutisme (Byte Ordering) : `htons`, `ntohs`

Comme vu dans le Document 4, les différentes architectures CPU n'utilisent pas le même boutisme (Endianness) pour stocker les entiers multi-octets.
* Les CPU x86/ARM utilisent généralement le format **Little-Endian**.
* Les protocoles réseau (comme IP et TCP) imposent l'utilisation du format **Big-Endian** (appelé *Network Byte Order*).

#### Fonctions de Conversion Obligatoires :
Pour garantir la portabilité, tout entier de plus de 8 bits (comme les ports ou les adresses IP) transmis sur le réseau doit être converti à l'aide des fonctions suivantes (définies dans `<arpa/inet.h>`) :
* `htons(val)` / `htonl(val)` : Host to Network Short / Long (convertit du format local vers le format réseau).
* `ntohs(val)` / `ntohl(val)` : Network to Host Short / Long (convertit du format réseau vers le format local).

---

### I/O Multi-plexées : `select`, `poll`, et `epoll`

Le serveur TCP minimaliste présenté ci-dessus est **monothread et bloquant**. Si un client se connecte et n'envoie aucune donnée, le serveur reste bloqué sur l'appel `read()` et ne peut accepter aucune autre connexion.

Pour concevoir des serveurs capables de gérer des dizaines de milliers de connexions simultanées, on utilise le mécanisme d'**I/O multiplexées**. Ce mécanisme permet à un seul thread de surveiller un grand nombre de descripteurs de sockets simultanément et d'être notifié uniquement lorsqu'une socket est prête pour une opération de lecture ou d'écriture.

#### Évolution des APIs de Multiplexage :

| API | Standard | Complexité Algorithmique | Limites et Performance |
| :--- | :--- | :--- | :--- |
| **`select`** | POSIX | $\mathcal{O}(N)$ | Limité historiquement à 1024 descripteurs de fichiers maximum. Nécessite de reconstruire la liste des descripteurs à chaque appel. |
| **`poll`** | POSIX | $\mathcal{O}(N)$ | Supprime la limite des 1024 descripteurs, mais reste inefficace pour un très grand nombre de connexions car le noyau doit parcourir la liste complète à chaque appel. |
| **`epoll`** | Spécifique Linux | $\mathcal{O}(1)$ | Conçu pour la haute performance. Le noyau maintient une liste active des descripteurs prêts, évitant tout parcours linéaire. C'est le fondement des serveurs modernes (Nginx, Node.js). |

### Références

1. [IEEE Std 1003.1-2017. "POSIX Sockets API". The Open Group.](https://pubs.opengroup.org/onlinepubs/9699919799/)
2. [Donahoo, Michael J., & Calvert, Kenneth L. (2009). "TCP/IP Sockets in C: Practical Guide for Programmers" (2nd ed.). Morgan Kaufmann.](https://www.elsevier.com/books/tcpip-sockets-in-c/donahoo/978-0-12-374540-8)
3. [Hall, Brian "Beej". (2023). "Beej's Guide to Network Programming".](https://beej.us/guide/bgnet/)
