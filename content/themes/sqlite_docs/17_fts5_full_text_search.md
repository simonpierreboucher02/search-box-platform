# SQLite
## FTS5 (Full-Text Search)

### Overview
FTS5 est une extension de table virtuelle intégrée à SQLite qui fournit des fonctionnalités de recherche plein texte (Full-Text Search) extrêmement rapides et avancées, comparables à celles de moteurs dédiés comme Elasticsearch ou Lucene, mais avec une empreinte mémoire et une complexité d'administration infiniment moindres [1] [2]. FTS5 permet de chercher des mots ou des expressions au sein de grands volumes de texte en gérant la tokenisation, le stemming et le calcul de pertinence [1].

### Core Concepts and Terminology
* **FTS5 Virtual Table** : Une table virtuelle créée à l'aide du module `fts5` pour stocker et indexer les documents textuels [1].
* **Tokenizer (Analyseur lexical)** : Le composant chargé de découper le texte brut en unités lexicales individuelles (tokens) pour l'indexation et la recherche [1]. Les tokenizers intégrés incluent `unicode61` (par défaut), `ascii` et `porter` (pour le stemming en anglais) [1].
* **Inverted Index (Index inversé)** : La structure physique interne gérée par FTS5 qui associe chaque mot unique à la liste des documents et des positions où il apparaît [1] [3].
* **BM25** : L'algorithme de classement statistique standard utilisé par FTS5 pour calculer un score de pertinence pour chaque document correspondant à une recherche [1].

### FTS5 Mechanisms and Syntax

#### Création et Configuration d'une Table FTS5
Pour indexer du texte, vous devez créer une table virtuelle FTS5 [1] :
```sql
CREATE VIRTUAL TABLE articles_fts USING fts5(
    title,
    content,
    tokenize="unicode61 remove_diacritics 1"
);
```
* Les colonnes d'une table FTS5 n'ont pas d'affinité de type ; elles sont optimisées pour stocker du texte [1].
* Le tokenizer `unicode61` avec l'option `remove_diacritics 1` (par défaut) garantit que les recherches sont insensibles aux accents (par exemple, chercher `'ete'` retournera les documents contenant `'été'`) [1].

#### Syntaxe des requêtes de recherche (Match)
Les recherches s'effectuent à l'aide de l'opérateur de correspondance `MATCH` [1] :
```sql
-- Recherche simple
SELECT * FROM articles_fts WHERE articles_fts MATCH 'base de données';

-- Recherche par préfixe (commence par)
SELECT * FROM articles_fts WHERE articles_fts MATCH 'sql*';

-- Recherche d'expression exacte
SELECT * FROM articles_fts WHERE articles_fts MATCH '"moteur de recherche"';

-- Recherche de proximité (mots distants de moins de 3 mots)
SELECT * FROM articles_fts WHERE articles_fts MATCH 'NEAR(sqlite transactions, 3)';

-- Combinaisons logiques (AND, OR, NOT)
SELECT * FROM articles_fts WHERE articles_fts MATCH 'sqlite AND NOT mysql';
```

#### Tri par pertinence (BM25)
FTS5 intègre la fonction de calcul de score `bm25()` [1]. Plus le score retourné est bas (plus il est négatif), plus le document est jugé pertinent par rapport à la recherche [1] :
```sql
SELECT title, bm25(articles_fts) AS score 
FROM articles_fts 
WHERE articles_fts MATCH 'sqlite' 
ORDER BY score ASC;
```

### External Content Tables (Tables de contenu externe)
Par défaut, une table FTS5 stocke une copie complète du texte indexé pour pouvoir afficher les résultats ou générer des extraits (snippets) [1]. Cela double l'espace disque consommé.
Pour éviter cela, FTS5 propose les **External Content Tables** [1]. La table FTS5 n'enregistre alors que l'index inversé et pointe vers une table SQLite classique pour récupérer le texte d'origine [1] :
```sql
-- Table physique d'origine
CREATE TABLE articles(id INTEGER PRIMARY KEY, title TEXT, content TEXT);

-- Table FTS5 liée
CREATE VIRTUAL TABLE articles_fts USING fts5(
    title,
    content,
    content='articles',
    content_rowid='id'
);
```
* **Surcharge** : En mode contenu externe, vous devez maintenir la cohérence de l'index manuellement à l'aide de déclencheurs (triggers) qui insèrent, mettent à jour ou suppriment les entrées dans la table FTS5 à chaque modification de la table physique d'origine [1].

### Best Practices and Production Recommendations
* **Utiliser les triggers pour synchroniser le contenu externe** : Si vous optez pour une table FTS5 à contenu externe, créez systématiquement les déclencheurs de synchronisation automatique pour éviter que votre index de recherche ne devienne obsolète ou désaligné par rapport à vos données réelles [1].
* **Exploiter les fonctions auxiliaires** : Utilisez les fonctions intégrées `highlight()` (pour entourer les mots recherchés de balises HTML comme `<b>`) et `snippet()` (pour extraire un court paragraphe de contexte autour du mot trouvé) pour offrir une expérience utilisateur professionnelle de type moteur de recherche [1].
* **Optimiser l'index FTS5** : Après des écritures massives, l'index FTS5 peut être fragmenté en plusieurs segments physiques sous-jacents [1]. Exécutez la commande d'optimisation suivante pour fusionner ces segments et restaurer des performances de recherche maximales :
  ```sql
  INSERT INTO articles_fts(articles_fts) VALUES('optimize');
  ```

### Common Mistakes
* **Oublier de synchroniser les tables de contenu externe** : Modifier la table physique d'origine sans mettre à jour la table FTS5 correspondante, provoquant des erreurs de recherche ou des résultats pointant vers des lignes inexistantes.
* **Rechercher des mots vides (Stop words) sans tokenizer adapté** : Tenter d'indexer des millions de petits mots de liaison sans filtrage, ce qui gonfle inutilement la taille de l'index inversé sur le disque.

### References
[1] SQLite FTS5 Extension. https://sqlite.org/fts5.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html  
[3] Exploring SQLite's Internals. https://www.bswanson.dev/blog/exploring-sqlite-internals/
