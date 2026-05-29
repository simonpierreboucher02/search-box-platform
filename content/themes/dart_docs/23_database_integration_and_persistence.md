# Dart
## Database Integration and Persistence

La persistance des données est un aspect fondamental du développement d'applications, permettant aux applications de stocker et de récupérer des informations de manière fiable au-delà de la durée de vie d'une session. Dans l'écosystème Dart et Flutter, une variété de solutions sont disponibles pour gérer la persistance des données, allant du stockage simple de paires clé-valeur aux bases de données relationnelles et NoSQL complexes, ainsi qu'aux solutions de stockage cloud synchronisées en temps réel. Le choix de la bonne approche dépend des exigences spécifiques de l'application en termes de type de données, de volume, de complexité des requêtes, de performances, de sécurité et de scalabilité.

### Aperçu général et introduction historique/conceptuelle

Historiquement, la persistance des données dans les applications mobiles a évolué depuis de simples fichiers plats et préférences utilisateur vers des systèmes de gestion de bases de données embarquées (comme SQLite) et, plus récemment, vers des bases de données NoSQL optimisées pour les appareils mobiles et des solutions cloud. Dart, en tant que langage de programmation polyvalent pour le développement multiplateforme (mobile, web, bureau et serveur), offre des abstractions et des bibliothèques qui facilitent l'intégration avec ces différentes technologies de persistance. Le concept central est de garantir que les données cruciales de l'application survivent aux redémarrages de l'application ou de l'appareil, permettant une expérience utilisateur continue et la disponibilité des données hors ligne.

### Concepts clés et définitions académiques

*   **Persistance des données** : La capacité des données à survivre au processus qui les a créées. En d'autres termes, les données sont stockées de manière non volatile. [1]
*   **Base de données locale** : Une base de données stockée directement sur l'appareil de l'utilisateur, permettant un accès rapide et des fonctionnalités hors ligne. [2]
*   **Base de données relationnelle (SQL)** : Un type de base de données qui stocke les données dans des tables liées par des relations prédéfinies. Elle utilise le langage SQL (Structured Query Language) pour la gestion et l'interrogation des données. [2]
*   **Base de données NoSQL** : Un type de base de données qui fournit un mécanisme de stockage et de récupération de données autre que les approches tabulaires utilisées dans les bases de données relationnelles. Elles sont souvent plus flexibles et évolutives pour certains types de données. [2]
*   **ORM (Object-Relational Mapping)** : Une technique de programmation qui convertit les données entre des systèmes de types incompatibles en utilisant des langages de programmation orientés objet. Un ORM permet aux développeurs d'interagir avec une base de données en utilisant des objets du langage plutôt que des requêtes SQL brutes. [2]
*   **ODM (Object-Document Mapping)** : Similaire à l'ORM, mais spécifiquement pour les bases de données orientées document (un type de NoSQL), permettant de mapper des objets du langage à des documents de base de données.
*   **Synchronisation des données** : Le processus de maintien de la cohérence des données entre plusieurs stockages (par exemple, local et cloud) ou appareils. [3]

### Terminologie technique précise

*   `shared_preferences` : Un package Flutter/Dart pour le stockage de paires clé-valeur simples et persistantes. [3]
*   `sqflite` : Un plugin Flutter pour SQLite, offrant une interface de bas niveau pour interagir avec les bases de données SQLite. [2]
*   `drift` (anciennement `moor`) : Une bibliothèque de persistance réactive pour Flutter et Dart, construite sur SQLite, offrant une génération de code de type sûr et des API fluides pour SQL et Dart. [4]
*   `floor` : Un ORM SQLite pour Flutter, inspiré de la bibliothèque de persistance Room d'Android. [2]
*   `Isar` : Une base de données NoSQL très rapide et multiplateforme pour Flutter et Dart, optimisée pour les performances. [2]
*   `Hive` : Une base de données clé-valeur légère et rapide pour Flutter et Dart. [2]
*   `Firebase Firestore` : Une base de données cloud NoSQL flexible et évolutive de Google, offrant une synchronisation des données en temps réel. [3]
*   `AWS Amplify` : Un ensemble d'outils et de services d'Amazon Web Services pour la création d'applications full-stack évolutives, incluant DataStore pour la synchronisation des données hors ligne. [3]
*   `Supabase` : Une alternative open-source à Firebase, fournissant une base de données PostgreSQL, une authentification et des API instantanées. [3]

### Comportement à l'exécution (Runtime behavior) et cycle de vie

Les solutions de persistance en Dart/Flutter se comportent différemment à l'exécution. Les stockages locaux comme `shared_preferences`, les fichiers JSON, `sqflite`, `drift`, `Isar` et `Hive` stockent les données directement sur l'appareil de l'utilisateur. Leur cycle de vie est lié à l'application et à l'appareil. Les données persistent tant que l'application n'est pas désinstallée ou que les données ne sont pas effacées manuellement. Les bases de données locales nécessitent généralement une initialisation au démarrage de l'application et une fermeture propre à l'arrêt pour éviter la corruption des données.

