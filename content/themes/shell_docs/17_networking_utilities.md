# Shell
## Networking Utilities

La connectivité réseau est un élément vital de l'infrastructure moderne. Les ingénieurs système et DevOps s'appuient sur une suite d'utilitaires en ligne de commande pour configurer les interfaces réseau, diagnostiquer les problèmes de routage, vérifier l'état des ports et interagir avec des services distants [1].

### Diagnostic de Connectivité de Base

* `ping` : Envoie des paquets ICMP Echo Request à un hôte distant pour vérifier si celui-ci est accessible et mesurer le temps de latence aller-retour [1].
* `traceroute` : Trace le chemin complet emprunté par les paquets réseau pour atteindre leur destination, affichant chaque routeur (saut / hop) intermédiaire. Très utile pour identifier où se situe une rupture de connectivité.

```bash
# Vérifier la connectivité vers un serveur DNS public
ping -c 4 8.8.8.8
```

### Analyse des Sockets et des Ports Actifs

L'utilitaire `ss` (Socket Statistics) a remplacé l'ancienne commande historique `netstat` dans les distributions Linux modernes [1] [2]. Il interroge directement le noyau pour obtenir des informations détaillées sur les connexions réseau actives et les ports en écoute [2].

```bash
# Lister tous les ports TCP en écoute (-l) avec leur numéro de port numérique (-n) et le PID associé (-p)
sudo ss -tlnp
```

Pour l'analyse de sécurité et la découverte de ports ouverts sur des machines distantes, l'outil de numérisation réseau `nmap` est la référence industrielle [1].

```bash
# Vérifier quels ports sont ouverts sur un hôte distant
nmap -F target-host.com
```

### Résolution DNS (Domain Name System)

L'utilitaire `dig` (Domain Information Groper) est l'outil privilégié pour interroger les serveurs de noms DNS et diagnostiquer les enregistrements de zone (A, MX, CNAME, TXT) [1].

```bash
# Récupérer l'adresse IP associée à un nom de domaine
dig +short google.com
```

### Transfert de Fichiers et Requêtes HTTP

Pour interagir avec des API web ou télécharger des fichiers directement depuis le Shell, deux utilitaires sont couramment utilisés [2] :

1. `curl` : Un outil extrêmement polyvalent pour transférer des données depuis ou vers un serveur en utilisant de nombreux protocoles (HTTP, HTTPS, FTP, SFTP) [1] [2]. Très utilisé pour tester des API REST.
2. `wget` : Principalement conçu pour le téléchargement de fichiers de manière non interactive et récursive.

```bash
# Envoyer une requête HTTP GET et afficher les en-têtes de réponse (-I)
curl -I https://api.github.com

# Télécharger un fichier en arrière-plan avec wget
wget -b https://example.com/large-dataset.zip
```

### Références
* [1] [Top 20 Linux Network Commands - Cherry Servers](https://www.cherryservers.com/blog/linux-network-commands)
* [2] [Linux Networking Commands Overview Study Guide - Quizlet](https://quizlet.com/study-guides/linux-networking-commands-overview-f17bffb6-b573-432a-b636-dd2b58710950)
