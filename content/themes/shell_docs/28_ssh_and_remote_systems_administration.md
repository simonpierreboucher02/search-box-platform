# Shell
## SSH and Remote Systems Administration

Le protocole **SSH** (Secure Shell) est le standard de l'industrie pour l'administration sécurisée des systèmes Unix distants. Il fournit un canal de communication chiffré sur des réseaux non sécurisés, permettant aux administrateurs d'ouvrir des sessions de Shell interactives et d'exécuter des commandes à distance en toute sécurité [1].

### Le Mécanisme de Chiffrement et d'Authentification

SSH utilise une architecture client-serveur et s'appuie sur la cryptographie asymétrique pour authentifier les utilisateurs et chiffrer les données [1]. L'authentification par clé publique/privée est la méthode la plus sécurisée recommandée en production, éliminant l'usage de mots de passe vulnérables aux attaques par force brute [1] [2].

```
+--------------+                                      +--------------+
| Client Local | <==================================> | Serveur Distant|
|  [Clé Privée]|        [Canal Chiffré SSH]           |  [Clé Publique]|
+--------------+                                      +--------------+
```

### Bonnes Pratiques de Configuration du Serveur SSH

Le fichier de configuration principal du démon SSH sur le serveur distant est `/etc/ssh/sshd_config`. Pour sécuriser un serveur de production, plusieurs directives critiques doivent être configurées [2] :

```ini
# Désactiver l'authentification par mot de passe (force l'usage des clés SSH)
PasswordAuthentication no

# Désactiver la connexion directe de l'utilisateur root (force l'usage de sudo)
PermitRootLogin no

# Changer le port par défaut (limite le bruit des scans automatiques)
Port 2222

# Configurer le temps d'inactivité avant déconnexion automatique
ClientAliveInterval 300
ClientAliveCountMax 2
```

Après toute modification, le démon doit être redémarré : `sudo systemctl restart sshd`.

### Automatisation d'Exécution de Commandes à Distance

SSH permet d'exécuter des commandes ou des scripts complets sur un serveur distant de manière non interactive directement depuis le Shell local.

```bash
# Exécuter une commande simple à distance et récupérer le résultat localement
ssh -p 2222 ubuntu@remote-server.com "df -h"

# Passer un script local complet à exécuter sur la machine distante via la redirection d'entrée
ssh -p 2222 ubuntu@remote-server.com "bash -s" < local_script.sh
# Le script local 'local_script.sh' est lu et exécuté directement par le Shell distant [3].
```

### Gestion Sécurisée des Clés SSH (Key Management)

La sécurité d'une infrastructure dépend de la protection des clés privées des administrateurs. Plusieurs règles de gestion doivent être appliquées [1] [2] :
1. **Protéger les clés privées par une phrase secrète (passphrase)** : Si la clé privée est volée sur l'ordinateur de l'administrateur, elle reste inutilisable sans la phrase secrète [1].
2. **Utiliser un agent SSH (`ssh-agent`)** : Permet de déverrouiller la clé privée une seule fois au début de la journée en mémoire, évitant de saisir la phrase secrète à chaque connexion.
3. **Appliquer des permissions strictes sur les fichiers SSH** : Le client SSH refuse d'utiliser des clés dont les permissions sont trop permissives [2].

```bash
# Configurer les permissions minimales requises sur la machine locale
chmod 700 ~/.ssh
chmod 600 ~/.ssh/id_rsa # Clé privée : lecture/écriture propriétaire uniquement [2].
chmod 644 ~/.ssh/id_rsa.pub # Clé publique
```

### Références
* [1] [What is SSH Key Management? - SSH Communications](https://www.ssh.com/academy/iam/ssh-key-management)
* [2] [Why SSH Key Management Matters - Keyfactor](https://www.keyfactor.com/blog/why-ssh-key-management-matters-in-modern-security/)
* [3] [SSH Key Management Explained - StrongDM](https://www.strongdm.com/blog/ssh-key-management)