Les solutions cloud comme Firebase Firestore, AWS Amplify et Supabase fonctionnent en synchronisant les données avec un backend distant. À l'exécution, l'application interagit avec un SDK qui gère la communication avec le service cloud. Bien que beaucoup offrent des capacités hors ligne (mise en cache locale des données), une connexion internet est nécessaire pour la synchronisation et l'accès aux données les plus récentes. Le cycle de vie des données est géré par le service cloud, offrant une haute disponibilité et une durabilité.

### Comportement vis-à-vis du système de types (Type system behavior)

Dart est un langage fortement typé, et les solutions de persistance varient dans la manière dont elles s'intègrent à son système de types :

*   `shared_preferences` : Stocke des types primitifs (int, double, bool, String, List<String>). La conversion de types plus complexes doit être gérée manuellement (par exemple, en sérialisant/désérialisant en JSON). [3]
*   **Fichiers JSON** : Nécessite une sérialisation et désérialisation manuelle des objets Dart vers/depuis des chaînes JSON. Des packages comme `json_serializable` peuvent automatiser ce processus et fournir une sécurité de type au moment de la compilation. [3]
*   **Bases de données SQL (via ORM comme `drift`, `floor`)** : Ces ORM génèrent du code Dart de type sûr basé sur les définitions de schéma SQL ou Dart. Cela signifie que les entités de la base de données sont représentées comme des classes Dart, et les opérations de base de données sont effectuées avec des objets typés, réduisant les erreurs d'exécution. [4]
*   **Bases de données NoSQL (comme `Isar`, `Hive`)** : Ces bases de données sont souvent 
schémaless ou ont des schémas flexibles. Les données sont stockées sous forme d'objets ou de documents, et les SDK fournissent des API pour interagir avec ces objets de manière typée, souvent avec des annotations pour la sérialisation/désérialisation automatique. [2]
*   **Solutions Cloud (Firestore, Amplify, Supabase)** : Les SDK de ces services fournissent des API qui permettent de mapper les données de la base de données cloud à des objets Dart. Des outils de sérialisation/désérialisation sont souvent utilisés pour convertir les données entre les formats JSON/document et les objets Dart fortement typés.

### Fonctionnalités linguistiques détaillées avec exemples de code réels et complexes

Dart, avec son support pour l'asynchronisme (`async`/`await`), les flux (`Stream`) et les isolats (`Isolate`), est bien adapté aux opérations de persistance des données, qui sont souvent des opérations d'E/S potentiellement bloquantes. Les exemples de code ci-dessous illustrent l'utilisation de ces fonctionnalités.

#### `shared_preferences` (Stockage clé-valeur simple)

```dart
import 'package:shared_preferences/shared_preferences.dart';

class AppSettingsManager {
  static const String _keyEnableNotifications = 'enableNotifications';
  static const String _keyAppTheme = 'appTheme';
  static const String _keyListItems = 'listItems';

  Future<void> saveSettings(bool enableNotifications, String theme, List<String> items) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_keyEnableNotifications, enableNotifications);
    await prefs.setString(_keyAppTheme, theme);
    await prefs.setStringList(_keyListItems, items);
    print('Paramètres sauvegardés: Notifications=$enableNotifications, Thème=$theme, Items=$items');
  }

  Future<Map<String, dynamic>> loadSettings() async {
    final prefs = await SharedPreferences.getInstance();
    final enableNotifications = prefs.getBool(_keyEnableNotifications) ?? false;
    final theme = prefs.getString(_keyAppTheme) ?? 'light';
    final listItems = prefs.getStringList(_keyListItems) ?? [];
    print('Paramètres chargés: Notifications=$enableNotifications, Thème=$theme, Items=$listItems');
    return {
      'enableNotifications': enableNotifications,
      'appTheme': theme,
      'listItems': listItems,
    };
  }

  Future<void> clearSettings() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    print('Tous les paramètres ont été effacés.');
  }
}

void main() async {
  final manager = AppSettingsManager();

  // Sauvegarder les paramètres
  await manager.saveSettings(true, 'dark', ['Pomme', 'Banane', 'Cerise']);

  // Charger les paramètres
  final settings = await manager.loadSettings();
  print('Notifications activées: ${settings['enableNotifications']}');
  print('Thème de l\'application: ${settings['appTheme']}');
  print('Liste d\'éléments: ${settings['listItems']}');

  // Effacer les paramètres et vérifier
  await manager.clearSettings();
  final clearedSettings = await manager.loadSettings();
  print('Paramètres après effacement: ${clearedSettings}');
}
```

#### Stockage de fichiers JSON (pour données structurées plus complexes)

