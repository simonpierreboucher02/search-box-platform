# SQLite
## Views, Triggers, and Constraints

### Overview
SQLite fournit un support complet pour les fonctionnalités de modélisation relationnelle avancées telles que les vues, les déclencheurs (triggers) et les contraintes d'intégrité [1]. Ces outils permettent de déporter la logique de validation et de cohérence des données directement au sein du moteur de base de données, garantissant que l'intégrité de la base de données est préservée indépendamment de l'application cliente qui s'y connecte [1] [2].

### Core Concepts and Terminology
* **View (Vue)** : Une table virtuelle définie par une requête `SELECT` stockée dans le schéma [1]. Les vues facilitent la lecture des données en masquant la complexité des jointures, mais elles sont strictement en lecture seule dans SQLite (sauf si elles sont associées à des déclencheurs `INSTEAD OF`) [1].
* **Trigger (Déclencheur)** : Un bloc d'instructions SQL exécuté automatiquement par SQLite en réponse à des événements spécifiques d'écriture (`INSERT`, `UPDATE`, `DELETE`) sur une table [1].
* **Constraints (Contraintes d'intégrité)** : Règles définies sur les colonnes ou les tables (comme `NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`) qui rejettent automatiquement toute modification non conforme [1].

### Views, Triggers, and Constraints Details

#### 1. Les Vues (Views)
Dans SQLite, les vues sont de simples alias pour des requêtes `SELECT`. Elles ne stockent pas de données physiques sur le disque (ce ne sont pas des vues matérialisées).
* Pour rendre une vue modifiable, vous pouvez créer un déclencheur de type `INSTEAD OF` [1]. Ce déclencheur intercepte les requêtes d'écriture dirigées vers la vue et exécute à la place des écritures appropriées sur les tables sous-jacentes.

#### 2. Les Déclencheurs (Triggers)
Les déclencheurs peuvent être configurés pour s'exécuter `BEFORE` (avant), `AFTER` (après) ou `INSTEAD OF` (à la place de) l'événement déclencheur [1].
* **Accès aux valeurs** : Au sein du code d'un déclencheur, vous pouvez accéder aux anciennes valeurs de la ligne à l'aide de la pseudo-table `OLD` (pour `UPDATE` et `DELETE`) et aux nouvelles valeurs à l'aide de `NEW` (pour `INSERT` et `UPDATE`) [1].
* **Triggers récursifs** : SQLite supporte les déclencheurs récursifs (par exemple, un déclencheur sur la table A qui modifie la table B, ce qui déclenche une modification en retour sur la table A). Ce comportement est désactivé par défaut pour éviter les boucles infinies, mais peut être activé via `PRAGMA recursive_triggers = ON;` [3].

#### 3. Les Contraintes d'Intégrité
SQLite valide les contraintes d'intégrité lors de chaque opération d'écriture :
* **NOT NULL** : Rejette l'insertion de valeurs `NULL` [1].
* **UNIQUE** : Garantit qu'aucune valeur en double n'existe dans la colonne (implémenté en créant automatiquement un index unique sous-jacent) [1].
* **CHECK** : Permet de définir des règles de validation complexes basées sur des expressions logiques [1]. Par exemple, `CHECK(age >= 18)` empêche l'insertion de mineurs.
* **FOREIGN KEY** : Garantit l'intégrité référentielle entre deux tables [1]. SQLite supporte les actions en cascade (`ON DELETE CASCADE`, `ON UPDATE CASCADE`) [1].

### Best Practices and Production Recommendations
* **Activer impérativement les clés étrangères** : Pour des raisons de compatibilité historique, SQLite n'active pas la vérification des clés étrangères par défaut [1]. Vous devez exécuter la commande suivante immédiatement après chaque ouverture de connexion à la base de données :
  ```sql
  PRAGMA foreign_keys = ON;
  ```
* **Utiliser les contraintes `CHECK` pour valider les types dynamiques** : Si vous n'utilisez pas de tables `STRICT`, utilisez des contraintes `CHECK` combinées avec la fonction `typeof()` pour garantir la cohérence des types [4]. Par exemple, `CHECK(typeof(age) = 'integer')` empêchera de stocker du texte dans la colonne `age`.
* **Exploiter `INSTEAD OF` pour l'abstraction** : Créez des vues claires pour votre application et utilisez des déclencheurs `INSTEAD OF` pour gérer les écritures complexes. Cela permet de modifier la structure physique de vos tables sous-jacentes à l'avenir sans jamais casser l'API SQL lue par votre application.

### Common Mistakes
* **Créer des déclencheurs avec des effets de bord infinis** : Écrire des déclencheurs complexes sans limiter leur exécution, provoquant des erreurs de débordement de pile (`SQLITE_LIMIT_TRIGGER_DEPTH` dépassée) [5].
* **Ignorer que les clés étrangères sont désactivées** : Croire que vos données sont protégées par vos contraintes `FOREIGN KEY` alors que vous avez oublié d'exécuter `PRAGMA foreign_keys = ON;` dans votre code d'initialisation de connexion, ce qui permet l'insertion d'orphelins ou la suppression de parents sans cascade.

### References
[1] SQLite Documentation (SQL Syntax). https://sqlite.org/docs.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] Pragma statements supported by SQLite. https://sqlite.org/pragma.html  
[4] Datatypes In SQLite. https://sqlite.org/datatype3.html  
[5] Limits In SQLite. https://sqlite.org/limits.html
