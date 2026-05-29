# SQLite
## Virtual Tables and External Data Integration

### Overview
Le mécanisme de tables virtuelles (Virtual Tables) est l'une des fonctionnalités d'extension les plus puissantes de SQLite [1]. Il permet d'interroger des sources de données externes et arbitraires (telles que des fichiers CSV, des fichiers JSON, des API web, ou des index de recherche complexes) en utilisant la syntaxe SQL standard, comme s'il s'agissait de tables physiques stockées dans la base de données [1] [2].

### Core Concepts and Terminology
* **Virtual Table (Table virtuelle)** : Un objet de schéma qui ressemble à une table classique mais dont le comportement et l'accès aux données sont délégués à un module de code C personnalisé [1].
* **Virtual Table Module (Module de table virtuelle)** : Le code C enregistré auprès de la connexion SQLite qui implémente l'interface de programmation (API) requise pour manipuler la table virtuelle [1].
* **EPG (Eponymous-only Virtual Table)** : Une table virtuelle qui n'a pas besoin d'être créée explicitement via `CREATE VIRTUAL TABLE` ; elle existe automatiquement sous la forme d'une fonction de table (comme `json_each` ou `generate_series`) [1].
* **xBestIndex / xFilter** : Les fonctions clés de l'interface C que le module de table virtuelle doit implémenter pour communiquer ses capacités d'indexation au Query Planner de SQLite [1].

### Virtual Tables Mechanism and API
Une table virtuelle est créée à l'aide de l'instruction `CREATE VIRTUAL TABLE` en spécifiant le nom du module d'extension qui va la gérer [1] :
```sql
CREATE VIRTUAL TABLE temp_csv USING csv(filename='data.csv');
```
Lorsque SQLite rencontre cette instruction, il appelle la fonction d'initialisation du module `csv` enregistré [1].

#### L'Interface de Programmation (API) C des Tables Virtuelles
Pour créer un module de table virtuelle, un développeur doit définir une structure `sqlite3_module` contenant des pointeurs vers plusieurs fonctions de rappel (callbacks) [1] :
* **`xCreate` / `xConnect`** : Appelé lors de la création ou de la connexion à la table virtuelle pour définir le schéma de la table à l'aide de `sqlite3_declare_vtab()` [1].
* **`xBestIndex`** : Appelé par le Query Planner lors de la compilation d'une requête [1]. Cette fonction permet au module d'analyser les clauses `WHERE` et `ORDER BY` et d'indiquer s'il possède un moyen rapide d'accéder aux données (par exemple, s'il peut effectuer une recherche directe par clé au lieu d'un balayage complet) [1].
* **`xFilter`** : Démarre une recherche ou un balayage en transmettant les paramètres de recherche identifiés par `xBestIndex` [1].
* **`xNext`** : Avance le curseur vers la ligne de données suivante [1].
* **`xColumn`** : Extrait la valeur d'une colonne spécifique pour la ligne courante [1].
* **`xRowid`** : Extrait le `rowid` de la ligne courante [1].

Grâce à cette API, SQLite peut optimiser les requêtes sur les tables virtuelles de la même manière que sur les tables physiques. Par exemple, si vous effectuez une jointure entre une table physique et une table virtuelle CSV, le Query Planner peut utiliser `xBestIndex` pour passer les clés de jointure directement au module CSV afin d'éviter de lire l'intégralité du fichier CSV en mémoire [1].

### Common Built-in Virtual Table Modules
SQLite intègre plusieurs modules de tables virtuelles indispensables en production [1] [2] :
* **FTS5 (Full-Text Search)** : Un moteur de recherche plein texte hautement performant qui permet d'effectuer des recherches par mots-clés complexes sur de grands volumes de texte [3].
* **R-Tree** : Un index spatial spécialisé conçu pour optimiser les requêtes géographiques et multidimensionnelles (recherche de points dans un rectangle) [1].
* **DBSTAT** : Une table virtuelle système qui permet d'inspecter l'utilisation physique des pages de la base de données directement en SQL [1].

### Best Practices and Production Recommendations
* **Utiliser les tables virtuelles pour les migrations de données** : Si vous devez importer des fichiers plats (CSV, JSON), utilisez les modules virtuels correspondants (comme `csv` ou `json_tree`) pour lire et insérer les données directement en SQL (`INSERT INTO table SELECT * FROM csv_table;`). C'est beaucoup plus rapide et robuste que d'écrire un script de parsing externe.
* **Sécuriser le chargement d'extensions** : Les tables virtuelles personnalisées sont souvent chargées sous forme d'extensions dynamiques (`.so` ou `.dll`). Pour des raisons de sécurité, le chargement d'extensions dynamiques est désactivé par défaut dans SQLite [4]. Si vous devez l'activer, utilisez `sqlite3_db_config(db, SQLITE_DBCONFIG_ENABLE_LOAD_EXTENSION, 1, NULL)` dans votre code d'application et désactivez-le immédiatement après avoir chargé vos modules de confiance [4].

### Common Mistakes
* **Croire que les tables virtuelles supportent toutes les opérations** : Tenter d'effectuer des transactions complexes ou des écritures sur des tables virtuelles dont le module sous-jacent a été codé en lecture seule. Cela provoquera des erreurs système inattendues.
* **Ignorer les fuites de mémoire dans les modules personnalisés** : Écrire un module de table virtuelle personnalisé en C sans libérer proprement les structures de données dans les fonctions `xClose` ou `xDestroy`, ce qui peut saturer la mémoire de l'application hôte lors de requêtes répétées.

### References
[1] Virtual Tables. https://sqlite.org/vtab.html  
[2] Architecture of SQLite (Virtual Tables). https://sqlite.org/arch.html  
[3] SQLite FTS5 Extension. https://sqlite.org/fts5.html  
[4] Defense Against The Dark Arts (Loading extensions). https://sqlite.org/security.html