```dart
import 'dart:io';
import 'dart:convert';
import 'package:path_provider/path_provider.dart';

// Modèle de données complexe
class Product {
  final String id;
  final String name;
  final double price;
  final List<String> tags;

  Product({required this.id, required this.name, required this.price, required this.tags});

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] as String,
      name: json['name'] as String,
      price: json['price'] as double,
      tags: List<String>.from(json['tags'] as List),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'price': price,
      'tags': tags,
    };
  }

  @override
  String toString() => 'Product(id: $id, name: $name, price: $price, tags: $tags)';
}

class ProductRepository {
  static const String _fileName = 'products.json';

  Future<String> get _localPath async {
    final directory = await getApplicationDocumentsDirectory();
    return directory.path;
  }

  Future<File> get _localFile async {
    final path = await _localPath;
    return File('$path/$_fileName');
  }

  Future<List<Product>> loadProducts() async {
    try {
      final file = await _localFile;
      if (!await file.exists()) {
        return [];
      }
      final contents = await file.readAsString();
      final List<dynamic> jsonList = jsonDecode(contents);
      return jsonList.map((json) => Product.fromJson(json)).toList();
    } catch (e) {
      print('Erreur lors du chargement des produits: $e');
      return [];
    }
  }

  Future<File> saveProducts(List<Product> products) async {
    final file = await _localFile;
    final jsonString = jsonEncode(products.map((p) => p.toJson()).toList());
    return file.writeAsString(jsonString);
  }

  Future<void> addProduct(Product product) async {
    final products = await loadProducts();
    products.add(product);
    await saveProducts(products);
    print('Produit ajouté: $product');
  }

  Future<void> deleteProduct(String productId) async {
    var products = await loadProducts();
    products.removeWhere((p) => p.id == productId);
    await saveProducts(products);
    print('Produit supprimé avec ID: $productId');
  }
}

void main() async {
  final repository = ProductRepository();

  // Ajouter des produits
  await repository.addProduct(Product(id: '1', name: 'Laptop', price: 1200.0, tags: ['electronique', 'ordinateur']));
  await repository.addProduct(Product(id: '2', name: 'Souris', price: 25.0, tags: ['electronique', 'accessoire']));

  // Charger et afficher tous les produits
  var allProducts = await repository.loadProducts();
  print('\nProduits actuels:');
  allProducts.forEach(print);

  // Supprimer un produit
  await repository.deleteProduct('1');

  // Charger et afficher les produits restants
  allProducts = await repository.loadProducts();
  print('\nProduits après suppression:');
  allProducts.forEach(print);
}
```

#### `drift` (ORM SQLite pour données relationnelles)

L'exemple `drift` ci-dessous montre comment définir un schéma de base de données, générer du code de type sûr et effectuer des opérations CRUD (Create, Read, Update, Delete) avec des relations.

```dart
// Fichier: lib/database.dart
import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path_provider/path_provider.dart';
import 'package:path/path.dart' as p;
import 'dart:io';

part 'database.g.dart'; // Fichier généré par build_runner

// Définition de la table des tâches
class Tasks extends Table {
  IntColumn get id => integer().autoIncrement().nullable()();
  TextColumn get description => text().withLength(min: 1, max: 255)();
  BoolColumn get completed => boolean().withDefault(const Constant(false))();
  DateTimeColumn get dueDate => dateTime().nullable()();
  IntColumn get categoryId => integer().nullable().references(Categories, #id)();
}

// Définition de la table des catégories
class Categories extends Table {
  IntColumn get id => integer().autoIncrement()();
  TextColumn get name => text().unique()();
}

@DriftDatabase(tables: [Tasks, Categories])
class AppDatabase extends _$AppDatabase {
  AppDatabase() : super(_openConnection());

  @override
  int get schemaVersion => 1;

  // Opérations CRUD pour les tâches
  Future<List<Task>> getAllTasks() => select(tasks).get();
  Stream<List<Task>> watchAllTasks() => select(tasks).watch();
  Future<int> insertTask(TasksCompanion entry) => into(tasks).insert(entry);
  Future<bool> updateTask(TasksCompanion entry) => update(tasks).replace(entry);
  Future<int> deleteTask(Task entry) => delete(tasks).go();

  // Opérations CRUD pour les catégories
  Future<List<Category>> getAllCategories() => select(categories).get();
  Future<int> insertCategory(CategoriesCompanion entry) => into(categories).insert(entry);
  Future<bool> updateCategory(CategoriesCompanion entry) => update(categories).replace(entry);
  Future<int> deleteCategory(Category entry) => delete(categories).go();

  // Requête avec jointure pour obtenir les tâches avec leurs catégories
  Stream<List<TaskWithCategory>> watchTasksWithCategories() {
    final query = select(tasks).join([
      leftOuterJoin(categories, categories.id.equalsExp(tasks.categoryId))
    ]);

    return query.map((row) {
      return TaskWithCategory(
        task: row.readTable(tasks),
        category: row.readTable(categories),
      );
    }).watch();
  }
}

// Classe pour combiner Tâche et Catégorie
class TaskWithCategory {
  final Task task;
  final Category? category;

  TaskWithCategory({required this.task, this.category});

  @override
  String toString() => 'TaskWithCategory(task: $task, category: $category)';
}

// Fonction pour ouvrir la connexion à la base de données
LazyDatabase _openConnection() {
  return LazyDatabase(() async {
    final dbFolder = await getApplicationDocumentsDirectory();
    final file = File(p.join(dbFolder.path, 'db.sqlite'));
    return NativeDatabase(file);
  });
}

// Fichier: lib/main.dart (exemple d'utilisation)
void main() async {
  // Assurez-vous que les widgets Flutter sont initialisés si vous utilisez Flutter
  // WidgetsFlutterBinding.ensureInitialized();

  final database = AppDatabase();

  // Insérer des catégories
  final workCategoryId = await database.insertCategory(CategoriesCompanion.insert(name: 'Travail'));
  final personalCategoryId = await database.insertCategory(CategoriesCompanion.insert(name: 'Personnel'));

  // Insérer des tâches
  await database.insertTask(TasksCompanion.insert(
    description: 'Rédiger le rapport annuel',
    dueDate: Value(DateTime.now().add(Duration(days: 7))),
    categoryId: Value(workCategoryId),
  ));
  await database.insertTask(TasksCompanion.insert(
    description: 'Faire les courses',
    dueDate: Value(DateTime.now().add(Duration(days: 1))),
    categoryId: Value(personalCategoryId),
  ));
  await database.insertTask(TasksCompanion.insert(
    description: 'Apprendre Drift',
    completed: Value(true),
  ));

  print('\nToutes les tâches:');
  (await database.getAllTasks()).forEach(print);

  print('\nTâches avec catégories (flux):');
  final subscription = database.watchTasksWithCategories().listen((tasksWithCategories) {
    tasksWithCategories.forEach(print);
  });

  // Mettre à jour une tâche
  final taskToUpdate = (await database.getAllTasks()).firstWhere((t) => t.description == 'Faire les courses');
  await database.updateTask(taskToUpdate.copyWith(completed: Value(true)).toCompanion(true));

  // Supprimer une tâche
  final taskToDelete = (await database.getAllTasks()).firstWhere((t) => t.description == 'Rédiger le rapport annuel');
  await database.deleteTask(taskToDelete);

  // Attendre un peu pour voir les mises à jour du flux
  await Future.delayed(Duration(seconds: 2));
  subscription.cancel();

  await database.close();
}
```

