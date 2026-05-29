# MySQL
## Security and Access Control

### Overview
La sécurité d'une base de données de production est une responsabilité critique qui exige une approche de défense en profondeur [1]. Face à la multiplication des cybermenaces, configurer correctement le contrôle d'accès, le chiffrement des données et l'audit d'activité au niveau de MySQL est indispensable pour protéger les informations sensibles de l'entreprise et garantir la conformité aux réglementations (telles que le RGPD ou PCI-DSS) [1].

### Core Concepts and Terminology
*   **Contrôle d'accès basé sur les rôles (RBAC) :** Permet de regrouper des privilèges d'accès sous forme de rôles logiques (ex. `role_developer`, `role_analyst`), qui sont ensuite attribués aux utilisateurs pour simplifier l'administration de la sécurité [2].
*   **Chiffrement des données en transit (Data-in-Transit Encryption) :** Utilisation de protocoles TLS/SSL pour sécuriser toutes les communications réseau entre les clients applicatifs et le serveur MySQL [3].
*   **Chiffrement des données au repos (Data-at-Rest Encryption) :** Chiffrement physique des fichiers de données (`.ibd`), des espaces de table et des journaux de transactions d'InnoDB sur le disque, géré par un gestionnaire de clés externe (Key Management Service) [1].
*   **Audit d'activité (Audit Logging) :** Enregistrement continu de toutes les connexions et requêtes exécutées sur le serveur pour détecter les comportements suspects et conserver une trace historique à des fins d'analyse légale [4].

| Niveau de Sécurité | Mécanisme d'Implémentation | Objectif Principal |
| :--- | :--- | :--- |
| **Réseau** | Liaison d'adresses (`bind-address`), pare-feux. | Empêcher l'exposition directe du port 3306 sur Internet [1]. |
| **Authentification** | Plugin `caching_sha2_password`, TLS mutuel [5]. | Garantir l'identité des utilisateurs se connectant au serveur. |
| **Autorisation** | Rôles et privilèges granulaires (`GRANT` / `REVOKE`) [2]. | Appliquer le principe du moindre privilège [1]. |
| **Stockage** | Chiffrement d'espaces de table InnoDB (TDE) [1]. | Protéger les données contre le vol physique des disques. |

### Internal Architecture & Access Control Mechanics
La sécurité de MySQL s'articule autour de la base de données système interne `mysql`, qui contient les tables de privilèges (`user`, `db`, `tables_priv`, `columns_priv`, `procs_priv`) lues par le serveur au démarrage et lors de chaque nouvelle connexion cliente :
1.  **Phase d'authentification (Authentication Phase) :** Lorsqu'un client tente de se connecter, MySQL vérifie son identité (nom d'utilisateur, mot de passe hashé, adresse IP d'origine) en interrogeant la table `mysql.user`. Depuis MySQL 8.0, le plugin par défaut est `caching_sha2_password`, qui utilise le hachage sécurisé SHA-256 combiné à une mise en cache en mémoire pour accélérer les connexions répétées [5].
2.  **Phase d'autorisation (Authorization Phase) :** Pour chaque requête SQL soumise au sein d'une session active, le serveur MySQL valide que l'utilisateur (ou l'un de ses rôles actifs) possède les privilèges requis pour l'opération cible (ex. privilège `SELECT` sur une table spécifique), en parcourant la hiérarchie des tables de privilèges de la mémoire.

### Common Workflows
*   **Workflow de mise en place d'un contrôle d'accès basé sur les rôles (RBAC) :**
    ```sql
    -- 1. Créer le rôle avec des privilèges restreints
    CREATE ROLE 'role_read_only';
    GRANT SELECT ON production_db.* TO 'role_read_only';

    -- 2. Créer l'utilisateur applicatif
    CREATE USER 'app_reader'@'10.0.0.%' IDENTIFIED WITH caching_sha2_password BY 'secure_password';

    -- 3. Attribuer le rôle à l'utilisateur
    GRANT 'role_read_only' TO 'app_reader'@'10.0.0.%';

    -- 4. Activer automatiquement le rôle lors de la connexion de l'utilisateur
    SET DEFAULT ROLE 'role_read_only' TO 'app_reader'@'10.0.0.%';
    ```

