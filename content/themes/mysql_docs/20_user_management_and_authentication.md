# MySQL
## User Management and Authentication

### Overview
La gestion des utilisateurs et de l'authentification est le premier rempart de la sécurité d'une base de données MySQL [1]. MySQL 8.0 a introduit des améliorations majeures dans ce domaine, notamment avec l'adoption d'algorithmes de hachage de mots de passe de qualité cryptographique par défaut, l'intégration complète des rôles pour simplifier l'attribution des privilèges, et le support de politiques de sécurité modernes telles que l'expiration des mots de passe et la restriction des tentatives de connexion [1].

### Core Concepts and Terminology
*   **Compte utilisateur (User Account) :** Défini dans MySQL par la combinaison d'un nom d'utilisateur et d'un hôte de connexion (ex. `'app_user'@'10.0.0.5'`). Cette approche permet de restreindre l'accès d'un même utilisateur à des adresses IP ou des sous-réseaux spécifiques [1].
*   **Plugin d'authentification (Authentication Plugin) :** Le module logiciel chargé de valider les informations d'identification fournies par le client lors de la tentative de connexion [2].
*   **`caching_sha2_password` :** Le plugin d'authentification par défaut de MySQL 8.0, offrant un hachage SHA-256 ultra-sécurisé combiné à une mise en cache en mémoire des clés d'authentification pour des connexions rapides [2].
*   **`mysql_native_password` :** L'ancien plugin d'authentification par défaut (utilisé dans MySQL 5.7 et antérieur). Obsolète en raison de sa vulnérabilité aux attaques par dictionnaire et de l'utilisation d'un algorithme SHA-1 obsolète [3].

| Plugin d'Authentification | Algorithme de Hachage | Avantage Principal | Limite / Inconvénient |
| :--- | :--- | :--- | :--- |
| **`caching_sha2_password`** | SHA-256 | Sécurité cryptographique maximale, connexions rapides via cache [2]. | Nécessite un support TLS/SSL ou un échange de clés publiques [4]. |
| **`mysql_native_password`** | SHA-1 | Compatibilité universelle avec les anciens pilotes applicatifs. | Obsolète, vulnérable aux attaques de force brute modernes [3]. |
| **`authentication_ldap_simple`**| Externe (LDAP) | Centralisation de la gestion des identités d'entreprise. | Disponible uniquement dans MySQL Enterprise Edition. |

### Internal Architecture & Authentication Flow
Le processus d'authentification de MySQL 8.0 sous le plugin `caching_sha2_password` s'exécute selon un flux sécurisé :
1.  **Demande de connexion :** Le client initie une connexion réseau vers le port 3306.
2.  **Envoi du sel (Salt) :** Le serveur MySQL génère et envoie un sel aléatoire au client.
3.  **Hachage client :** Le client applique l'algorithme SHA-256 sur le mot de passe combiné au sel reçu, puis envoie le résultat au serveur.
4.  **Vérification par cache (Fast Path) :** Si les informations d'identification de cet utilisateur sont déjà présentes dans le cache d'authentification en mémoire vive du serveur, le serveur valide immédiatement la connexion [2].
5.  **Vérification complète (Complete Path) :** Si l'entrée n'est pas dans le cache, le serveur doit effectuer un échange de clés publiques sécurisé (exigeant une connexion TLS/SSL ou un fichier de clé RSA) pour valider le mot de passe hashé par rapport à la valeur stockée dans la table `mysql.user` [4].

```
[Client] -> (Connect) -> [MySQL Server]
[Client] <- (Random Salt) <- [MySQL Server]
[Client] -> (SHA-256 Hash of Password + Salt) -> [MySQL Server]
                                                    |
                                         (Check Auth Cache)
                                         /                \
                                  (Hit - Fast)       (Miss - Slow)
                                     /                        \
                            [Allow Access]          [TLS/RSA Exchange] -> [Allow Access]
```

### Common Workflows
*   **Workflow de création d'un compte utilisateur sécurisé avec politique d'expiration :**
    ```sql
    CREATE USER 'developer'@'192.168.1.%' 
        IDENTIFIED WITH caching_sha2_password BY 'SuperSecurePassword2026!'
        -- Forcer le changement de mot de passe tous les 90 jours
        PASSWORD EXPIRE INTERVAL 90 DAY
        -- Verrouiller le compte après 3 tentatives de connexion infructueuses
        FAILED_LOGIN_ATTEMPTS 3 PASSWORD_LOCK_TIME 1 DAY;
    ```