*Note: Pour exécuter l'exemple `drift`, vous devez ajouter les dépendances `drift`, `sqlite3_flutter_libs`, `path_provider`, `path` à votre `pubspec.yaml` et les `dev_dependencies` `drift_dev`, `build_runner`. Ensuite, exécutez `flutter pub run build_runner build` pour générer `database.g.dart`.*

#### `Isar` (Base de données NoSQL pour données orientées objet)

L'exemple `Isar` illustre la définition de collections, la gestion des relations (`@Backlink`, `IsarLink`, `IsarLinks`) et les opérations de persistance.

```dart
// Fichier: lib/models.dart
import 'package:isar/isar.dart';

part 'models.g.dart'; // Fichier généré par build_runner

@collection
class Course {
  Id id = Isar.autoIncrement;

  String title;
  String description;
  int credits;

  @Backlink(to: 'courses')
  final students = IsarLinks<Student>();

  Course({required this.title, required this.description, required this.credits});

  @override
  String toString() => 'Course(id: $id, title: $title, credits: $credits)';
}

@collection
class Student {
  Id id = Isar.autoIncrement;

  String name;
  String studentId;
  int age;

  final courses = IsarLinks<Course>();

  Student({required this.name, required this.studentId, required this.age});

  @override
  String toString() => 'Student(id: $id, name: $name, studentId: $studentId)';
}

// Fichier: lib/main.dart (exemple d'utilisation)
import 'package:isar/isar.dart';
import 'package:path_provider/path_provider.dart';
import 'models.dart'; // Importez vos modèles Isar

Future<Isar> openIsarDb() async {
  final dir = await getApplicationDocumentsDirectory();
  if (Isar.instanceNames.isEmpty) { // Vérifie si une instance n'est pas déjà ouverte
    return await Isar.open(
      [CourseSchema, StudentSchema],
      directory: dir.path,
      inspector: true, // Active l'inspecteur Isar pour le débogage
    );
  } else {
    return Isar.getInstance()!; // Retourne l'instance existante
  }
}

void main() async {
  // WidgetsFlutterBinding.ensureInitialized(); // Si vous utilisez Flutter
  final isar = await openIsarDb();

  // Créer des cours
  final mathCourse = Course(title: 'Mathématiques', description: 'Algèbre et Calcul', credits: 3);
  final csCourse = Course(title: 'Informatique', description: 'Programmation Dart', credits: 4);

  // Créer des étudiants
  final alice = Student(name: 'Alice', studentId: 'S001', age: 20);
  final bob = Student(name: 'Bob', studentId: 'S002', age: 22);

  await isar.writeTxn(() async {
    await isar.courses.putAll([mathCourse, csCourse]);
    await isar.students.putAll([alice, bob]);

    // Lier les étudiants aux cours
    alice.courses.add(mathCourse);
    alice.courses.add(csCourse);
    bob.courses.add(mathCourse);

    await alice.courses.save();
    await bob.courses.save();
  });

  print('\n--- Tous les cours ---');
  (await isar.courses.where().findAll()).forEach(print);

  print('\n--- Tous les étudiants ---');
  (await isar.students.where().findAll()).forEach(print);

  // Récupérer les cours d'Alice
  final aliceFromDb = await isar.students.where().nameEqualTo('Alice').findFirst();
  if (aliceFromDb != null) {
    await aliceFromDb.courses.load();
    print('\nCours suivis par Alice:');
    aliceFromDb.courses.forEach(print);
  }

  // Récupérer les étudiants inscrits au cours de Mathématiques
  final mathCourseFromDb = await isar.courses.where().titleEqualTo('Mathématiques').findFirst();
  if (mathCourseFromDb != null) {
    await mathCourseFromDb.students.load();
    print('\nÉtudiants inscrits au cours de Mathématiques:');
    mathCourseFromDb.students.forEach(print);
  }

  // Mettre à jour l'âge de Bob
  final bobFromDb = await isar.students.where().nameEqualTo('Bob').findFirst();
  if (bobFromDb != null) {
    await isar.writeTxn(() async {
      bobFromDb.age = 23;
      await isar.students.put(bobFromDb);
    });
    print('\nBob après mise à jour: ${await isar.students.where().nameEqualTo('Bob').findFirst()}');
  }

  // Supprimer un cours
  await isar.writeTxn(() async {
    await isar.courses.delete(mathCourse.id);
  });
  print('\nCours après suppression:');
  (await isar.courses.where().findAll()).forEach(print);

  await isar.close();
}
```

