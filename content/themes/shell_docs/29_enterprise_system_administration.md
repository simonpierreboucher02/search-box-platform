# Shell
## Enterprise System Administration

Dans les infrastructures d'entreprise, la gestion des serveurs Unix-like nécessite une rigueur et une standardisation accrues. L'administrateur système s'appuie sur le Shell pour configurer les services d'annuaire d'entreprise, auditer la sécurité du système et centraliser la gestion des identités et des accès [1].

### Gestion des Identités et des Accès (IAM)

En entreprise, les utilisateurs et les serveurs ne sont pas gérés de manière isolée. Ils sont généralement connectés à un service d'annuaire centralisé tel que **LDAP** ou **Active Directory** (via **SSSD** - System Security Services Daemon) [1].

Le Shell permet d'auditer et de vérifier les informations d'identité des utilisateurs actifs :

```bash
# Vérifier l'identité et l'appartenance aux groupes d'un utilisateur d'entreprise
id username
# Affiche l'UID, le GID principal et la liste de tous les groupes d'entreprise associés.
```

### Gestion des Privilèges et de l'Élévation (sudo)

La commande `sudo` (Superuser Do) permet d'accorder des privilèges d'administration sélectifs à des utilisateurs ordinaires sans divulguer le mot de passe de l'utilisateur root [1] [2].

La configuration de `sudo` est définie de manière extrêmement précise dans le fichier `/etc/sudoers` (qui doit être modifié exclusivement à l'aide de la commande sécurisée `visudo` pour valider la syntaxe avant sauvegarde) [2].

```ini
# Exemple de configuration d'entreprise dans /etc/sudoers
# Autoriser les membres du groupe "sysadmins" à exécuter toutes les commandes en tant que root
%sysadmins ALL=(ALL:ALL) ALL

# Autoriser les membres du groupe "webmasters" à redémarrer uniquement le service Nginx sans mot de passe
%webmasters ALL=(root) NOPASSWD: /usr/bin/systemctl restart nginx
```

### Gestion et Centralisation des Journaux Système (Logs)

L'auditabilité est une obligation légale et de sécurité majeure en entreprise. Toutes les actions effectuées sur le système doivent être enregistrées de manière centralisée [1] [2].

* **syslog / rsyslog** : Le service standard de gestion des logs Unix. Il peut être configuré pour envoyer immédiatement une copie de chaque ligne de log générée localement vers un serveur de stockage de logs centralisé sécurisé.
* **journald** : Le gestionnaire de logs moderne de `systemd` [2].

```bash
# Rechercher les tentatives de connexion SSH échouées dans les logs système
sudo journalctl -u ssh -S "1 day ago" | grep "Failed password"
```

### Références
* [1] [Package Management Essentials: apt, yum, dnf, pkg - DigitalOcean](https://www.digitalocean.com/community/tutorials/package-management-basics-apt-yum-dnf-pkg)
* [2] [Classic SysAdmin: Understanding Linux File Permissions - Linux Foundation](https://www.linuxfoundation.org/blog/blog/classic-sysadmin-understanding-linux-file-permissions)