### Best Practices & Production Recommendations
*   **Bannir l'utilisation de `mysql_native_password` :** S'assurer que tous les nouveaux comptes utilisent `caching_sha2_password` [2]. Si d'anciens pilotes applicatifs exigent l'ancien plugin, planifiez une mise à jour de ces dépendances logicielles au lieu de dégrader la sécurité du serveur de base de données.
*   **Activer la validation de la force des mots de passe :** Installer et configurer le plugin `validate_password` pour forcer les utilisateurs à choisir des mots de passe robustes (contenant des majuscules, des chiffres, des caractères spéciaux et ayant une longueur minimale) [1].
*   **Mettre en place des politiques d'expiration et de verrouillage de compte :** Configurer des limites d'expiration de mots de passe et un verrouillage automatique temporaire des comptes après plusieurs échecs de connexion pour contrer les attaques par force brute [1].

### Common Mistakes to Avoid
*   **Créer des utilisateurs sans restriction d'hôte :** Utiliser `'admin_user'@'%'` par défaut, ce qui expose le compte à des tentatives de connexion depuis n'importe quel point du réseau mondial. Restreignez systématiquement l'hôte de connexion au réseau local de votre entreprise ou à vos sous-réseaux applicatifs privés [1].
*   **Oublier d'activer les rôles par défaut :** Attribuer un rôle à un utilisateur via `GRANT` sans configurer ce rôle comme actif par défaut (`SET DEFAULT ROLE`), ce qui oblige l'utilisateur à exécuter manuellement `SET ROLE` après chaque connexion pour bénéficier de ses privilèges.

### Advanced Techniques
*   **Authentification par certificat TLS/SSL (Passwordless Auth) :** Pour une sécurité absolue des comptes d'administration ou applicatifs critiques, configurez MySQL pour exiger une authentification par certificat client SSL/TLS (X.509) au lieu d'un mot de passe traditionnel :
    ```sql
    CREATE USER 'secure_app'@'10.0.2.10' 
        IDENTIFIED BY 'dummy_password' 
        REQUIRE SUBJECT '/CN=secure_app.company.local' 
        AND ISSUER '/CN=Company_CA';
    ```

### Performance, Reliability, and Security Considerations
*   **Performance :** L'utilisation du cache d'authentification de `caching_sha2_password` permet de maintenir des temps de connexion extrêmement rapides (de l'ordre de 1 à 2 ms), comparables à l'ancien protocole non sécurisé [2].
*   **Fiabilité :** Documenter rigoureusement la politique de gestion des accès et conserver des procédures claires pour la récupération d'accès administrateur en cas de perte de clés ou de mots de passe root.
*   **Sécurité :** Auditer régulièrement la table `mysql.user` pour identifier et supprimer les comptes inactifs, obsolètes ou ne respectant pas les standards de sécurité de l'entreprise.

### Real-World Example
Vérification des plugins d'authentification et des politiques de sécurité appliqués aux comptes utilisateurs du serveur :

```sql
-- Lister tous les utilisateurs, leurs plugins d'authentification et l'état de verrouillage de leur compte
SELECT user, host, plugin, account_locked, password_expired 
FROM mysql.user;

-- Exemple de déverrouillage manuel d'un compte bloqué après plusieurs échecs
ALTER USER 'developer'@'192.168.1.%' ACCOUNT UNLOCK;
```

### References
1. [Percona - Securing Your MySQL Database: Essential Best Practices](https://www.percona.com/blog/mysql-database-security-best-practices/)
2. [OneUptime - What Is caching_sha2_password in MySQL](https://oneuptime.com/blog/post/2026-03-31-mysql-what-is-cachingsha2password-in-mysql/view)
3. [Qvera - Resolve Authentication Plugin caching_sha2_password Cannot Be Loaded](https://www.qvera.com/kb/index.php/2449/resolve-authentication-plugin-caching_sha2_password-cannot)
4. [ServerFault - How do I securely connect to MySQL 8 when caching_sha2_password is in use](https://serverfault.com/questions/1117369/how-do-i-securely-connect-to-mysql-8-when-caching-sha2-password-is-in-use)