*Note: Pour exécuter l'exemple `Isar`, vous devez ajouter les dépendances `isar`, `isar_flutter_libs` à votre `pubspec.yaml` et les `dev_dependencies` `isar_generator`, `build_runner`. Ensuite, exécutez `flutter pub run build_runner build` pour générer `models.g.dart`.*

#### `Firebase Firestore` (Base de données Cloud NoSQL)

L'exemple `Firestore` montre comment interagir avec une base de données cloud pour des opérations CRUD et des écoutes en temps réel.

```dart
// Fichier: lib/main.dart
import 'package:firebase_core/firebase_core.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

// Assurez-vous d'avoir configuré Firebase dans votre projet Flutter
// et d'avoir initialisé Firebase avant d'utiliser Firestore.
// Par exemple, dans votre main() :
// await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);

class FirestoreService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  // Ajouter un nouvel utilisateur
  Future<void> addUser(String name, int age, String city) async {
    try {
      await _firestore.collection('users').add({
        'name': name,
        'age': age,
        'city': city,
        'timestamp': FieldValue.serverTimestamp(), // Horodatage du serveur
      });
      print('Utilisateur $name ajouté à Firestore.');
    } catch (e) {
      print('Erreur lors de l\'ajout de l\'utilisateur: $e');
    }
  }

  // Obtenir tous les utilisateurs une seule fois
  Future<List<Map<String, dynamic>>> getUsersOnce() async {
    try {
      final querySnapshot = await _firestore.collection('users').get();
      return querySnapshot.docs.map((doc) => doc.data()).toList();
    } catch (e) {
      print('Erreur lors de la récupération des utilisateurs: $e');
      return [];
    }
  }

  // Écouter les mises à jour en temps réel des utilisateurs
  Stream<List<Map<String, dynamic>>> streamUsers() {
    return _firestore.collection('users').orderBy('timestamp', descending: true).snapshots().map((snapshot) {
      return snapshot.docs.map((doc) => {...doc.data(), 'id': doc.id}).toList();
    });
  }

  // Mettre à jour l'âge d'un utilisateur par son nom
  Future<void> updateUserAge(String name, int newAge) async {
    try {
      final querySnapshot = await _firestore.collection('users').where('name', isEqualTo: name).get();
      if (querySnapshot.docs.isNotEmpty) {
        final docId = querySnapshot.docs.first.id;
        await _firestore.collection('users').doc(docId).update({'age': newAge});
        print('Âge de $name mis à jour à $newAge.');
      } else {
        print('Utilisateur $name non trouvé.');
      }
    } catch (e) {
      print('Erreur lors de la mise à jour de l\'utilisateur: $e');
    }
  }

  // Supprimer un utilisateur par son nom
  Future<void> deleteUser(String name) async {
    try {
      final querySnapshot = await _firestore.collection('users').where('name', isEqualTo: name).get();
      if (querySnapshot.docs.isNotEmpty) {
        final docId = querySnapshot.docs.first.id;
        await _firestore.collection('users').doc(docId).delete();
        print('Utilisateur $name supprimé.');
      } else {
        print('Utilisateur $name non trouvé.');
      }
    } catch (e) {
      print('Erreur lors de la suppression de l\'utilisateur: $e');
    }
  }
}

void main() async {
  // Initialisation de Firebase (à faire une seule fois au démarrage de l'application)
  // Pour un exemple autonome, nous pouvons simuler cela.
  // Dans une vraie application Flutter, utilisez DefaultFirebaseOptions.currentPlatform
  // await Firebase.initializeApp(); // Décommenter dans une vraie app

  final service = FirestoreService();

  // Ajouter des utilisateurs
  await service.addUser('Alice', 30, 'Paris');
  await service.addUser('Bob', 25, 'Londres');

  // Obtenir les utilisateurs une seule fois
  print('\n--- Utilisateurs (snapshot unique) ---');
  final usersOnce = await service.getUsersOnce();
  usersOnce.forEach(print);

  // Écouter les mises à jour en temps réel
  print('\n--- Écoute en temps réel des utilisateurs ---');
  final subscription = service.streamUsers().listen((users) {
    print('Mise à jour en temps réel: $users');
  });

  // Mettre à jour un utilisateur
  await Future.delayed(Duration(seconds: 2)); // Laisser le temps à l'écoute de s'établir
  await service.updateUserAge('Alice', 31);

  // Supprimer un utilisateur
  await Future.delayed(Duration(seconds: 2));
  await service.deleteUser('Bob');

  await Future.delayed(Duration(seconds: 3)); // Laisser le temps aux mises à jour de se propager
  subscription.cancel(); // Annuler l'écoute
}
```

