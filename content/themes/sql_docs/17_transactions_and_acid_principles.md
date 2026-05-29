# SQL
## Transactions and ACID Principles

## Overview

## Core Concepts

## Terminology

## Relational Theory

## Internal Database Mechanisms

## Query Behavior

## Common Workflows

## Best Practices

## Common Mistakes

## Advanced Techniques

## Real-World Examples

## Performance Considerations

## Scalability Considerations

## Security Considerations

## Production Recommendations

## Official References

### Overview

Les **transactions** SQL sont des séquences d'opérations de base de données traitées comme une unité logique unique et indivisible. Elles sont fondamentales pour garantir l'intégrité et la fiabilité des données dans les systèmes de gestion de bases de données (SGBD), en particulier dans les environnements multi-utilisateurs et concurrents. Le concept de transaction a été formalisé par les **propriétés ACID** (Atomicity, Consistency, Isolation, Durability), introduites par Andreas Reuter et Theo Härder en 1983, s'appuyant sur les travaux antérieurs de Jim Gray [^1^]. Ces propriétés définissent les garanties qu'un SGBD doit offrir pour que les transactions soient traitées de manière fiable, même en cas d'erreurs, de pannes de courant ou d'autres incidents.

Historiquement, la nécessité des transactions est apparue avec la complexité croissante des applications et le besoin de manipuler des données de manière cohérente. Par exemple, un transfert d'argent d'un compte bancaire à un autre implique plusieurs étapes (débiter un compte, créditer l'autre) qui doivent toutes réussir ou toutes échouer ensemble pour maintenir l'équilibre financier. Sans transactions, une panne à mi-chemin pourrait laisser la base de données dans un état incohérent, avec de l'argent débité mais jamais crédité.

Les principes ACID sont devenus la pierre angulaire de la conception des SGBD relationnels, assurant que les données restent valides et fiables. Bien que les bases de données NoSQL aient parfois assoupli ces contraintes pour des raisons de performance et de scalabilité (adoptant des modèles comme BASE - Basically Available, Soft state, Eventually consistent), de nombreuses bases de données NoSQL modernes intègrent désormais des capacités transactionnelles ACID, reconnaissant leur importance cruciale pour de nombreuses applications [^2^].

[^1^]: [ACID - Wikipedia](https://en.wikipedia.org/wiki/ACID)
[^2^]: [ACID Transactions in DBMS Explained - MongoDB](https://www.mongodb.com/resources/basics/databases/acid-transactions)

### Core Concepts

Les propriétés ACID sont le fondement des transactions fiables dans les bases de données. Elles garantissent que chaque transaction est traitée de manière à maintenir l'intégrité des données. Examinons chacune de ces propriétés en détail.

#### Atomicity (Atomicité)

L'**atomicité** garantit qu'une transaction est traitée comme une seule unité de travail indivisible. Cela signifie que toutes les opérations au sein d'une transaction doivent réussir pour que la transaction soit validée (commit), ou qu'aucune d'entre elles ne soit appliquée si une partie échoue (rollback) [^3^]. Il n'y a pas d'état intermédiaire : la transaction est soit entièrement exécutée, soit pas du tout. Cette propriété est cruciale pour prévenir la corruption des données en cas de défaillance du système ou d'erreur d'exécution.

> L'atomicité garantit que chaque transaction est traitée comme une seule "unité", qui réussit complètement ou échoue complètement : si l'une des instructions constituant une transaction ne parvient pas à se terminer, la transaction entière échoue et la base de données reste inchangée. Un système atomique doit garantir l'atomicité dans toutes les situations, y compris les pannes de courant, les erreurs et les plantages [^1^].

**Exemple :** Un transfert d'argent de 100 € du compte A au compte B. Cela implique deux opérations : `DEBITER(A, 100)` et `CREDITER(B, 100)`. Si le débit du compte A réussit mais que le crédit du compte B échoue (par exemple, en raison d'une erreur système), l'atomicité garantit que le débit du compte A est annulé, ramenant la base de données à son état initial. Le `BEGIN TRANSACTION` marque le début de l'unité atomique, et `COMMIT` ou `ROLLBACK` la termine.

```sql
BEGIN TRANSACTION;

-- Opération 1 : Débiter le compte A
UPDATE Comptes SET Solde = Solde - 100 WHERE CompteID = 'A';

-- Opération 2 : Créditer le compte B
UPDATE Comptes SET Solde = Solde + 100 WHERE CompteID = 'B';

-- Si les deux opérations réussissent, valider la transaction
COMMIT;

-- Si une erreur survient, annuler toutes les opérations
-- ROLLBACK;
```

#### Consistency (Cohérence)

La **cohérence** assure qu'une transaction amène la base de données d'un état valide à un autre état valide. Cela signifie que toutes les règles, contraintes et relations définies dans la base de données (comme les clés primaires, les clés étrangères, les contraintes `NOT NULL`, `UNIQUE`, `CHECK`) doivent être respectées avant et après l'exécution de la transaction [^4^]. Si une transaction tente de violer une de ces règles, elle est annulée pour empêcher l'introduction de données invalides ou corrompues.

**Exemple :** Si une contrainte `CHECK` stipule qu'un solde de compte ne peut pas être négatif, une transaction tentant de débiter un compte au-delà de son solde disponible sera annulée pour maintenir la cohérence. La base de données ne permettra pas d'atteindre un état où le solde serait négatif.

```sql
-- Supposons une table Comptes avec une contrainte CHECK (Solde >= 0)
CREATE TABLE Comptes (
    CompteID VARCHAR(10) PRIMARY KEY,
    Solde DECIMAL(10, 2) CHECK (Solde >= 0)
);

INSERT INTO Comptes (CompteID, Solde) VALUES ('C', 50.00);

BEGIN TRANSACTION;

-- Tentative de débiter 100€ d'un compte avec 50€, violant la contrainte CHECK
UPDATE Comptes SET Solde = Solde - 100 WHERE CompteID = 'C';

-- Cette transaction échouera et sera automatiquement annulée par le SGBD
-- car elle violerait la contrainte de cohérence.
-- COMMIT; -- Ne sera pas atteint ou échouera
-- ROLLBACK; -- Sera implicitement exécuté par le SGBD
```

#### Isolation (Isolation)

L'**isolation** garantit que l'exécution concurrente de transactions produit le même résultat que si elles avaient été exécutées séquentiellement [^5^]. En d'autres termes, les transactions s'exécutent indépendamment les unes des autres, et les modifications apportées par une transaction ne sont pas visibles par les autres transactions tant qu'elles ne sont pas validées. Cela empêche les problèmes de concurrence tels que les lectures sales (dirty reads), les lectures non répétables (non-repeatable reads) et les lectures fantômes (phantom reads).

Les SGBD implémentent l'isolation via divers mécanismes comme les verrous (locking) ou le contrôle de concurrence multiversion (MVCC). Le standard SQL définit plusieurs niveaux d'isolation (READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE) qui offrent différents compromis entre la cohérence et la performance.

**Exemple :** Deux transactions tentent de modifier le même enregistrement. L'isolation garantit que l'une des transactions attendra que l'autre soit terminée et validée avant de procéder, évitant ainsi que les modifications de l'une n'écrasent ou ne corrompent celles de l'autre.

```sql
-- Transaction 1 (T1)
BEGIN TRANSACTION;
UPDATE Produits SET Quantite = Quantite - 1 WHERE ProduitID = 101;
-- ... (autres opérations)
-- COMMIT;

-- Transaction 2 (T2) s'exécutant simultanément
BEGIN TRANSACTION;
SELECT Quantite FROM Produits WHERE ProduitID = 101;
-- ... (autres opérations)
-- COMMIT;
```

Si T1 n'est pas encore validée, T2 ne devrait pas voir la `Quantite` décrémentée si le niveau d'isolation est suffisant (par exemple, `READ COMMITTED` ou supérieur).

#### Durability (Durabilité)

La **durabilité** garantit que, une fois qu'une transaction a été validée (commit), ses modifications sont permanentes et survivront à toute défaillance ultérieure du système (panne de courant, crash du serveur, etc.) [^6^]. Cela est généralement réalisé en écrivant les modifications sur un stockage non volatil (disque dur) et en utilisant des journaux de transactions (write-ahead logging) qui permettent de reconstruire l'état de la base de données après une panne.

**Exemple :** Après qu'un transfert d'argent est `COMMIT`é, même si le serveur de base de données tombe en panne immédiatement après, les enregistrements du transfert seront toujours présents et corrects lorsque le système redémarrera. Le SGBD utilise des mécanismes de journalisation pour s'assurer que les données validées sont récupérables.

[^3^]: [What are ACID Transactions? - Databricks](https://www.databricks.com/blog/what-are-acid-transactions)
[^4^]: [ACID Properties in DBMS - GeeksforGeeks](https://www.geeksforgeeks.org/dbms/acid-properties-in-dbms/)
[^5^]: [Understanding ACID Transactions and Database Compliance - MotherDuck](https://motherduck.com/learn/acid-transactions-sql/)
[^6^]: [Database ACID Properties: Atomic, Consistent, Isolated, Durable - BMC](https://www.bmc.com/blogs/acid-atomic-consistent-isolated-durable/)

### Terminology

Pour une compréhension approfondie des transactions et des principes ACID, il est essentiel de maîtriser la terminologie associée. Voici les termes clés :

*   **Transaction :** Une séquence d'une ou plusieurs opérations de base de données (INSERT, UPDATE, DELETE, SELECT) traitées comme une unité logique unique et indivisible. Soit toutes les opérations réussissent (commit), soit aucune ne réussit (rollback) [^3^].

*   **Commit (Validation) :** L'action de rendre permanentes toutes les modifications effectuées au sein d'une transaction. Une fois qu'une transaction est validée, ses effets sont enregistrés de manière durable dans la base de données [^4^].

*   **Rollback (Annulation) :** L'action d'annuler toutes les modifications effectuées au sein d'une transaction, ramenant la base de données à son état antérieur au début de la transaction. Cela se produit généralement en cas d'erreur ou de violation d'une contrainte [^4^].

*   **Point de Sauvegarde (Savepoint) :** Un marqueur au sein d'une transaction qui permet d'annuler des parties spécifiques de la transaction sans annuler l'intégralité de celle-ci. Utile pour gérer des erreurs partielles ou des scénarios complexes [^7^].

*   **Contrôle de Concurrence (Concurrency Control) :** L'ensemble des techniques utilisées par un SGBD pour gérer l'exécution simultanée de plusieurs transactions, garantissant que les propriétés ACID, en particulier l'isolation, sont maintenues [^8^].

*   **Verrouillage (Locking) :** Un mécanisme de contrôle de concurrence où les transactions acquièrent des verrous sur les ressources (lignes, pages, tables) qu'elles accèdent ou modifient. Cela empêche d'autres transactions d'accéder aux mêmes ressources de manière conflictuelle [^1^].

*   **Contrôle de Concurrence Multiversion (MVCC - Multi-Version Concurrency Control) :** Une technique de contrôle de concurrence qui permet à plusieurs versions d'une même donnée d'exister simultanément. Chaque transaction voit une "snapshot" (instantané) cohérente de la base de données au début de son exécution, réduisant ainsi le besoin de verrous et améliorant la concurrence [^5^].

*   **Niveau d'Isolation (Isolation Level) :** Un paramètre qui définit le degré auquel une transaction doit être isolée des modifications effectuées par d'autres transactions concurrentes. Le standard SQL définit quatre niveaux : `READ UNCOMMITTED`, `READ COMMITTED`, `REPEATABLE READ`, et `SERIALIZABLE` [^5^].

*   **Lecture Sale (Dirty Read) :** Se produit lorsqu'une transaction lit des données qui ont été modifiées par une autre transaction mais qui n'ont pas encore été validées. Si la deuxième transaction est annulée, la première transaction a lu des données "sales" qui n'existent plus [^5^].

*   **Lecture Non Répétable (Non-Repeatable Read) :** Se produit lorsqu'une transaction lit la même ligne de données deux fois et obtient des valeurs différentes, car une autre transaction a modifié et validé la ligne entre les deux lectures [^5^].

*   **Lecture Fantôme (Phantom Read) :** Se produit lorsqu'une transaction exécute une requête qui renvoie un ensemble de lignes, puis exécute la même requête plus tard et obtient un ensemble de lignes différent (plus ou moins de lignes), car une autre transaction a inséré ou supprimé des lignes correspondant aux critères de la requête entre les deux exécutions [^5^].

*   **Interblocage (Deadlock) :** Une situation où deux ou plusieurs transactions sont bloquées indéfiniment, chacune attendant une ressource qui est verrouillée par une autre transaction du groupe [^9^].

[^7^]: [SQL Transaction: Syntax, Usage, and Examples - Mimo](https://mimo.org/glossary/sql/transaction)
[^8^]: [Concurrency Control in DBMS - GeeksforGeeks](https://www.geeksforgeeks.org/dbms/concurrency-control-in-dbms/)
[^9^]: [Common Challenges and Solutions in SQL Transactions - DataCamp](https://www.datacamp.com/tutorial/sql-transactions)

### Relational Theory

La théorie relationnelle, introduite par Edgar F. Codd, est le fondement mathématique des bases de données relationnelles. Elle définit comment les données sont structurées, stockées et manipulées, et elle est intrinsèquement liée aux principes ACID, en particulier la **cohérence**. Les concepts clés de la théorie relationnelle qui soutiennent les transactions ACID incluent les relations (tables), les attributs (colonnes), les domaines, les clés (primaires, étrangères, candidates) et les contraintes d'intégrité.

La **cohérence** (C dans ACID) est directement dérivée des règles d'intégrité définies par la théorie relationnelle. Ces règles garantissent que les données restent valides et significatives. Les principales contraintes d'intégrité sont :

*   **Intégrité d'entité :** Chaque table doit avoir une clé primaire, et les valeurs de cette clé primaire doivent être uniques et non nulles. Cela garantit que chaque ligne d'une table peut être identifiée de manière unique [^10^].
*   **Intégrité référentielle :** Les clés étrangères doivent soit pointer vers une clé primaire existante dans une autre table (ou la même table), soit être nulles. Cela maintient la cohérence des relations entre les tables, empêchant les "liens brisés" [^10^].
*   **Contraintes de domaine :** Les valeurs des attributs doivent appartenir à un domaine prédéfini (par exemple, un âge doit être un entier positif, une date doit être un format de date valide). Les contraintes `CHECK` en SQL sont une implémentation directe de ce concept.

Lorsqu'une transaction est exécutée, le SGBD s'assure que toutes ces contraintes d'intégrité relationnelle sont respectées avant de valider les modifications. Si une opération au sein de la transaction viole l'une de ces règles, la transaction entière est annulée, garantissant ainsi que la base de données ne passe jamais dans un état incohérent du point de vue de la théorie relationnelle. Par exemple, si une transaction tente d'insérer une ligne avec une clé étrangère qui ne correspond à aucune clé primaire existante, la transaction échouera en raison d'une violation de l'intégrité référentielle, préservant ainsi la cohérence de la base de données.

En résumé, la théorie relationnelle fournit le cadre formel pour définir ce qu'est un état "cohérent" pour une base de données, et les transactions ACID sont le mécanisme opérationnel qui garantit que la base de données adhère toujours à cet état cohérent, même face à des opérations complexes et concurrentes.

[^10^]: [Bases de données relationnelles et SQL | PDF - Scribd](https://fr.scribd.com/document/973727301/RetourSQL)

### Internal Database Mechanisms

Les propriétés ACID ne sont pas de simples concepts abstraits ; elles sont implémentées et maintenues par des mécanismes internes complexes au sein des SGBD. Comprendre ces mécanismes est crucial pour apprécier la robustesse des transactions.

#### Stockage et Durabilité

La **durabilité** est principalement assurée par la manière dont les données sont stockées et gérées sur un support non volatil. Les SGBD utilisent des techniques de journalisation pour garantir que les modifications validées persistent même après une panne. Les deux approches principales sont :

*   **Write-Ahead Logging (WAL) / Journalisation :** Avant qu'une modification ne soit appliquée aux fichiers de données principaux sur disque, elle est d'abord enregistrée dans un journal de transactions (log file) sur un support stable. Ce journal contient suffisamment d'informations pour refaire (redo) ou annuler (undo) les opérations. En cas de panne, le SGBD peut consulter le journal pour restaurer la base de données à son dernier état cohérent, en appliquant les transactions validées qui n'auraient pas été écrites sur les fichiers de données, et en annulant les transactions non validées [^11^].
*   **Shadow Paging :** Moins courant que WAL, cette technique consiste à créer une copie (shadow copy) des blocs de données modifiés. Les modifications sont appliquées à cette copie, et une fois la transaction validée, la table des pointeurs de blocs est mise à jour pour référencer la nouvelle copie, rendant les changements visibles et durables. L'ancienne copie est alors supprimée [^1^].

#### Indexation et Performance Transactionnelle

Les index sont des structures de données qui accélèrent la récupération des données. Pendant une transaction, les index doivent également maintenir leur cohérence. Les modifications de données (INSERT, UPDATE, DELETE) au sein d'une transaction entraînent des mises à jour correspondantes dans les index. Ces mises à jour sont également soumises aux propriétés ACID. Par exemple, si une transaction est annulée, toutes les modifications apportées aux index par cette transaction doivent également être annulées. Les SGBD utilisent des verrous sur les pages d'index ou des techniques MVCC pour gérer la concurrence lors des accès aux index, garantissant que les transactions concurrentes voient une vue cohérente des index [^12^].

#### Verrous et Isolation

Le **verrouillage** est le mécanisme principal pour assurer l'**isolation** entre les transactions concurrentes. Lorsqu'une transaction accède à une ressource (une ligne, une page, une table), elle peut acquérir un verrou sur cette ressource. Il existe différents types de verrous :

*   **Verrous partagés (Shared Locks) :** Permettent à plusieurs transactions de lire la même ressource simultanément, mais empêchent toute modification.
*   **Verrous exclusifs (Exclusive Locks) :** Accordés à une seule transaction pour modifier une ressource, empêchant toute autre transaction de lire ou de modifier cette ressource jusqu'à la libération du verrou.

Les SGBD utilisent des protocoles de verrouillage, comme le **verrouillage à deux phases (Two-Phase Locking - 2PL)**, pour gérer l'acquisition et la libération des verrous. En 2PL, une transaction acquiert tous les verrous nécessaires pendant une phase de croissance, puis les libère pendant une phase de décroissance. Cela garantit la sérialisabilité des transactions, mais peut entraîner des interblocages (deadlocks) [^1^].

#### Parseur et Optimiseur

Bien que le **parseur** et l'**optimiseur** de requêtes ne soient pas directement impliqués dans l'application des propriétés ACID, ils jouent un rôle indirect mais essentiel. Le parseur analyse la syntaxe d'une requête SQL et la transforme en une structure interne compréhensible par le SGBD. L'optimiseur prend cette structure et détermine le plan d'exécution le plus efficace pour la requête. Dans le contexte des transactions :

*   L'optimiseur doit prendre en compte les verrous existants et les niveaux d'isolation configurés pour générer un plan qui respecte les garanties ACID. Par exemple, un plan d'exécution peut être modifié pour éviter un interblocage potentiel ou pour s'assurer qu'une lecture ne viole pas le niveau d'isolation actuel.
*   Les requêtes au sein d'une transaction sont traitées par ces composants, et leur efficacité impacte la performance globale de la transaction.

#### Gestion de la Mémoire

La mémoire vive (RAM) est utilisée intensivement par le SGBD pour diverses fonctions qui soutiennent les transactions :

*   **Buffer Pool / Cache de Données :** Les pages de données et d'index sont chargées en mémoire pour un accès rapide. Les modifications sont d'abord appliquées dans le buffer pool avant d'être écrites sur disque (via WAL pour la durabilité).
*   **Log Buffer :** Les enregistrements du journal de transactions sont d'abord écrits dans un buffer en mémoire avant d'être flushés sur disque. Cela réduit la latence des opérations d'écriture et contribue à l'atomicité et à la durabilité.
*   **Espace de Travail (Work Area) :** Utilisé pour les opérations intermédiaires des requêtes (tris, jointures, agrégations) au sein d'une transaction. La gestion efficace de cet espace est cruciale pour la performance transactionnelle.

Ces mécanismes travaillent de concert pour garantir que les transactions respectent les propriétés ACID, offrant ainsi une base de données fiable et cohérente.

[^11^]: [Database Internals Explained: Storage, Queries, ACID, MVCC - LevelUp](https://levelup.gitconnected.com/database-internals-explained-the-invisible-engine-behind-every-app-you-use-aba689a8c6ed)
[^12^]: [ACID Transactions | System Design - AlgoMaster](https://algomaster.io/learn/system-design/acid-transactions)

### Query Behavior

Le comportement des requêtes au sein d'une transaction diffère de celui des requêtes exécutées de manière isolée (auto-commit). Une transaction regroupe plusieurs requêtes en une seule unité logique, modifiant ainsi leur cycle de vie et leur interaction avec la base de données.

#### Cycle de Vie d'une Transaction

Le cycle de vie typique d'une transaction SQL comprend plusieurs phases distinctes [^13^] :

1.  **Début (BEGIN / START TRANSACTION) :** La transaction est explicitement initiée. À partir de ce moment, le SGBD commence à suivre les opérations effectuées dans le cadre de cette transaction. Dans certains SGBD (comme SQL Server par défaut), chaque instruction individuelle est une transaction implicite (auto-commit) à moins qu'un `BEGIN TRANSACTION` ne soit explicitement déclaré.
2.  **Exécution des Opérations (Execution) :** Les requêtes SQL (INSERT, UPDATE, DELETE, SELECT) sont exécutées séquentiellement. Les modifications apportées par ces requêtes ne sont généralement visibles que par la transaction elle-même (selon le niveau d'isolation). Les verrous nécessaires sont acquis au fur et à mesure de l'exécution.
3.  **Validation (Validation / Pre-commit) :** Avant de valider définitivement, le SGBD vérifie que toutes les contraintes d'intégrité sont respectées et qu'il n'y a pas de conflits insolubles avec d'autres transactions concurrentes (par exemple, en vérifiant les violations de sérialisabilité dans les systèmes MVCC).
4.  **Terminaison (COMMIT ou ROLLBACK) :**
    *   **COMMIT :** Si toutes les opérations ont réussi et que la validation est positive, la transaction est validée. Les modifications deviennent permanentes (durables) et visibles par toutes les autres transactions. Les verrous acquis sont libérés.
    *   **ROLLBACK :** Si une erreur survient (violation de contrainte, interblocage, erreur de syntaxe, ou annulation explicite par l'application), la transaction est annulée. Toutes les modifications effectuées depuis le début de la transaction sont défaites, ramenant la base de données à son état initial. Les verrous sont également libérés.

#### Comportement Spécifique des Requêtes

*   **Visibilité des Données :** Une requête `SELECT` au sein d'une transaction verra les modifications effectuées par les requêtes précédentes de la *même* transaction, même si elles ne sont pas encore validées. Cependant, elle ne verra pas nécessairement les modifications non validées d'autres transactions (cela dépend du niveau d'isolation).
*   **Gestion des Erreurs :** Le comportement en cas d'erreur dépend du SGBD et de la configuration. Dans certains cas (comme PostgreSQL), une erreur dans une requête invalide l'ensemble de la transaction, nécessitant un `ROLLBACK` explicite avant de pouvoir exécuter d'autres commandes. Dans d'autres (comme SQL Server par défaut), seule l'instruction fautive peut être annulée, permettant à la transaction de continuer (bien que cela soit souvent une mauvaise pratique). L'utilisation de blocs `TRY...CATCH` (ou équivalent) est recommandée pour gérer ces erreurs de manière contrôlée.
*   **Points de Sauvegarde (Savepoints) :** Les transactions longues ou complexes peuvent utiliser des `SAVEPOINT`. Cela permet de diviser la transaction en sous-unités logiques. En cas d'erreur dans une sous-unité, il est possible de faire un `ROLLBACK TO SAVEPOINT`, annulant uniquement les opérations effectuées depuis ce point, sans annuler toute la transaction.

```sql
BEGIN TRANSACTION;

INSERT INTO Commandes (CommandeID, ClientID) VALUES (1, 100);

SAVEPOINT PointA;

-- Cette opération pourrait échouer (ex: produit en rupture de stock)
INSERT INTO LignesCommande (CommandeID, ProduitID, Quantite) VALUES (1, 50, 10);

-- Si l'insertion de la ligne échoue, on peut revenir au PointA
-- ROLLBACK TO PointA;
-- Et essayer une autre opération ou terminer la transaction
-- COMMIT;
```

[^13^]: [SQL Transactions — The Complete Guide - Dev.to](https://dev.to/farhadrahimiklie/understanding-transactions-in-sql-databases-a-complete-guide-for-developers-2ah6)

### Common Workflows

Les transactions SQL sont indispensables dans de nombreux scénarios d'applications où l'intégrité et la cohérence des données sont primordiales. Elles permettent de regrouper des opérations interdépendantes en une seule unité logique, garantissant que l'ensemble réussit ou échoue ensemble. Voici quelques flux de travail courants où les transactions sont essentielles :

#### 1. Transferts Financiers

Le cas d'usage le plus classique et le plus intuitif des transactions est le transfert d'argent entre deux comptes bancaires. Ce processus implique typiquement deux opérations distinctes mais atomiquement liées :

*   Débiter le montant du compte source.
*   Créditer le même montant sur le compte de destination.

Sans transaction, si la première opération réussit mais que la seconde échoue (par exemple, en raison d'une erreur système ou d'une contrainte violée), l'argent serait perdu dans le système, laissant la base de données dans un état incohérent. Une transaction garantit que soit les deux opérations sont effectuées avec succès, soit aucune ne l'est, préservant ainsi l'équilibre financier [^14^].

```sql
BEGIN TRANSACTION;

-- Débiter le compte de l'expéditeur
UPDATE Comptes
SET Solde = Solde - 100.00
WHERE CompteID = 'EXPEDITEUR';

-- Créditer le compte du destinataire
UPDATE Comptes
SET Solde = Solde + 100.00
WHERE CompteID = 'DESTINATAIRE';

-- Vérifier les conditions (ex: solde suffisant, compte destinataire valide)
-- Si toutes les conditions sont remplies, valider la transaction
COMMIT;

-- Sinon, annuler la transaction
-- ROLLBACK;
```

#### 2. Gestion des Stocks et Commandes E-commerce

Dans un système de commerce électronique, le processus de commande est un autre exemple parfait de l'utilisation des transactions. Lorsqu'un client passe une commande, plusieurs actions doivent être coordonnées :

*   Réduire la quantité en stock des produits commandés.
*   Créer un enregistrement de commande dans la table des commandes.
*   Créer des enregistrements pour chaque article de la commande dans la table des lignes de commande.
*   Mettre à jour le statut du panier du client.

Si l'une de ces étapes échoue (par exemple, un produit n'est plus en stock), l'ensemble de la commande doit être annulé pour éviter des incohérences comme un produit vendu mais non déduit du stock, ou une commande partielle [^14^].

```sql
BEGIN TRANSACTION;

-- 1. Réduire le stock du produit
UPDATE Produits
SET QuantiteStock = QuantiteStock - 2
WHERE ProduitID = 123 AND QuantiteStock >= 2;

-- Vérifier si la mise à jour du stock a eu lieu (si QuantiteStock était suffisante)
IF @@ROWCOUNT = 0
BEGIN
    ROLLBACK; -- Annuler si le stock est insuffisant
    -- Gérer l'erreur, par exemple, informer le client
END
ELSE
BEGIN
    -- 2. Insérer la commande principale
    INSERT INTO Commandes (CommandeID, ClientID, DateCommande, Statut)
    VALUES (NEWID(), 456, GETDATE(), 'En attente');

    -- Récupérer l'ID de la nouvelle commande (exemple pour SQL Server)
    DECLARE @NouvelleCommandeID UNIQUEIDENTIFIER = (SELECT SCOPE_IDENTITY());

    -- 3. Insérer les lignes de commande
    INSERT INTO LignesCommande (CommandeID, ProduitID, Quantite, PrixUnitaire)
    VALUES (@NouvelleCommandeID, 123, 2, 50.00);

    -- 4. Mettre à jour le panier du client (si applicable)
    DELETE FROM Paniers WHERE ClientID = 456;

    -- Si toutes les opérations réussissent, valider
    COMMIT;
END
```

#### 3. Inscriptions et Mises à Jour de Profil Utilisateur

Lorsqu'un utilisateur s'inscrit ou met à jour son profil, plusieurs tables peuvent être affectées (informations personnelles, préférences, rôles, etc.). Une transaction garantit que toutes les modifications sont appliquées de manière atomique. Par exemple, si la création de l'utilisateur réussit mais que l'attribution des rôles échoue, l'utilisateur ne devrait pas exister dans le système.

#### 4. Opérations de Migration de Données

Lors de la migration de données d'une structure à une autre, ou lors de l'exécution de scripts de mise à jour complexes, l'utilisation de transactions est cruciale. Cela permet de s'assurer que si une partie de la migration échoue, l'ensemble du processus peut être annulé, évitant ainsi des données corrompues ou des états intermédiaires indésirables.

#### 5. Systèmes de Réservation

Dans les systèmes de réservation (vols, hôtels, événements), une transaction est utilisée pour garantir qu'une place n'est pas doublement réservée. La vérification de la disponibilité, la réservation de la place et l'enregistrement de la réservation doivent être une seule unité atomique. Si la place est déjà prise au moment de la réservation, la transaction échoue et la réservation est annulée.

Ces exemples illustrent comment les transactions, en appliquant les propriétés ACID, sont fondamentales pour la fiabilité et l'intégrité des données dans les applications du monde réel.

[^14^]: [Understanding SQL Transactions: A Comprehensive Guide - DataCamp](https://www.datacamp.com/tutorial/sql-transactions)

### Best Practices

L'application efficace des transactions SQL et le respect des principes ACID nécessitent l'adoption de certaines **meilleures pratiques** pour optimiser la performance, la fiabilité et la maintenabilité des bases de données. Ces pratiques visent à minimiser les risques d'interblocages, à améliorer la concurrence et à garantir l'intégrité des données [^15^].

#### 1. Garder les Transactions Courtes et Ciblées

Les transactions doivent être aussi **courtes et ciblées** que possible. Des transactions longues maintiennent des verrous sur les ressources pendant une période prolongée, ce qui peut réduire la concurrence et augmenter la probabilité d'interblocages. En limitant la portée des transactions aux opérations strictement nécessaires, on minimise l'impact sur les autres transactions concurrentes et on libère les ressources plus rapidement [^16^].

#### 2. Utiliser des Niveaux d'Isolation Appropriés

Le choix du **niveau d'isolation** est un compromis entre la cohérence des données et la performance. Bien que le niveau `SERIALIZABLE` offre la plus haute garantie ACID, il peut entraîner des problèmes de concurrence importants. Il est souvent plus pratique d'utiliser des niveaux d'isolation inférieurs comme `READ COMMITTED` ou `REPEATABLE READ`, en comprenant bien les phénomènes de concurrence qu'ils peuvent autoriser (lectures non répétables, lectures fantômes) et en les gérant au niveau de l'application si nécessaire. Il est crucial de choisir le niveau d'isolation le plus bas qui satisfait les exigences de cohérence de l'application [^17^].

#### 3. Gérer les Erreurs et les Interblocages

Une gestion robuste des erreurs est essentielle. Toutes les transactions doivent être encapsulées dans des blocs **`TRY...CATCH`** (ou l'équivalent dans le langage de programmation utilisé) pour s'assurer qu'un `ROLLBACK` est exécuté en cas d'échec. Cela garantit que la base de données revient à un état cohérent. Pour les interblocages, qui sont inévitables dans les systèmes concurrents, il est recommandé d'implémenter une **logique de réessai (retry logic)** au niveau de l'application. Le SGBD détectera et annulera l'une des transactions impliquées dans l'interblocage ; l'application doit être prête à relancer la transaction annulée [^18^].

```sql
BEGIN TRY
    BEGIN TRANSACTION;

    -- Opérations SQL de la transaction
    UPDATE Produits SET QuantiteStock = QuantiteStock - 1 WHERE ProduitID = 101;
    INSERT INTO HistoriqueVentes (ProduitID, Quantite, DateVente) VALUES (101, 1, GETDATE());

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    -- Gérer l'erreur (journalisation, notification, etc.)
    PRINT ERROR_MESSAGE();
END CATCH;
```

#### 4. Ordonner l'Accès aux Ressources pour Éviter les Interblocages

Pour minimiser les interblocages, essayez d'accéder aux ressources (tables, lignes) dans un **ordre cohérent** à travers toutes les transactions. Par exemple, si toutes les transactions accèdent aux tables `A`, puis `B`, puis `C`, le risque d'interblocage est considérablement réduit par rapport à un accès désordonné [^18^].

#### 5. Modéliser les Données pour la Concurrence

Une bonne conception de base de données peut aider à réduire les conflits de concurrence. Par exemple, **partitionner les données** ou utiliser des tables distinctes pour des données fréquemment mises à jour peut réduire la contention sur des ressources spécifiques. La **normalisation** appropriée aide également à isoler les données, réduisant la probabilité que différentes transactions aient besoin de verrouiller les mêmes lignes [^15^].

#### 6. Éviter les `SELECT *` dans les Transactions

Dans les transactions, surtout celles qui modifient des données, évitez les `SELECT *` inutiles ou les requêtes qui lisent de grandes quantités de données. Cela peut entraîner l'acquisition de verrous sur plus de ressources que nécessaire, réduisant la concurrence. Ne lisez que les colonnes et les lignes dont vous avez réellement besoin [^19^].

#### 7. Utiliser les `SAVEPOINT` avec Prudence

Les `SAVEPOINT` peuvent être utiles pour gérer des erreurs partielles dans des transactions complexes. Cependant, leur utilisation excessive peut compliquer la logique de transaction et la gestion des verrous. Utilisez-les judicieusement pour des scénarios spécifiques où un `ROLLBACK` complet n'est pas souhaitable [^14^].

En suivant ces meilleures pratiques, les développeurs et les administrateurs de bases de données peuvent construire des systèmes transactionnels robustes qui maintiennent l'intégrité des données tout en offrant des performances acceptables.

[^15^]: [Database ACID Properties: Atomic, Consistent, Isolated, Durable - BMC](https://www.bmc.com/blogs/acid-atomic-consistent-isolated-durable/)
[^16^]: [Transaction Management in SQL Server - Medium](https://medium.com/@mahmoudsallam2111/transaction-management-in-sql-server-6177b1609b6f)
[^17^]: [Understanding SQL Transactions: A Comprehensive Guide - DataCamp](https://www.datacamp.com/tutorial/sql-transactions)
[^18^]: [Comprendre et utiliser les transactions en SQL - ApprendreSQL.com](https://www.apprendresql.com/post/comprendre-utiliser-transactions-en-sql)
[^19^]: [sql server - Using Transactions - Best practices - Stack Overflow](https://stackoverflow.com/questions/49849676/using-transactions-best-practices)

### Common Mistakes

Malgré l'importance des transactions et des principes ACID, des erreurs courantes et des anti-patterns peuvent compromettre l'intégrité des données, la performance et la fiabilité des applications. Comprendre ces pièges est essentiel pour les éviter.

#### 1. Ne Pas Utiliser de Transactions pour les Opérations Multi-Étapes

L'une des erreurs les plus fondamentales est de ne pas encapsuler les opérations logiquement liées dans une transaction. Chaque instruction SQL est souvent exécutée comme une transaction implicite (auto-commit). Si une série d'opérations interdépendantes n'est pas regroupée, une défaillance à mi-chemin laissera la base de données dans un état incohérent [^20^].

**Anti-pattern :** Exécuter des `UPDATE` et `INSERT` séparément sans `BEGIN TRANSACTION` et `COMMIT` pour un transfert d'argent.

**Solution :** Toujours utiliser des transactions explicites (`BEGIN TRANSACTION`, `COMMIT`, `ROLLBACK`) pour toutes les opérations qui doivent réussir ou échouer ensemble.

#### 2. Transactions Trop Longues ou Trop Larges

Les transactions qui durent trop longtemps ou qui affectent un trop grand nombre de lignes peuvent avoir un impact négatif significatif sur la concurrence et la performance. Elles maintiennent des verrous sur les ressources pendant une période prolongée, bloquant d'autres transactions et augmentant le risque d'interblocages [^21^].

**Anti-pattern :** Exécuter une opération de migration de données massive ou un rapport complexe au sein d'une seule transaction.

**Solution :** Découper les transactions longues en unités plus petites et plus gérables. Utiliser des traitements par lots (batch processing) pour les opérations de masse, en validant périodiquement les changements.

#### 3. Choix Incorrect du Niveau d'Isolation

Choisir un niveau d'isolation trop faible peut entraîner des problèmes de cohérence (dirty reads, non-repeatable reads, phantom reads), tandis qu'un niveau trop élevé (comme `SERIALIZABLE` par défaut) peut dégrader considérablement la performance en raison d'un verrouillage excessif [^17^].

**Anti-pattern :** Utiliser `READ UNCOMMITTED` sans comprendre les risques de lecture de données non validées, ou utiliser `SERIALIZABLE` pour toutes les transactions sans nécessité absolue, provoquant des goulots d'étranglement.

**Solution :** Comprendre les implications de chaque niveau d'isolation et choisir le niveau le plus bas qui répond aux exigences de cohérence de l'application. Tester l'application sous différentes charges avec le niveau d'isolation choisi.

#### 4. Mauvaise Gestion des Erreurs et des Interblocages

Ne pas implémenter une gestion robuste des erreurs peut laisser des transactions ouvertes ou des données incohérentes en cas de défaillance. Ignorer les interblocages ou ne pas avoir de mécanisme pour les gérer est une source majeure de problèmes de performance et de fiabilité [^18^].

**Anti-pattern :** Oublier un `ROLLBACK` en cas d'erreur, ou ne pas avoir de logique de réessai pour les transactions annulées par un interblocage.

**Solution :** Toujours utiliser des blocs `TRY...CATCH` (ou équivalent) pour garantir un `ROLLBACK` en cas d'erreur. Implémenter une logique de réessai avec un délai exponentiel pour les transactions qui échouent en raison d'interblocages ou d'autres erreurs transitoires.

#### 5. Accès Désordonné aux Ressources

Lorsque plusieurs transactions accèdent aux mêmes ressources (tables, lignes) dans un ordre différent, le risque d'interblocage augmente considérablement. C'est un problème classique de concurrence [^18^].

**Anti-pattern :** Une transaction met à jour la `TableA` puis la `TableB`, tandis qu'une autre met à jour la `TableB` puis la `TableA`.

**Solution :** Établir et faire respecter un ordre d'accès cohérent aux ressources pour toutes les transactions. Par exemple, toujours accéder aux tables dans un ordre alphabétique ou selon une hiérarchie prédéfinie.

#### 6. Ne Pas Comprendre l'Auto-Commit

Certains SGBD (comme MySQL par défaut) fonctionnent en mode auto-commit, où chaque instruction est une transaction. Ne pas en être conscient peut conduire à des situations où des modifications sont rendues permanentes involontairement, sans possibilité de `ROLLBACK` [^14^].

**Anti-pattern :** Exécuter une série d'instructions `UPDATE` sans `BEGIN TRANSACTION` en pensant pouvoir les annuler si la dernière échoue.

**Solution :** Toujours utiliser `BEGIN TRANSACTION` explicitement lorsque plusieurs opérations doivent être atomiques. Désactiver l'auto-commit si le SGBD le permet et si cela correspond au modèle de développement.

En évitant ces erreurs courantes, les développeurs peuvent s'assurer que leurs applications exploitent pleinement les avantages des transactions SQL et des principes ACID, garantissant ainsi des systèmes de bases de données robustes et fiables.

[^20^]: [Common SQL Mistakes Developers Make - Lack of Imagination](https://lackofimagination.org/2023/12/common-sql-mistakes-developers-make/)
[^21^]: [Avoid these 7 SQL mistakes for better database management - Okoone](https://www.okoone.com/spark/technology-innovation/avoid-these-7-sql-mistakes-for-better-database-management/)

### Advanced Techniques

Au-delà des concepts fondamentaux, les transactions SQL peuvent impliquer des techniques plus avancées, particulièrement dans les architectures distribuées ou les applications complexes. Ces techniques visent à étendre les garanties ACID à des environnements plus exigeants.

#### 1. Transactions Distribuées et Protocole de Validation en Deux Phases (2PC)

Les **transactions distribuées** sont des transactions qui impliquent plusieurs ressources de données (par exemple, plusieurs bases de données, ou une base de données et un système de messagerie) situées sur des serveurs différents. Pour garantir l'atomicité et la durabilité de ces transactions à travers tous les participants, le **Protocole de Validation en Deux Phases (Two-Phase Commit - 2PC)** est souvent utilisé [^22^].

Le 2PC est un algorithme de coordination qui garantit que tous les participants d'une transaction distribuée soit valident (commit) collectivement, soit annulent (rollback) collectivement. Il se déroule en deux phases :

*   **Phase de Préparation (Prepare Phase) :** Un coordinateur (souvent un gestionnaire de transactions distribuées) demande à tous les participants de la transaction de se préparer à valider. Chaque participant exécute les opérations de la transaction, écrit les modifications dans un journal temporaire et signale au coordinateur s'il est prêt à valider ou non. Si un participant ne peut pas se préparer, il signale un échec.
*   **Phase de Validation (Commit Phase) :**
    *   Si tous les participants ont signalé qu'ils sont prêts, le coordinateur envoie un message de validation à tous les participants. Chaque participant rend alors ses modifications permanentes et libère ses ressources.
    *   Si un seul participant signale un échec (ou si le coordinateur ne reçoit pas de réponse de tous les participants dans un délai imparti), le coordinateur envoie un message d'annulation à tous les participants. Chaque participant annule alors ses modifications et libère ses ressources.

Le 2PC garantit l'atomicité des transactions distribuées, mais il présente des inconvénients majeurs, notamment sa complexité, sa latence élevée et son point de défaillance unique (le coordinateur). Si le coordinateur tombe en panne pendant la phase de validation, les participants peuvent rester bloqués dans un état incertain [^23^].

#### 2. Transactions Imbriquées (Nested Transactions)

Les **transactions imbriquées** permettent de démarrer une nouvelle transaction au sein d'une transaction existante. L'idée est de pouvoir annuler une partie d'une transaction sans annuler l'intégralité de la transaction parente. Cependant, le comportement des transactions imbriquées varie considérablement entre les différents SGBD, et elles ne fournissent pas toujours une véritable isolation pour la transaction interne [^24^].

Dans de nombreux SGBD (comme SQL Server), une transaction imbriquée n'est pas une transaction indépendante avec ses propres garanties ACID. Au lieu de cela, elle incrémente un compteur de transactions (`@@TRANCOUNT` dans SQL Server). Un `COMMIT` sur une transaction imbriquée décrémente ce compteur, mais les modifications ne sont rendues permanentes que lorsque le compteur atteint zéro (c'est-à-dire, lorsque la transaction la plus externe est validée). Un `ROLLBACK` à n'importe quel niveau annule généralement l'intégralité de la transaction la plus externe [^25^].

L'utilisation de `SAVEPOINT` est souvent une alternative plus sûre et plus prévisible pour gérer des annulations partielles au sein d'une transaction unique, car elle permet de définir des points de retour spécifiques sans la complexité sémantique des transactions imbriquées.

#### 3. Gestion Programmatique des Transactions

Au lieu de s'appuyer uniquement sur les commandes SQL `BEGIN TRANSACTION`, `COMMIT`, `ROLLBACK`, les applications peuvent gérer les transactions de manière programmatique via des API spécifiques au langage ou au framework (par exemple, JDBC en Java, ADO.NET en C#, SQLAlchemy en Python). Cette approche offre un contrôle plus fin sur le cycle de vie des transactions, y compris la gestion des connexions, des niveaux d'isolation et des stratégies de réessai en cas d'échec.

**Exemple (Pseudo-code Python avec une bibliothèque ORM) :**

```python
try:
    session.begin()
    # Opérations de base de données via l'ORM
    user = User(name='Alice')
    session.add(user)
    account = Account(user_id=user.id, balance=1000)
    session.add(account)
    session.commit()
except Exception as e:
    session.rollback()
    print(f"Transaction failed: {e}")
finally:
    session.close()
```

Cette gestion programmatique permet d'intégrer la logique transactionnelle directement dans le code de l'application, facilitant la gestion des erreurs, la journalisation et l'implémentation de logiques métier complexes qui nécessitent des garanties transactionnelles.

[^22^]: [Two-Phase Commit Protocol (Distributed Transaction Management) - GeeksforGeeks](https://www.geeksforgeeks.org/dbms/two-phase-commit-protocol-distributed-transaction-management/)
[^23^]: [Two-Phase Commit - Martin Fowler](https://martinfowler.com/articles/patterns-of-distributed-systems/two-phase-commit.html)
[^24^]: [Nested transactions in Sql Server - Stack Overflow](https://stackoverflow.com/questions/527855/nested-transactions-in-sql-server)
[^25^]: [The truth about nested transactions in SQL Server - dbi-services.com](https://www.dbi-services.com/blog/the-truth-about-nested-transactions-in-sql-server/)
temporairement réservée

### Real-World Examples

Les principes ACID et les transactions SQL sont la colonne vertébrale de nombreuses applications critiques en production, garantissant la fiabilité et l'intégrité des données face à des opérations complexes et concurrentes. Voici des exemples concrets de leur application dans des scénarios réels [^26^] :

#### 1. Système Bancaire et Transferts de Fonds

**Scénario :** Un client initie un transfert de 500 € de son compte courant vers son compte épargne. Ce processus, bien que simple en apparence, est un cas d'école pour les transactions ACID.

**Application ACID :**
*   **Atomicité :** Le transfert est une opération "tout ou rien". Soit les 500 € sont débités du compte courant ET crédités sur le compte épargne, soit aucune de ces opérations n'a lieu. Si une erreur survient (par exemple, fonds insuffisants sur le compte courant, ou une panne système après le débit mais avant le crédit), la transaction entière est annulée, et les deux comptes retrouvent leur état initial.
*   **Cohérence :** Avant et après le transfert, la somme totale des soldes des comptes du client doit rester inchangée. De plus, les soldes ne doivent jamais devenir négatifs (contrainte `CHECK`). La transaction garantit que ces règles métier et contraintes de base de données sont respectées.
*   **Isolation :** Si le client tente de consulter son solde pendant le transfert, ou si une autre transaction tente de débiter l'un des comptes, l'isolation garantit que ces opérations concurrentes ne voient pas un état intermédiaire ou incohérent. Elles verront soit l'état avant le transfert, soit l'état après la validation complète du transfert.
*   **Durabilité :** Une fois que le transfert est validé, les modifications sont enregistrées de manière permanente. Même en cas de coupure de courant immédiate du serveur bancaire, les journaux de transactions assurent que les soldes corrects seront restaurés au redémarrage du système.

```sql
-- Exemple de transfert de fonds en PostgreSQL
BEGIN;

-- Vérifier le solde du compte courant
SELECT Solde FROM Comptes WHERE CompteID = 'CompteCourant' FOR UPDATE;

-- Débiter le compte courant
UPDATE Comptes
SET Solde = Solde - 500.00
WHERE CompteID = 'CompteCourant';

-- Créditer le compte épargne
UPDATE Comptes
SET Solde = Solde + 500.00
WHERE CompteID = 'CompteEpargne';

-- Si tout s'est bien passé, valider
COMMIT;

-- En cas d'erreur (ex: solde insuffisant, erreur système), annuler
-- ROLLBACK;
```

#### 2. Système de Gestion des Commandes E-commerce

**Scénario :** Un client passe une commande en ligne pour plusieurs articles. Le système doit enregistrer la commande, décrémenter les stocks et traiter le paiement.

**Application ACID :**
*   **Atomicité :** L'ensemble du processus de commande (création de la commande, ajout des articles, mise à jour des stocks, enregistrement du paiement) est une seule unité atomique. Si l'un des articles est en rupture de stock, ou si le paiement échoue, toute la commande est annulée. Le client ne sera pas facturé pour une commande incomplète, et les stocks ne seront pas décrémentés inutilement.
*   **Cohérence :** Les contraintes d'intégrité (par exemple, `QuantiteStock >= 0`) sont maintenues. La transaction garantit que la quantité en stock ne devient jamais négative et que les relations entre `Commandes`, `LignesCommande` et `Produits` sont toujours valides.
*   **Isolation :** Si plusieurs clients tentent d'acheter le dernier article en stock simultanément, l'isolation garantit qu'une seule transaction réussira à décrémenter le stock, tandis que les autres verront l'article comme indisponible et leur transaction sera annulée ou mise en attente. Cela évite la survente.
*   **Durabilité :** Une fois la commande validée, elle est enregistrée de manière permanente. Les détails de la commande, les mises à jour de stock et l'enregistrement du paiement survivront à toute panne du système.

```sql
-- Exemple de traitement de commande en SQL Server
BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @CommandeID INT;
    DECLARE @ProduitID INT = 101;
    DECLARE @Quantite INT = 2;

    -- 1. Vérifier et décrémenter le stock
    UPDATE Produits
    SET QuantiteStock = QuantiteStock - @Quantite
    WHERE ProduitID = @ProduitID AND QuantiteStock >= @Quantite;

    IF @@ROWCOUNT = 0
    BEGIN
        RAISERROR('Stock insuffisant pour le produit %d', 16, 1, @ProduitID);
    END;

    -- 2. Insérer la commande
    INSERT INTO Commandes (ClientID, DateCommande, Statut)
    VALUES (123, GETDATE(), 'En cours');
    SET @CommandeID = SCOPE_IDENTITY();

    -- 3. Insérer les lignes de commande
    INSERT INTO LignesCommande (CommandeID, ProduitID, Quantite, PrixUnitaire)
    SELECT @CommandeID, ProduitID, @Quantite, Prix
    FROM Produits WHERE ProduitID = @ProduitID;

    -- 4. Traiter le paiement (opération externe simulée)
    -- ... (logique de paiement)

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;
    PRINT ERROR_MESSAGE();
    -- Gérer l'erreur, par exemple, logguer et notifier l'utilisateur
END CATCH;
```

#### 3. Systèmes de Réservation de Billets (Cinéma, Avion, Événements)

**Scénario :** Un utilisateur sélectionne un siège pour un film et procède à l'achat du billet.

**Application ACID :**
*   **Atomicité :** La sélection du siège, le marquage du siège comme 
réservé" et l'enregistrement de la transaction de paiement sont atomiques. Si le paiement échoue, le siège est libéré. Si le siège est déjà pris, la transaction est annulée.
*   **Cohérence :** La contrainte d'unicité du siège pour une séance donnée est maintenue. Un siège ne peut pas être attribué à deux personnes différentes.
*   **Isolation :** Si deux utilisateurs tentent de réserver le même siège au même moment, l'isolation garantit qu'un seul réussira. L'autre transaction sera bloquée ou annulée, évitant ainsi une double réservation.
*   **Durabilité :** Une fois le billet acheté et la transaction validée, la réservation est permanente et le siège est garanti à l'utilisateur, même en cas de panne du système.

Ces exemples illustrent comment les transactions et les principes ACID sont des éléments fondamentaux pour la construction de systèmes d'information fiables et robustes dans des secteurs variés.

[^26^]: [Database Transactions Overview: From Theory to Real-World Use - Medium](https://medium.com/@franciscofrez/database-transactions-overview-from-theory-to-real-world-use-2b5bd73ce314)

### Performance Considerations

Bien que les propriétés ACID soient essentielles pour garantir l'intégrité des données, leur implémentation a un coût en termes de performance. Il est crucial de comprendre ces considérations pour optimiser les systèmes transactionnels.

#### 1. Impact des Niveaux d'Isolation

Le choix du niveau d'isolation a un impact direct et significatif sur la concurrence et la performance. Plus le niveau d'isolation est élevé (par exemple, `SERIALIZABLE`), plus les garanties de cohérence sont fortes, mais plus le SGBD doit acquérir de verrous, ce qui réduit la concurrence et peut entraîner des blocages et des interblocages. À l'inverse, un niveau d'isolation plus faible (par exemple, `READ COMMITTED`) permet une meilleure concurrence mais expose à des anomalies transactionnelles (lectures non répétables, lectures fantômes) [^17^].

**Tableau Comparatif des Niveaux d'Isolation et de leurs Anomalies :**

| Niveau d'Isolation | Dirty Read | Non-Repeatable Read | Phantom Read | Concurrence | Performance |
| :----------------- | :--------: | :-----------------: | :----------: | :---------: | :---------: |
| `READ UNCOMMITTED` | Oui        | Oui                 | Oui          | Très Élevée | Très Élevée |
| `READ COMMITTED`   | Non        | Oui                 | Oui          | Élevée      | Élevée      |
| `REPEATABLE READ`  | Non        | Non                 | Oui          | Moyenne     | Moyenne     |
| `SERIALIZABLE`     | Non        | Non                 | Non          | Faible      | Faible      |

#### 2. Coût du Verrouillage

Le verrouillage est un mécanisme coûteux. Chaque verrou acquis et libéré consomme des ressources CPU et mémoire. De plus, les verrous peuvent entraîner des situations de contention où des transactions doivent attendre la libération d'un verrou, réduisant ainsi le débit global du système. Les interblocages, bien que gérés par le SGBD, entraînent l'annulation de transactions et des réessais, ce qui gaspille des ressources [^1^].

#### 3. Overhead de la Journalisation (WAL)

La durabilité est assurée par la journalisation (Write-Ahead Logging). Chaque modification de données doit d'abord être écrite dans le journal de transactions sur un support stable avant d'être appliquée aux fichiers de données. Cette opération d'écriture sur disque (souvent séquentielle) est une surcharge nécessaire qui garantit la récupération en cas de panne. La fréquence des écritures sur disque (flushing) du journal peut être configurée, mais un flushing moins fréquent augmente le risque de perte de données en cas de panne immédiate [^11^].

#### 4. Impact des Transactions Longues

Les transactions longues peuvent avoir un impact négatif disproportionné sur la performance :

*   **Verrous prolongés :** Elles maintiennent des verrous plus longtemps, bloquant d'autres transactions.
*   **Utilisation des ressources :** Elles consomment plus de mémoire (pour les tampons, les journaux) et de CPU.
*   **Espace de journal :** Elles génèrent un volume plus important d'enregistrements de journal, ce qui peut entraîner une croissance rapide du fichier journal et des opérations de maintenance plus lourdes.
*   **Annulation coûteuse :** Un `ROLLBACK` d'une transaction longue est une opération coûteuse, car toutes les modifications doivent être défaites.

#### 5. Optimisation des Requêtes au sein des Transactions

Les requêtes au sein d'une transaction doivent être aussi optimisées que possible. Des requêtes lentes ou inefficaces prolongent la durée de la transaction, augmentant ainsi la contention et l'utilisation des ressources. L'utilisation d'index appropriés, la réécriture de requêtes complexes et l'analyse des plans d'exécution sont cruciales [^13^].

#### 6. MVCC (Multi-Version Concurrency Control)

De nombreux SGBD modernes (comme PostgreSQL, Oracle, et MySQL avec InnoDB) utilisent le MVCC pour améliorer la concurrence. Au lieu de bloquer les lecteurs, le MVCC permet aux transactions de lecture de voir une version cohérente des données sans acquérir de verrous de lecture, réduisant ainsi la contention entre lecteurs et écrivains. Cependant, le MVCC a son propre coût : il nécessite plus d'espace de stockage pour maintenir les différentes versions des lignes et peut entraîner une surcharge pour le nettoyage des anciennes versions (garbage collection) [^5^].

En conclusion, la gestion des performances des transactions est un équilibre délicat entre la garantie des propriétés ACID et la nécessité d'un système réactif. Une conception judicieuse de la base de données, un choix éclairé des niveaux d'isolation et une optimisation continue des requêtes sont essentiels.

### Scalability Considerations

L'évolutivité (scalability) des bases de données est la capacité d'un système à gérer une charge de travail croissante ou un volume de données accru sans compromettre les performances. Les principes ACID, bien que cruciaux pour l'intégrité des données, peuvent introduire des défis significatifs en matière d'évolutivité, en particulier dans les architectures distribuées [^27^].

#### 1. Conflit entre ACID et Scalabilité Horizontale

Les bases de données relationnelles traditionnelles, fortement axées sur les propriétés ACID, ont historiquement été conçues pour une **scalabilité verticale** (augmenter la puissance d'un seul serveur). La **scalabilité horizontale** (ajouter plus de serveurs) est plus complexe à réaliser tout en maintenant des garanties ACID strictes, notamment l'isolation et l'atomicité sur des transactions distribuées [^28^].

*   **Verrouillage et Contention :** Dans un système distribué, le maintien de l'isolation via le verrouillage peut entraîner une contention accrue et des interblocages à travers les nœuds, réduisant le débit et la disponibilité.
*   **Transactions Distribuées :** Comme mentionné précédemment, le protocole 2PC (Two-Phase Commit) est utilisé pour les transactions distribuées, mais il est coûteux en termes de latence et de complexité, et il peut devenir un goulot d'étranglement pour la scalabilité.

#### 2. Partitionnement et Sharding

Le **partitionnement** et le **sharding** sont des techniques utilisées pour distribuer les données sur plusieurs nœuds ou serveurs. L'objectif est d'améliorer la performance et l'évolutivité en répartissant la charge de travail et en réduisant la quantité de données qu'un seul serveur doit gérer.

*   **Partitionnement :** Divise une table logique en plusieurs partitions physiques, qui peuvent être stockées sur le même serveur ou sur des serveurs différents. Les requêtes qui accèdent à une seule partition peuvent être exécutées plus rapidement.
*   **Sharding :** Une forme de partitionnement horizontal où les lignes d'une table sont distribuées sur plusieurs bases de données ou serveurs distincts (appelés "shards"). Chaque shard est une base de données indépendante.

Lorsque les transactions opèrent entièrement au sein d'un seul shard (transactions "mono-shard"), les garanties ACID sont relativement faciles à maintenir. Cependant, les transactions qui doivent accéder à des données réparties sur plusieurs shards (transactions "cross-shard") posent des défis importants pour l'atomicité et l'isolation, nécessitant souvent des mécanismes de coordination distribués comme le 2PC, ce qui peut nuire à la performance et à la disponibilité [^29^].

#### 3. Réplication

La **réplication** consiste à maintenir plusieurs copies des données sur différents serveurs. Elle est utilisée pour :

*   **Haute Disponibilité :** Si un serveur tombe en panne, un réplica peut prendre le relais.
*   **Tolérance aux Pannes :** Protège contre la perte de données.
*   **Scalabilité en Lecture :** Les requêtes de lecture peuvent être distribuées sur plusieurs réplicas, augmentant ainsi le débit de lecture.

La réplication introduit des défis pour la **cohérence** (C) et l'**isolation** (I) des transactions. Il existe différents modèles de cohérence en réplication :

*   **Cohérence Forte (Strong Consistency) :** Toutes les copies des données sont identiques à tout moment. Cela est souvent réalisé via des protocoles de consensus (comme Paxos ou Raft) ou en rendant les transactions globales, ce qui peut être coûteux en termes de performance et de latence.
*   **Cohérence Éventuelle (Eventual Consistency) :** Les copies des données finiront par converger, mais il peut y avoir des périodes où elles sont incohérentes. Ce modèle est souvent adopté par les bases de données NoSQL pour une meilleure disponibilité et performance, mais il ne fournit pas les garanties ACID strictes.

Les SGBD relationnels qui supportent la réplication (comme PostgreSQL avec ses réplicas en streaming, MySQL avec la réplication basée sur les journaux binaires, ou SQL Server avec AlwaysOn Availability Groups) s'efforcent de maintenir une cohérence forte ou quasi-forte, mais cela implique des compromis et des configurations spécifiques.

#### 4. Bases de Données NewSQL

Pour répondre aux besoins d'évolutivité horizontale tout en conservant les garanties ACID, une nouvelle catégorie de bases de données, appelée **NewSQL**, a émergé. Ces systèmes combinent la scalabilité des bases de données NoSQL avec les propriétés transactionnelles des bases de données relationnelles. Ils utilisent souvent des architectures distribuées, des techniques de sharding avancées et des protocoles de consensus pour offrir des transactions ACID distribuées avec de meilleures performances que le 2PC traditionnel [^30^].

En résumé, l'évolutivité des systèmes transactionnels est un domaine complexe où les garanties ACID doivent être soigneusement équilibrées avec les exigences de performance et de disponibilité. Les techniques de partitionnement, de sharding et de réplication sont essentielles, mais leur implémentation doit tenir compte de la manière dont elles affectent les propriétés ACID.

[^27^]: [Scaling Transactions - YugabyteDB](https://docs.yugabyte.com/stable/explore/linear-scalability/scaling-transactions/)
[^28^]: [Understanding Horizontal Scaling in SQL Databases - Medium](https://medium.com/tuanhdotnet/secrets-to-overcoming-the-challenges-of-horizontal-scaling-in-sql-databases-0264f957039f)
[^29^]: [Misinterpreting ACID Transactions in Distributed Databases? - YugabyteDB](https://www.yugabyte.com/blog/6-signs-you-might-be-misunderstanding-acid-transactions-in-distributed-databases/)
[^30^]: [Elastic scalable transaction processing in LeanXcale - ScienceDirect](https://www.sciencedirect.com/science/article/pii/S0306437922000400)

### Security Considerations

La sécurité des transactions SQL est primordiale pour protéger l'intégrité, la confidentialité et la disponibilité des données. Les principes ACID, bien qu'ils garantissent l'intégrité transactionnelle, ne protègent pas intrinsèquement contre toutes les menaces de sécurité. Une approche proactive est nécessaire pour sécuriser les transactions et les données qu'elles manipulent.

#### 1. Injections SQL

L'**injection SQL** est l'une des vulnérabilités de sécurité les plus courantes et les plus dangereuses. Elle se produit lorsqu'un attaquant insère du code SQL malveillant dans une entrée utilisateur (par exemple, un champ de formulaire web) qui est ensuite exécutée par la base de données. Cela peut permettre à l'attaquant de contourner l'authentification, d'accéder à des données sensibles, de modifier ou de supprimer des données, voire de prendre le contrôle du serveur de base de données [^31^].

**Impact sur les Transactions :** Une injection SQL peut compromettre l'atomicité et la cohérence en permettant à un attaquant d'exécuter des opérations non autorisées au sein d'une transaction, ou de manipuler des transactions existantes pour des objectifs malveillants (par exemple, annuler des transactions légitimes ou valider des transactions frauduleuses).

**Prévention :**
*   **Requêtes Paramétrées (Prepared Statements) :** C'est la méthode la plus efficace. Utilisez des requêtes paramétrées ou des procédures stockées avec des paramètres pour toutes les entrées utilisateur. Cela sépare le code SQL des données d'entrée, empêchant l'interprétation des données comme du code [^32^].
*   **Validation des Entrées :** Validez et nettoyez toutes les entrées utilisateur côté application pour s'assurer qu'elles respectent le format attendu et ne contiennent pas de caractères suspects.
*   **Principe du Moindre Privilège :** Les comptes utilisateurs de la base de données utilisés par les applications ne devraient avoir que les privilèges minimaux nécessaires pour effectuer leurs tâches. Par exemple, un utilisateur qui ne fait que lire des données ne devrait pas avoir de privilèges d'écriture ou de suppression [^33^].

#### 2. Gestion des Privilèges et des Rôles

Une gestion rigoureuse des **privilèges** et des **rôles** est essentielle pour contrôler qui peut exécuter quelles opérations sur la base de données. Le **principe du moindre privilège (Principle of Least Privilege - PoLP)** doit être appliqué : chaque utilisateur ou application ne doit disposer que des droits strictement nécessaires à l'accomplissement de ses fonctions [^33^].

**Impact sur les Transactions :** Des privilèges excessifs peuvent permettre à un utilisateur malveillant ou à une application compromise d'exécuter des transactions non autorisées, de modifier des données critiques ou de contourner les contrôles d'intégrité.

**Prévention :**
*   **Rôles Granulaires :** Créez des rôles spécifiques avec des ensembles de privilèges bien définis et attribuez ces rôles aux utilisateurs ou aux applications.
*   **Audit Régulier :** Auditez régulièrement les privilèges accordés pour s'assurer qu'ils sont toujours appropriés et qu'il n'y a pas de droits excessifs.
*   **Séparation des Tâches :** Séparez les rôles et les responsabilités pour éviter qu'une seule entité n'ait un contrôle total sur les données et les transactions.

#### 3. Chiffrement des Données

Le **chiffrement** protège la confidentialité des données, à la fois au repos (données stockées sur disque) et en transit (données échangées sur le réseau). Bien que le chiffrement n'affecte pas directement les propriétés ACID, il est une couche de sécurité essentielle pour les données sensibles.

**Impact sur les Transactions :** Le chiffrement garantit que même si un attaquant accède aux fichiers de la base de données ou intercepte le trafic réseau, les données restent illisibles et inutilisables sans la clé de déchiffrement.

**Prévention :**
*   **Chiffrement au Repos (Transparent Data Encryption - TDE) :** De nombreux SGBD (SQL Server, Oracle) offrent des fonctionnalités de chiffrement transparent des données qui chiffrent les fichiers de la base de données au niveau du stockage. Cela protège les données contre l'accès non autorisé au niveau du système de fichiers [^34^].
*   **Chiffrement au Niveau des Colonnes :** Pour les données extrêmement sensibles, un chiffrement au niveau des colonnes peut être implémenté, où des colonnes spécifiques sont chiffrées individuellement.
*   **Chiffrement en Transit (SSL/TLS) :** Utilisez des connexions chiffrées (SSL/TLS) entre les applications et la base de données pour protéger les données pendant leur transfert sur le réseau.

#### 4. Audit et Journalisation

L'**audit** et la **journalisation** des activités de la base de données sont cruciaux pour la détection des intrusions, la conformité réglementaire et l'analyse forensique. En enregistrant qui a fait quoi, quand et où, il est possible de détecter des comportements suspects et de retracer les actions en cas d'incident de sécurité.

**Impact sur les Transactions :** Une journalisation détaillée peut aider à identifier les transactions frauduleuses ou les tentatives d'accès non autorisées, même si elles ont été annulées.

**Prévention :**
*   **Journalisation des Accès :** Enregistrez toutes les tentatives de connexion, les succès et les échecs.
*   **Journalisation des Modifications :** Enregistrez les modifications apportées aux données critiques, y compris l'utilisateur qui a effectué la modification et l'heure.
*   **Surveillance en Temps Réel :** Utilisez des outils de surveillance pour détecter les activités anormales ou les schémas d'accès suspects.

En intégrant ces considérations de sécurité dans la conception et la gestion des systèmes de bases de données, il est possible de renforcer la protection des transactions et des données, complétant ainsi les garanties d'intégrité offertes par les principes ACID.

[^31^]: [SQL Injection - OWASP Foundation](https://owasp.org/www-community/attacks/SQL_Injection)
[^32^]: [SQL Injection - SQL Server](https://learn.microsoft.com/en-us/sql/relational-databases/security/sql-injection?view=sql-server-ver17)
[^33^]: [Database Security - GeeksforGeeks](https://www.geeksforgeeks.org/dbms/database-security/)
[^34^]: [Top 10 security considerations for your SQL Server instances - SQLShack](https://www.sqlshack.com/top-10-security-considerations-sql-server-instances/)

### Production Recommendations

Pour les environnements de production, la gestion des transactions SQL et le respect des principes ACID sont critiques. Les recommandations suivantes visent à garantir la stabilité, la performance et la sécurité des systèmes de bases de données en production.

#### 1. Surveillance et Alertes Proactives

Implémentez une **surveillance robuste** des bases de données pour détecter les problèmes liés aux transactions avant qu'ils n'affectent les utilisateurs. Surveillez les métriques clés telles que :

*   **Durée des transactions :** Identifiez les transactions longues qui pourraient bloquer d'autres processus.
*   **Nombre de verrous et de blocages :** Détectez les goulots d'étranglement de concurrence.
*   **Taux d'interblocages :** Analysez la fréquence et les causes des interblocages.
*   **Utilisation du journal de transactions :** Surveillez la croissance du journal pour éviter les saturations.
*   **Erreurs transactionnelles :** Suivez les `ROLLBACK` et les erreurs pour identifier les problèmes applicatifs ou de base de données.

Configurez des **alertes proactives** pour notifier les administrateurs en cas de dépassement de seuils ou d'événements critiques (par exemple, un nombre élevé d'interblocages, un journal de transactions presque plein) [^35^].

#### 2. Gestion des Interblocages et des Blocages

Les interblocages et les blocages sont inévitables dans les systèmes concurrents. En production, il est essentiel d'avoir une stratégie claire pour les gérer :

*   **Configuration du SGBD :** Configurez le SGBD pour détecter et résoudre les interblocages (par exemple, `DEADLOCK_PRIORITY` dans SQL Server). Le SGBD choisira une victime à annuler pour briser l'interblocage.
*   **Logique de Réessai (Retry Logic) :** Implémentez une logique de réessai côté application pour les transactions qui échouent en raison d'interblocages ou d'autres erreurs transitoires. Utilisez un délai exponentiel pour éviter de surcharger la base de données [^18^].
*   **Analyse des Causes Racines :** Utilisez les outils de surveillance et les journaux du SGBD pour analyser les causes des interblocages et des blocages fréquents. Cela peut révéler des problèmes de conception de requêtes, d'indexation ou de niveaux d'isolation.

#### 3. Optimisation Continue des Requêtes et des Index

Les performances des transactions dépendent fortement de l'efficacité des requêtes qu'elles contiennent. En production, une **optimisation continue** est nécessaire :

*   **Analyse des Plans d'Exécution :** Examinez régulièrement les plans d'exécution des requêtes lentes pour identifier les goulots d'étranglement.
*   **Indexation Appropriée :** Assurez-vous que les index sont correctement conçus et utilisés. Des index manquants ou mal conçus peuvent entraîner des analyses de table complètes coûteuses, prolongeant la durée des transactions.
*   **Réécriture de Requêtes :** Réécrivez les requêtes inefficaces pour améliorer leur performance.

#### 4. Gestion de la Taille du Journal de Transactions

Le journal de transactions est vital pour la durabilité et la récupération. Une gestion appropriée de sa taille est cruciale en production :

*   **Sauvegardes Régulières :** Effectuez des sauvegardes régulières du journal de transactions pour tronquer le journal et libérer de l'espace (pour les SGBD qui le permettent, comme SQL Server). Sans sauvegardes, le journal peut croître indéfiniment.
*   **Taille et Emplacement :** Configurez la taille initiale et la croissance automatique du journal de manière appropriée. Placez le journal sur un disque rapide et séparé des fichiers de données pour optimiser les performances d'écriture [^36^].

#### 5. Tests de Charge et de Concurrence

Avant de déployer une application en production, effectuez des **tests de charge et de concurrence** rigoureux. Ces tests simulent des scénarios réels d'utilisation pour :

*   **Identifier les goulots d'étranglement :** Révélez les problèmes de performance et de concurrence sous forte charge.
*   **Valider les niveaux d'isolation :** Assurez-vous que les niveaux d'isolation choisis maintiennent la cohérence des données sans dégrader excessivement les performances.
*   **Tester la gestion des erreurs :** Vérifiez que la logique de gestion des erreurs et de réessai fonctionne correctement en cas de défaillance.

#### 6. Stratégie de Sauvegarde et de Récupération

Une **stratégie de sauvegarde et de récupération** bien définie est essentielle pour garantir la durabilité des données. Cela inclut :

*   **Sauvegardes Complètes, Différentielles et de Journaux :** Mettez en place un calendrier de sauvegardes régulières.
*   **Tests de Récupération :** Testez régulièrement les processus de récupération pour s'assurer qu'ils fonctionnent comme prévu en cas de sinistre.
*   **RPO (Recovery Point Objective) et RTO (Recovery Time Objective) :** Définissez des objectifs clairs pour la perte de données maximale acceptable et le temps de récupération maximal.

En suivant ces recommandations, les organisations peuvent s'assurer que leurs systèmes de bases de données en production sont résilients, performants et capables de maintenir les garanties ACID même sous des charges importantes.

[^35^]: [SQL Server Security Best Practices - Microsoft Learn](https://learn.microsoft.com/en-us/sql/relational-databases/security/sql-server-security-best-practices?view=sql-server-ver17)
[^36^]: [Recommended SQL Server transaction logs settings for ephemeral databases - DBA Stack Exchange](https://dba.stackexchange.com/questions/286020/recommended-sql-server-transaction-logs-settings-for-ephemeral-databases)

### Official References

Pour une compréhension approfondie et des détails spécifiques à chaque implémentation, il est recommandé de consulter les documentations officielles des systèmes de gestion de bases de données (SGBD) et les standards SQL.

*   **ISO/ANSI SQL Standard :** Les spécifications complètes des standards ISO/ANSI SQL sont des documents payants et ne sont pas librement accessibles en ligne. Cependant, les concepts ACID et les comportements transactionnels sont définis dans ces standards, et les SGBD s'efforcent de s'y conformer. Des résumés et des interprétations sont souvent disponibles dans des publications académiques et des articles techniques.

*   **PostgreSQL :**
    *   [Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
    *   [Chapter 13. Concurrency Control](https://www.postgresql.org/docs/current/mvcc-intro.html)

*   **MySQL (InnoDB) :**
    *   [17.2 InnoDB and the ACID Model](https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html)
    *   [15.3.1 START TRANSACTION, COMMIT, and ROLLBACK Syntax](https://dev.mysql.com/doc/refman/8.0/en/commit.html)

*   **SQL Server :**
    *   [Transactions (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/transactions-transact-sql?view=sql-server-ver17)
    *   [Transaction Locking and Row Versioning Guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide?view=sql-server-ver17)

*   **Oracle Database :**
    *   [About Transactions](https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/ABOUT-TRANSACTIONS.html)
    *   [Transaction Management](https://docs.oracle.com/en/database/oracle/oracle-database/23/adgrm/transaction-management.html)

*   **SQLite :**
    *   [Transactions](https://www.sqlite.org/lang_transaction.html)
    *   [Atomic Commit in SQLite](https://www.sqlite.org/atomiccommit.html)
