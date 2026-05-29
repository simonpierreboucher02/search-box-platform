# Shell
## Package Management Systems

La gestion des logiciels sous Unix s'effectue de manière centralisée grâce aux **systèmes de gestion de paquets**. Ces outils permettent de rechercher, d'installer, de mettre à jour et de supprimer des applications de manière sécurisée en téléchargeant des archives précompilées (paquets) depuis des dépôts officiels et vérifiés (repositories) [1].

### Le Concept de Paquet et de Dépendance

Un paquet est une archive (contenant les fichiers exécutables, les configurations et la documentation) accompagnée de métadonnées décrivant le programme et ses **dépendances** [1]. Les dépendances sont la liste des autres bibliothèques logicielles requises pour que le programme puisse s'exécuter correctement [1]. Le gestionnaire de paquets résout automatiquement cet arbre de dépendances pour installer tous les composants nécessaires [1].

### Comparaison des Systèmes de Paquets Principaux

Les distributions Unix se divisent en plusieurs familles majeures, chacune utilisant son propre format de paquet et ses propres outils d'administration [1] :

| Famille de Distribution | Format de Paquet | Outil Bas Niveau | Gestionnaire Haut Niveau |
| :--- | :---: | :--- | :--- |
| **Debian / Ubuntu** | `.deb` | `dpkg` [1] | `apt` (Advanced Package Tool) [1] |
| **RHEL / Rocky / Fedora** | `.rpm` | `rpm` | `dnf` (Dandified YUM) [1] |
| **Arch Linux** | `.pkg.tar.zst` | `pacman` | `pacman` [2] |
| **FreeBSD** | `.txz` | `pkg` | `pkg` (ou Ports pour compiler des sources) [1] |

### Équivalence des Commandes Courantes

Pour l'administrateur système travaillant dans des environnements hétérogènes, il est indispensable de savoir traduire les commandes de gestion d'un système à un autre [1] [2] :

| Opération Système | Commande sous Debian/Ubuntu (`apt`) | Commande sous RHEL/Rocky (`dnf`) |
| :--- | :--- | :--- |
| **Mettre à jour l'index des dépôts** | `sudo apt update` [1] | Effectué automatiquement lors des requêtes. |
| **Rechercher un paquet** | `apt search nginx` [1] | `dnf search nginx` |
| **Afficher les détails d'un paquet** | `apt show nginx` [1] | `dnf info nginx` |
| **Installer un paquet** | `sudo apt install nginx` [1] | `sudo dnf install nginx` |
| **Supprimer un paquet** | `sudo apt remove nginx` [1] | `sudo dnf remove nginx` |
| **Mettre à jour tous les logiciels** | `sudo apt upgrade` [1] | `sudo dnf upgrade` |

### Sécurité et Vérification des Paquets

Pour garantir l'intégrité des logiciels installés, les gestionnaires de paquets utilisent un système de signature cryptographique basé sur des paires de clés **GPG** [1]. Lors du téléchargement d'un paquet, l'outil vérifie sa signature par rapport aux clés publiques de confiance stockées localement (généralement dans `/usr/share/keyrings/` ou `/etc/pki/rpm-gpg/`). Si la signature ne correspond pas, l'installation est immédiatement bloquée pour empêcher l'exécution de code malveillant [1].

### Références
* [1] [Package Management Essentials: apt, yum, dnf, pkg - DigitalOcean](https://www.digitalocean.com/community/tutorials/package-management-basics-apt-yum-dnf-pkg)
* [2] [Linux Package Managers Compared - LinuxCommunity](https://linuxcommunity.io/t/linux-package-managers-compared-apt-dnf-pacman-and-zypper/5760)