*Note: Pour exécuter l'exemple `Firebase Firestore`, vous devez configurer Firebase dans votre projet Flutter et ajouter les dépendances `firebase_core` et `cloud_firestore` à votre `pubspec.yaml`.*

### Workflows courants et cas d'usage réels

*   **Applications hors ligne d'abord (Offline-first applications)** : Utilisation d'une base de données locale (comme `Isar` ou `drift`) comme source de vérité principale, avec synchronisation bidirectionnelle vers une base de données cloud lorsque la connectivité est disponible. Cela garantit une expérience utilisateur fluide même sans internet. Cas d'usage : applications de prise de notes, gestion de tâches, applications de vente sur le terrain.
*   **Mise en cache des données réseau** : Stockage des réponses d'API dans une base de données locale ou des fichiers JSON pour réduire les requêtes réseau répétées et améliorer la vitesse de chargement. Cas d'usage : flux de nouvelles, catalogues de produits, données météorologiques.
*   **Gestion des préférences utilisateur** : Utilisation de `shared_preferences` pour stocker des paramètres simples comme le thème de l'application, les préférences de notification ou l'état de connexion. Cas d'usage : toutes les applications avec des paramètres configurables par l'utilisateur.
*   **Applications collaboratives en temps réel** : Utilisation de bases de données cloud comme Firestore pour synchroniser instantanément les données entre plusieurs utilisateurs et appareils. Cas d'usage : applications de chat, tableaux blancs collaboratifs, jeux multijoueurs.
*   **Analyse et journalisation locales** : Stockage des journaux d'événements ou des données d'analyse localement avant de les envoyer au serveur, souvent dans des fichiers JSON ou une base de données NoSQL légère. Cas d'usage : suivi de l'utilisation de l'application, rapports d'erreurs.

### Bonnes pratiques de conception (Best practices)

1.  **Choisir la bonne solution** : Évitez la sur-ingénierie. Utilisez la solution la plus simple qui répond aux besoins spécifiques de vos données. `SharedPreferences` pour les paramètres, le système de fichiers pour les caches simples, les bases de données locales pour les données structurées hors ligne, et le cloud pour les données synchronisées en temps réel. [3]
2.  **Séparer les préoccupations** : Isolez la logique de persistance des données de la logique de l'interface utilisateur. Utilisez des dépôts (repositories) ou des couches de service pour abstraire les opérations de base de données. Cela rend le code plus maintenable et testable.
3.  **Gérer les migrations de schéma** : Pour les bases de données locales, planifiez les migrations de schéma à mesure que votre application évolue. Utilisez les outils fournis par `drift` ou `floor` pour gérer cela de manière sûre. [3]
4.  **Gestion des erreurs robuste** : Incluez toujours une gestion des erreurs robuste pour toutes les opérations de persistance, en particulier pour les E/S de fichiers et les requêtes réseau. [3]
5.  **Opérations asynchrones** : Effectuez toutes les opérations d'E/S lourdes de manière asynchrone (`async`/`await`) pour éviter de bloquer le thread de l'interface utilisateur et maintenir la réactivité de l'application. [3]
6.  **Modélisation des données** : Concevez des modèles de données clairs et efficaces qui reflètent les besoins de votre application et optimisent les performances des requêtes.

### Erreurs courantes à éviter (Common mistakes)

*   **Mauvaise pratique** : Stocker de grands objets JSON complexes dans `SharedPreferences`.
    *   **Bonne pratique** : Utilisez `SharedPreferences` uniquement pour des paires clé-valeur simples. Pour les JSON complexes, utilisez le stockage de fichiers ou une base de données locale. [3]
*   **Mauvaise pratique** : Effectuer des opérations de base de données synchrones sur le thread principal de l'interface utilisateur.
    *   **Bonne pratique** : Utilisez toujours `async`/`await` et effectuez les opérations de base de données en arrière-plan pour maintenir la réactivité de l'interface utilisateur. [3]
*   **Mauvaise pratique** : Négliger les migrations de schéma de base de données.
    *   **Bonne pratique** : Planifiez et implémentez une stratégie de migration claire pour les bases de données locales afin d'assurer l'intégrité des données lors des mises à jour de l'application. [3]
