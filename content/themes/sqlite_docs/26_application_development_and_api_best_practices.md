# SQLite
## Application Development and API Best Practices

### Overview
Développer des applications robustes et performantes avec SQLite nécessite de comprendre comment interagir correctement avec son interface de programmation (API) C [1]. Que vous écriviez du code C/C++ natif ou que vous utilisiez des wrappers de haut niveau dans des langages comme Python, Java, Go ou Rust, le respect des bonnes pratiques d'utilisation de l'API de SQLite est indispensable pour éviter les fuites de mémoire, les verrous bloquants et les failles de sécurité [1] [2].

### Core Concepts and Terminology
* **Connection Handle (`sqlite3*`)** : L'objet représentant la connexion physique à la base de données. C'est le point d'entrée de toutes les opérations [1].
* **Statement Handle (`sqlite3_stmt*`)** : L'objet représentant une requête SQL compilée (requête préparée) prête à être exécutée [1].
* **Parameter Binding (Liaison de paramètres)** : Le processus consistant à injecter des variables dynamiques de manière sécurisée dans une requête préparée à l'aide de marqueurs de substitution (comme `?` ou `:name`) [1].
* **Step Execution (`sqlite3_step`)** : La fonction qui exécute ou avance l'évaluation d'une requête préparée pour retourner les lignes de résultats une par une [1].

### The Core C API Workflow
Toute interaction avec SQLite via son API C native suit un cycle de vie rigoureux en 5 étapes [1] :

```
[1. sqlite3_open_v2()]  --> Ouvre la connexion physique
         |
         v
[2. sqlite3_prepare_v2()] --> Compile le SQL en bytecode (sqlite3_stmt)
         |
         v
[3. sqlite3_bind_*()]   --> Lie de manière sécurisée les paramètres utilisateur
         |
         v
[4. sqlite3_step()]     --> Évalue la requête (boucle pour SELECT, unique pour INSERT/UPDATE)
         |
         v
[5. sqlite3_finalize()] --> Libère la mémoire de la requête préparée
         |
         v
[6. sqlite3_close()]    --> Ferme proprement la connexion physique
```

#### 1. Ouverture de la connexion (`sqlite3_open_v2`)
Privilégiez toujours l'utilisation de `sqlite3_open_v2()` plutôt que la fonction obsolète `sqlite3_open()` [1]. Elle vous permet de spécifier des drapeaux de configuration précis, tels que :
* `SQLITE_OPEN_READWRITE` : Ouvre la base en lecture/écriture.
* `SQLITE_OPEN_CREATE` : Crée le fichier de base de données s'il n'existe pas.
* `SQLITE_OPEN_NOMUTEX` : Ouvre la connexion en mode multi-thread non sérialisé (plus rapide si vous gérez l'accès concurrent vous-même).

#### 2. Compilation de la requête (`sqlite3_prepare_v2`)
Cette fonction compile la chaîne de caractères SQL en bytecode interne et l'enregistre dans un objet `sqlite3_stmt` [1]. Utilisez toujours la version `_v2` de cette API, car elle intègre des mécanismes de gestion automatique des modifications de schémas (si le schéma change, SQLite recompile la requête de manière transparente lors du prochain appel à `sqlite3_step`) [1].

#### 3. Liaison des paramètres (`sqlite3_bind_*`)
Pour injecter des variables dynamiques, utilisez des marqueurs de substitution dans votre SQL (ex: `SELECT * FROM users WHERE age > ?;`) et liez les valeurs à l'aide des fonctions adaptées au type de données [1] :
* `sqlite3_bind_int(stmt, 1, 18);`
* `sqlite3_bind_text(stmt, 2, "Alice", -1, SQLITE_STATIC);`

#### 4. Éxécution de la requête (`sqlite3_step`)
Cette fonction exécute le bytecode [1].
* Pour une requête d'écriture (`INSERT`, `UPDATE`, `DELETE`), vous l'appelez une seule fois et vous vous attendez à recevoir le code de retour `SQLITE_DONE` [1].
* Pour une requête de lecture (`SELECT`), vous l'appelez au sein d'une boucle. Chaque appel réussi retourne `SQLITE_ROW` (indiquant qu'une ligne de données est disponible et peut être lue avec les fonctions `sqlite3_column_*`) jusqu'à ce que la dernière ligne soit lue, auquel cas elle retourne `SQLITE_DONE` [1].

#### 5. Libération des ressources (`sqlite3_finalize`)
Il est impératif d'appeler `sqlite3_finalize()` sur chaque objet `sqlite3_stmt` créé [1]. Si vous oubliez cette étape, vous provoquerez des fuites de mémoire majeures et SQLite refusera de fermer la connexion physique à la base de données, maintenant des verrous actifs sur le fichier.

### Best Practices and API Recommendations
* **Utiliser des wrappers idiomatiques** : Si vous n'écrivez pas de code en C/C++ pur, n'utilisez pas directement l'API C via des pointeurs bruts. Utilisez des bibliothèques de haut niveau bien conçues pour votre langage (comme `GRDB` en Swift, `rusqlite` en Rust, `better-sqlite3` en Node.js, ou `sqlite3` en Python). Ces bibliothèques encapsulent le cycle de vie de l'API C de manière sécurisée (RAII) et évitent les fuites de ressources.
* **Gérer les erreurs de manière rigoureuse** : Vérifiez systématiquement les codes de retour de l'ensemble des fonctions d'API de SQLite. Si une fonction retourne un code d'erreur (différent de `SQLITE_OK`, `SQLITE_ROW` ou `SQLITE_DONE`), utilisez la fonction `sqlite3_errmsg(db)` pour obtenir une description textuelle détaillée de l'erreur pour vos journaux d'application (logs).
* **Réutiliser les requêtes préparées (Statement Caching)** : Dans les boucles ou les fonctions fréquemment exécutées, ne compilez pas la même requête SQL à chaque appel. Conservez l'objet `sqlite3_stmt` actif, réinitialisez-le à l'aide de `sqlite3_reset(stmt)` et `sqlite3_clear_bindings(stmt)`, puis liez de nouvelles valeurs et réexécutez-le. Cela élimine la surcharge CPU liée à la compilation SQL.

### Common Mistakes
* **Oublier de réinitialiser une requête préparée** : Tenter de lier de nouveaux paramètres à un objet `sqlite3_stmt` et de le réexécuter sans avoir préalablement appelé `sqlite3_reset()`, ce qui provoque des erreurs d'exécution systématiques.
* **Fermer la connexion avec des requêtes non finalisées** : Appeler `sqlite3_close()` alors qu'il reste des objets `sqlite3_stmt` actifs non finalisés. La fonction retournera l'erreur `SQLITE_BUSY` et la connexion restera ouverte en mémoire.

### References
[1] SQLite C/C++ Interface. https://sqlite.org/c3ref/intro.html  
[2] Appropriate Uses For SQLite. https://sqlite.org/whentouse.html