### Best Practices & Production Recommendations
*   **Appliquer strictement le principe du moindre privilège :** Ne jamais utiliser le compte `root` de MySQL pour les connexions applicatives quotidiennes [1]. Créez des comptes dédiés pour chaque application ou micro-service, limités aux seules tables et actions nécessaires (ex. `SELECT, INSERT, UPDATE` sur un schéma spécifique, sans aucun privilège DDL ou d'administration globale) [2].
*   **Exiger des connexions chiffrées TLS/SSL :** Configurer MySQL pour refuser les connexions réseau non chiffrées en production. Activez la variable `require_secure_transport = ON` pour forcer l'utilisation de TLS pour tous les clients [3].
*   **Désactiver l'accès réseau externe direct :** Configurer `bind-address = 127.0.0.1` ou l'adresse IP privée de votre réseau local (LAN) dans le fichier `my.cnf` pour interdire toute tentative de connexion directe depuis l'extérieur de votre infrastructure cloud sécurisée [1].

### Common Mistakes to Avoid
*   **Utiliser le joker d'hôte `%` de manière abusive :** Créer des utilisateurs avec l'hôte de connexion `'app_user'@'%'`. Le symbole `%` autorise la connexion depuis n'importe quelle adresse IP dans le monde. Utilisez toujours des masques de sous-réseau privés stricts (ex. `'app_user'@'10.0.1.%'`) ou des adresses IP fixes [1].
*   **Conserver les configurations par défaut non sécurisées :** Omettre d'exécuter `mysql_secure_installation` après l'installation, laissant potentiellement des comptes anonymes actifs ou une base de données de test accessible à tous.

### Advanced Techniques
*   **MySQL Enterprise Data Masking (Masquage de données) :** Pour se conformer aux réglementations de protection de la vie privée (RGPD), utilisez des fonctions de masquage de données pour anonymiser partiellement les informations sensibles (comme les numéros de cartes bancaires ou les adresses email) affichées aux utilisateurs ou stockées dans les environnements de staging/test [6].

### Performance, Reliability, and Security Considerations
*   **Performance :** L'authentification via `caching_sha2_password` offre d'excellentes performances grâce à sa mise en cache en mémoire, mais exige l'utilisation de connexions sécurisées (SSL/TLS) ou de fichiers de clés d'échange pour fonctionner en toute sécurité [5].
*   **Fiabilité :** Sauvegarder régulièrement la base de données système `mysql` pour pouvoir restaurer rapidement les comptes d'utilisateurs et leurs privilèges lors d'une reconstruction de serveur.
*   **Sécurité :** Mettre en place une politique de rotation régulière des mots de passe et des certificats SSL/TLS d'authentification.

### Real-World Example
Analyse des privilèges accordés à un utilisateur spécifique pour valider la conformité au principe du moindre privilège :

```sql
-- Afficher les privilèges et rôles attribués à un utilisateur
SHOW GRANTS FOR 'app_reader'@'10.0.0.%';

-- Révoquer un privilège d'écriture accordé par erreur
REVOKE INSERT, UPDATE, DELETE ON production_db.* FROM 'app_reader'@'10.0.0.%';
```

### References
1. [Computer.org - MySQL Security Best Practices](https://www.computer.org/publications/tech-news/trends/mysql-security-best-practices)
2. [ProxySQL - Database Security: Best Practices to Protect Your MySQL](https://proxysql.com/blog/database-security/)
3. [SecureFlag - Improving the security of MySQL databases](https://blog.secureflag.com/2024/03/18/improving-security-of-mysql-databases/)
4. [Olivier Dasini - MySQL Security - MySQL Enterprise Audit](https://dasini.net/blog/2018/04/04/mysql-security-mysql-enterprise-audit/)
5. [OneUptime - What Is caching_sha2_password in MySQL](https://oneuptime.com/blog/post/2026-03-31-mysql-what-is-cachingsha2password-in-mysql/view)
6. [Mydbops - MySQL 8.0 Data Masking Guide: Secure Your](https://www.mydbops.com/blog/security-data-masking-in-mysql-8-0-server)