*   **Mauvaise pratique** : Stocker des données sensibles non chiffrées localement.
    *   **Bonne pratique** : Chiffrez les données sensibles ou utilisez des plugins de stockage sécurisé comme `flutter_secure_storage`. [3]
*   **Mauvaise pratique** : Récupérer trop de données des bases de données cloud.
    *   **Bonne pratique** : Utilisez des requêtes et des filtres pour récupérer uniquement les données nécessaires, réduisant ainsi le trafic réseau et les coûts. [3]

### Techniques avancées et optimisations de bas niveau

*   **Isolats pour les calculs lourds** : Pour le traitement de données très lourd ou les opérations de base de données qui pourraient bloquer l'interface utilisateur, envisagez de les décharger vers des Isolats Dart. Cela permet d'exécuter du code Dart en parallèle, sans bloquer le thread principal. [3]
*   **Programmation réactive** : Tirez parti des flux réactifs (par exemple, `StreamBuilder` dans Flutter, méthodes `watch` dans `drift` et `Isar`) pour des mises à jour de l'interface utilisateur en temps réel basées sur les changements de données. [3]
*   **Optimisation des requêtes** : Pour les bases de données SQL, utilisez des index appropriés sur les colonnes fréquemment interrogées. Pour les bases de données NoSQL, structurez vos données de manière à optimiser les modèles d'accès. [3]
*   **Mise en cache au niveau de l'application** : Implémentez des couches de mise en cache en mémoire pour les données fréquemment consultées afin de réduire le nombre d'accès à la base de données ou au système de fichiers.
*   **Compression des données** : Pour les grandes quantités de données stockées localement, envisagez des techniques de compression avant l'écriture sur le disque et de décompression après la lecture.

### Exemples du monde réel complets et commentés (production-grade)

Les exemples de code fournis dans la section 
précédente (`shared_preferences`, JSON, `drift`, `Isar`, `Firestore`) sont des exemples de code de qualité production, commentés et illustrant les fonctionnalités clés de chaque solution. Ils démontrent comment initialiser, effectuer des opérations CRUD, gérer les relations (pour `drift` et `Isar`) et écouter les changements en temps réel (pour `drift` et `Firestore`).

### Considérations de performance (Performance considerations)

La performance de la persistance des données est cruciale pour une expérience utilisateur fluide. Plusieurs facteurs influencent la performance :

*   **Opérations asynchrones** : Toutes les opérations d'E/S (lecture/écriture sur disque ou réseau) doivent être effectuées de manière asynchrone pour ne pas bloquer le thread principal de l'interface utilisateur. Dart avec `async`/`await` facilite cela. [3]
*   **Traitement en arrière-plan** : Pour les tâches de persistance intensives en CPU (par exemple, sérialisation/désérialisation complexe, chiffrement/déchiffrement), utilisez les Isolats de Dart pour les exécuter en parallèle sans impacter la réactivité de l'UI. [3]
*   **Indexation** : Dans les bases de données relationnelles (SQLite via `drift`/`floor`) et certaines bases de données NoSQL (comme `Isar`), l'utilisation d'index appropriés sur les colonnes fréquemment interrogées peut considérablement accélérer les requêtes. [3]
*   **Opérations par lots (Batch operations)** : Regroupez plusieurs opérations d'écriture (insertions, mises à jour, suppressions) en une seule transaction pour minimiser les surcharges d'E/S et améliorer l'efficacité. [3]
*   **Optimisation des requêtes** : Écrivez des requêtes efficaces qui récupèrent uniquement les données nécessaires. Évitez les requêtes coûteuses qui scannent des tables entières sans filtres. [3]
*   **Taille des données** : La quantité de données stockées et récupérées a un impact direct sur la performance. Optimisez la structure des données et ne stockez que ce qui est essentiel.
*   **Mise en cache** : Mettez en cache les données fréquemment utilisées en mémoire pour réduire les accès répétés au stockage persistant.

### Considérations de sécurité (Security considerations)

La sécurité des données est primordiale, surtout pour les informations sensibles :

