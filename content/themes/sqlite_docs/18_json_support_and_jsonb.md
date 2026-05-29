# SQLite
## JSON Support and JSONB

### Overview
Le support des données au format JSON est devenu un standard incontournable pour les bases de données relationnelles modernes, permettant de combiner la rigueur du modèle relationnel avec la flexibilité du modèle orienté document (NoSQL) [1]. SQLite intègre un ensemble complet de fonctions et d'opérateurs JSON directement dans son noyau depuis la version 3.38.0 [1]. Plus récemment, la version 3.45.0 a introduit **JSONB**, une réécriture binaire interne du format JSON qui offre des gains de performance et d'espace disque majeurs [1].

### Core Concepts and Terminology
* **JSON Text (JSON RFC 8259)** : La représentation textuelle standard de données structurées sous forme de chaînes de caractères [1].
* **JSONB** : Le format binaire propriétaire de SQLite pour stocker des données JSON de manière pré-analysée, évitant ainsi de devoir parser le texte à chaque lecture ou modification [1].
* **JSON Path (Chemin JSON)** : Une syntaxe simplifiée (commençant par `$` suivi de sélecteurs comme `$.user.id` ou `$[0]`) pour cibler un élément précis au sein d'une structure JSON [1].
* **Eponymous Virtual Tables (json_each / json_tree)** : Fonctions de table virtuelles qui permettent de décomposer (aplatir) un tableau ou un objet JSON en lignes et colonnes SQL exploitables par des jointures [1].

### JSON Functions and Operators

#### Extraction de données JSON
SQLite propose deux opérateurs principaux pour extraire des valeurs d'une structure JSON [1] :
* **L'opérateur `->`** : Extrait une sous-structure JSON (le résultat retourné est lui-même du JSON ou du JSONB) [1].
* **L'opérateur `->>`** : Extrait la valeur SQL brute sous-jacente (le résultat retourné est converti en `TEXT`, `INTEGER`, `REAL` ou `NULL` selon le type JSON d'origine) [1].

Exemple d'utilisation :
```sql
-- Soit la colonne 'data' contenant : '{"name": "Alice", "skills": ["SQL", "C"]}'
SELECT 
    data -> '$.skills' AS json_array,       -- Retourne '["SQL", "C"]' (TEXT)
    data ->> '$.name' AS raw_name           -- Retourne 'Alice' (TEXT brut)
FROM users;
```

#### Fonctions de modification et de création
* **`json_object(...)` / `json_array(...)`** : Permettent de construire dynamiquement des structures JSON à partir de valeurs SQL [1].
* **`json_insert(...)` / `json_replace(...)` / `json_set(...)`** : Permettent d'ajouter, remplacer ou modifier des valeurs à des chemins spécifiques au sein d'une structure JSON existante [1].

### JSONB : Le Format Binaire Haute Performance
Le stockage de JSON sous forme de texte brut présente un inconvénient majeur : chaque fois que SQLite doit lire ou modifier une clé (ex: `data->>'$.name'`), il doit exécuter un analyseur syntaxique (parser) pour décoder l'intégralité de la chaîne JSON, ce qui consomme du temps CPU [1].

Pour résoudre ce problème, SQLite a introduit **JSONB** [1].
* **Structure physique** : JSONB convertit l'arbre JSON en une suite de multiplets binaires compacts où les clés et les valeurs sont stockées avec leur longueur précalculée [1].
* **Performances** : Les opérations de lecture et de mise à jour sur des colonnes stockées au format JSONB sont généralement **2 à 4 fois plus rapides** que sur du JSON textuel, et l'espace disque consommé est souvent réduit car les espaces vides et les caractères de formatage (accolades, guillemets répétitifs) sont éliminés [1].
* **Transparence** : Toutes les fonctions JSON de SQLite acceptent indifféremment du JSON textuel ou du JSONB en entrée [1]. Si vous passez du JSONB à une fonction comme `json_extract`, elle s'exécutera instantanément sans étape de parsing préalable [1].

```sql
-- Stocker du JSONB (la fonction jsonb() convertit le texte en binaire)
INSERT INTO logs(payload) VALUES(jsonb('{"status": "ok", "code": 200}'));

-- Lire du JSONB (retourne automatiquement du texte pour l'affichage)
SELECT json(payload) FROM logs;
```

### Best Practices and Production Recommendations
* **Utiliser systématiquement JSONB pour le stockage** : Pour toutes vos colonnes contenant des données semi-structurées, utilisez la fonction `jsonb()` lors de l'insertion pour stocker les données au format binaire [1]. Déclarez la colonne avec un type `BLOB` (car JSONB est une structure binaire) [1].
* **Créer des index sur les clés JSON** : Vous pouvez optimiser les recherches sur vos documents JSON en créant des index sur des expressions ciblant des clés spécifiques [1] :
  ```sql
  CREATE INDEX idx_logs_status ON logs(payload ->> '$.status');
  ```
  La requête `SELECT * FROM logs WHERE payload ->> '$.status' = 'error';` utilisera cet index de manière optimale.
* **Exploiter `json_each` pour les recherches dans les tableaux** : Si vous stockez des tableaux de valeurs (comme des tags) dans vos documents JSON, utilisez la table virtuelle `json_each` pour effectuer des jointures et des filtres complexes [1] :
  ```sql
  SELECT users.id 
  FROM users, json_each(users.data, '$.tags') 
  WHERE json_each.value = 'premium';
  ```

### Common Mistakes
* **Confondre les opérateurs `->` et `->>`** : Utiliser `->` au lieu de `->>` dans une clause `WHERE` de comparaison de chaînes de caractères. L'opérateur `->` retourne la chaîne avec ses guillemets JSON (ex: `'"Alice"'`), ce qui fera échouer la comparaison avec une chaîne brute (ex: `'Alice'`).
* **Stocker du JSONB dans une colonne d'affinité TEXT** : Si vous stockez du JSONB dans une colonne déclarée comme `TEXT`, SQLite tentera de convertir les octets binaires en chaîne de caractères UTF-8 valide, ce qui peut altérer ou corrompre les données binaires du JSONB. Utilisez toujours l'affinité `BLOB` (ou déclarez simplement la colonne sans type) pour stocker du JSONB [1].

### References
[1] JSON Functions And Operators. https://sqlite.org/json1.html
