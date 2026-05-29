# SQLite
## Extensions and Runtime Loading

### Overview
SQLite est conçu pour être un moteur de base de données minimaliste et hautement optimisé. Pour éviter de surcharger le noyau de la bibliothèque avec des fonctionnalités spécifiques, SQLite propose un mécanisme d'extensions dynamiques [1]. Ce mécanisme permet aux développeurs de charger des modules compilés en C (sous forme de fichiers `.so`, `.dll` ou `.dylib`) à la volée (runtime) pour ajouter de nouvelles fonctions SQL, de nouveaux tokenizers, de nouvelles fonctions d'agrégation ou des modules de tables virtuelles [1] [2].

### Core Concepts and Terminology
* **Loadable Extension (Extension chargeable)** : Un binaire partagé compilé séparément qui implémente l'interface de programmation d'extensions de SQLite [1].
* **Entry Point (Point d'entrée)** : La fonction C publique spécifique au sein de l'extension (généralement nommée `sqlite3_extension_init`) que SQLite appelle pour enregistrer les nouvelles fonctionnalités lors du chargement [1].
* **sqlite3_load_extension()** : L'API C utilisée par l'application pour charger une extension dynamique dans une connexion de base de données active [1].
* **Persistent Extensions (Extensions persistantes)** : Extensions qui restent chargées en mémoire pour toute la durée de vie du processus, même si la connexion de base de données d'origine qui les a chargées est fermée.

### How Extensions Work and Compilation

#### Structure d'une Extension en C
Pour écrire une extension SQLite personnalisée, vous devez inclure l'en-tête `sqlite3ext.h` et définir la macro `SQLITE_EXTENSION_INIT1` [1]. Voici un exemple minimal d'extension ajoutant une fonction SQL `half(x)` qui divise un nombre par deux [1] :

```c
#include <sqlite3ext.h>
SQLITE_EXTENSION_INIT1

/* Fonction C qui implémente la logique SQL */
static void halfFunc(
  sqlite3_context *context,
  int argc,
  sqlite3_value **argv
){
  double rVal = sqlite3_value_double(argv[0]);
  sqlite3_result_double(context, rVal / 2.0);
}

/* Point d'entrée de l'extension */
#ifdef _WIN32
__declspec(dllexport)
#endif
int sqlite3_extension_init(
  sqlite3 *db, 
  char **pzErrMsg, 
  const sqlite3_api_routines *pApi
){
  SQLITE_EXTENSION_INIT2(pApi);
  return sqlite3_create_function(db, "half", 1, SQLITE_UTF8, 0, halfFunc, 0, 0);
}
```

#### Compilation de l'extension
Sous Linux, cette extension se compile sous forme de bibliothèque partagée à l'aide de GCC [1] :
```bash
gcc -fPIC -shared half.c -o half.so
```

#### Chargement de l'extension
Une fois compilée, l'extension peut être chargée directement depuis l'interface en ligne de commande (CLI) ou via l'API de votre langage de programmation [1] :
```sqlite
-- Charger l'extension (dans le CLI)
.load ./half

-- Utiliser la nouvelle fonction
SELECT half(10.0); -- Retourne 5.0
```

### Security Considerations and Extension Sandboxing
Le chargement d'extensions dynamiques présente un risque de sécurité majeur [3]. Si un attaquant parvient à injecter un fichier binaire malveillant sur le serveur et à exécuter une commande SQL comme `SELECT load_extension('/chemin/malveillant.so');`, il peut exécuter du code arbitraire avec les privilèges de l'application hôte [3].

Pour se prémunir contre ce risque, SQLite applique des règles de sécurité strictes [3] :
1. **Désactivé par défaut** : Le chargement d'extensions dynamiques à l'aide de l'instruction SQL `load_extension()` ou de l'API C `sqlite3_load_extension()` est strictement désactivé par défaut sur toutes les nouvelles connexions de bases de données [3].
2. **Contrôle d'activation** : Seul le code de l'application hôte (écrit en C, Python, Go, etc.) peut activer explicitement le chargement d'extensions à l'aide d'un appel d'API sécurisé (comme `sqlite3_enable_load_extension()`) [3].
3. **Désactivation post-chargement** : La bonne pratique consiste à activer le chargement, à charger les extensions de confiance requises par l'application lors de son initialisation, puis à désactiver immédiatement et définitivement le chargement pour le reste de la durée de vie de la connexion [3].

### Best Practices and Production Recommendations
* **Privilégier le liage statique pour la production** : Si vous développez une application fermée et contrôlée, ne chargez pas vos extensions dynamiquement en production. Compilez-les directement avec l'amalgame de SQLite et enregistrez-les de manière statique à l'aide de la fonction `sqlite3_auto_extension()` avant d'ouvrir vos connexions [1]. Cela élimine tout risque de sécurité lié au chargement dynamique et simplifie le déploiement de votre binaire.
* **Vérifier l'origine des extensions tierces** : N'utilisez que des extensions réputées et activement maintenues. Parmi les extensions open-source les plus populaires et indispensables en production, on peut citer :
  * **sqlean** : Une suite d'extensions regroupant des fonctions mathématiques, de manipulation de chaînes, de cryptographie et d'analyse d'IP.
  * **spatialite** : Une extension géospatiale complète qui transforme SQLite en un véritable système d'information géographique (SIG).
* **Utiliser `SQLITE_TRUSTED_SCHEMA = 0`** : Configurez cette option pour empêcher SQLite d'exécuter des extensions ou des fonctions personnalisées au sein des schémas de bases de données (comme les déclencheurs ou les expressions de colonnes générées) provenant de fichiers de bases de données externes non fiables [3].

### Common Mistakes
* **Oublier d'exporter le point d'entrée sous Windows** : Compiler une extension sous Windows sans ajouter la directive `__declspec(dllexport)` devant la fonction `sqlite3_extension_init`, ce qui empêche SQLite de localiser le point d'entrée et provoque une erreur d'échec de chargement.
* **Laisser le chargement d'extensions activé en production** : Permettre à des utilisateurs finaux d'exécuter des requêtes SQL arbitraires sur une connexion où le chargement d'extensions est resté activé, ouvrant la porte à des failles d'exécution de code à distance (RCE).

### References
[1] Run-Time Loadable Extensions. https://sqlite.org/loadext.html  
[2] How To Compile SQLite (Compiling loadable extensions). https://sqlite.org/howtocompile.html  
[3] Defense Against The Dark Arts (Extension loading security). https://sqlite.org/security.html