*   **Chiffrement des données locales** : Ne stockez jamais de données sensibles (mots de passe, jetons d'API, informations personnelles) en texte clair sur le stockage local. Utilisez des solutions de chiffrement. Le package `flutter_secure_storage` est recommandé pour stocker de petites quantités de données sensibles de manière sécurisée sur les plateformes mobiles. [3]
*   **Authentification et autorisation** : Pour les bases de données cloud, implémentez des mécanismes d'authentification robustes et des règles de sécurité strictes pour contrôler l'accès aux données. Par exemple, Firebase Firestore permet de définir des règles de sécurité basées sur l'utilisateur et le rôle. [3]
*   **Validation des entrées** : Validez toujours les données avant de les stocker pour prévenir les injections SQL (pour les bases de données SQL) ou d'autres vulnérabilités liées aux données malformées.
*   **Communication sécurisée** : Utilisez toujours HTTPS/SSL pour toutes les communications avec les services de base de données cloud afin de protéger les données en transit.
*   **Gestion des secrets** : Ne codez jamais en dur des clés API, des identifiants de base de données ou d'autres secrets dans votre code source. Utilisez des variables d'environnement ou des services de gestion de secrets sécurisés.

### Considérations d'évolutivité (Scalability considerations)

L'évolutivité concerne la capacité de votre solution de persistance à gérer une charge de données et d'utilisateurs croissante :

*   **Solutions Cloud** : Les bases de données cloud (Firestore, AWS Amplify, Supabase) sont conçues pour l'évolutivité horizontale, gérant automatiquement l'augmentation de la charge et du volume de données. Elles sont idéales pour les applications avec un grand nombre d'utilisateurs ou des exigences de données importantes. [3]
*   **Bases de données locales** : Bien que les bases de données locales soient excellentes pour les performances hors ligne, leur évolutivité est limitée par les ressources de l'appareil. Pour des applications gérant des volumes de données très importants localement, des optimisations (indexation, compression, nettoyage des données) sont nécessaires.
*   **Modélisation des données** : Une bonne modélisation des données est essentielle pour l'évolutivité. Pour les bases de données NoSQL, concevez des collections qui minimisent les jointures complexes côté client. Pour les bases de données relationnelles, normalisez les données de manière appropriée.
*   **Partitionnement/Sharding** : Pour les bases de données cloud gérant des téraoctets de données, des stratégies de partitionnement ou de sharding peuvent être nécessaires pour distribuer les données sur plusieurs serveurs et améliorer les performances et l'évolutivité. [3]
*   **Architecture sans serveur (Serverless)** : L'intégration avec des fonctions sans serveur (par exemple, Firebase Functions, AWS Lambda) peut aider à gérer la logique métier côté serveur de manière évolutive, en complément des bases de données cloud.

### Recommandations pour la mise en production

Lors de la mise en production d'une application Dart/Flutter avec persistance des données, suivez ces recommandations :

1.  **Tests approfondis** : Testez rigoureusement toutes les opérations de persistance, y compris les scénarios hors ligne, les synchronisations, les migrations de schéma et la gestion des erreurs. Incluez des tests unitaires, des tests d'intégration et des tests d'interface utilisateur.
2.  **Surveillance et journalisation** : Mettez en place une surveillance des performances et une journalisation des erreurs pour identifier et résoudre rapidement les problèmes en production. Utilisez des outils comme Firebase Crashlytics ou Sentry.
3.  **Stratégie de migration** : Assurez-vous que votre stratégie de migration de base de données est robuste et a été testée. Les échecs de migration peuvent entraîner une perte de données pour les utilisateurs existants.
4.  **Optimisation des performances** : Vérifiez les performances de l'application sur différents appareils et conditions réseau. Optimisez les requêtes, les index et les opérations d'E/S. [3]
5.  **Sécurité** : Effectuez un audit de sécurité de votre implémentation de persistance. Assurez-vous que les données sensibles sont protégées et que les règles d'accès sont correctement configurées pour les bases de données cloud. [3]
6.  **Sauvegarde et restauration** : Pour les données critiques, mettez en place des mécanismes de sauvegarde et de restauration, en particulier pour les bases de données cloud.
7.  **Gestion des versions** : Utilisez un système de contrôle de version (Git) pour gérer votre code et vos schémas de base de données.

### Références officielles de la documentation Dart, spécifications de langage et ressources GitHub.

*   [1] [Flutter Persistence Cookbook](https://docs.flutter.dev/cookbook/persistence) - Documentation officielle de Flutter sur la persistance des données.
*   [2] [Flutter databases overview - updated 2025](https://greenrobot.org/database/flutter-databases-overview/) - Article comparatif des bases de données Flutter.
*   [3] [Data Persistence in Dart/Flutter: Choosing the Right Tool for the Job](https://mahmoud-saeed.medium.com/data-persistence-in-dart-flutter-choosing-the-right-tool-for-the-job-6d65536c53cb) - Article détaillé sur les options de persistance en Dart/Flutter.
*   [4] [Drift Documentation](https://drift.simonbinder.eu/docs/getting-started/) - Documentation officielle de la bibliothèque de persistance Drift.
*   [Isar Database Documentation](https://isar.dev/docs/getting_started) - Documentation officielle de la base de données NoSQL Isar.
*   [Firebase Firestore Documentation](https://firebase.google.com/docs/firestore) - Documentation officielle de Google Firebase Firestore.
*   [AWS Amplify DataStore Documentation](https://docs.amplify.aws/lib/datastore/getting-started/q/platform/flutter/) - Documentation officielle d'AWS Amplify DataStore.
*   [Supabase Documentation](https://supabase.com/docs) - Documentation officielle de Supabase.
*   [flutter_secure_storage](https://pub.dev/packages/flutter_secure_storage) - Plugin Flutter pour le stockage sécurisé de paires clé-valeur.
*   [Dart Language Specification](https://dart.dev/guides/language/spec) - Spécification officielle du langage Dart.
*   [Dart GitHub](https://github.com/dart-lang) - Organisation GitHub officielle de Dart.
*   [Flutter GitHub](https://github.com/flutter) - Organisation GitHub officielle de Flutter.
