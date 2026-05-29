# Rust
## Structs, Enums, and Data Modeling

## 1. Overview and Introduction

Rust, en tant que langage de programmation système, offre des outils puissants pour la modélisation des données, essentiels pour construire des applications robustes et performantes. Les **structures (structs)** et les **énumérations (enums)** sont les piliers de cette modélisation, permettant de définir des types de données composites qui encapsulent la logique et l'état de manière sécurisée et expressive. Ces constructions sont au cœur de la philosophie de Rust, qui met l'accent sur la sécurité de la mémoire sans garbage collector, la concurrence sans data races, et une abstraction à coût nul.

Les structs permettent de regrouper des données connexes en une seule unité nommée, similaire aux classes dans les langages orientés objet (mais sans héritage) ou aux tuples avec des champs nommés. Elles sont idéales pour représenter des entités complexes avec des propriétés distinctes. Les enums, quant à elles, permettent de définir un type qui peut être l'une d'un ensemble de variantes possibles, chacune pouvant contenir ses propres données. Cela les rend particulièrement adaptées pour la modélisation de données qui peuvent prendre différentes formes ou états, comme les messages dans un protocole réseau ou les résultats d'une opération (par exemple, `Result<T, E>` ou `Option<T>`).

La combinaison de structs et d'enums, souvent utilisée avec le *pattern matching* via l'expression `match`, offre une flexibilité et une sécurité inégalées pour la gestion des données. Elle permet aux développeurs de modéliser des domaines complexes de manière précise, en s'assurant que tous les cas possibles sont traités explicitement par le compilateur, réduisant ainsi les erreurs logiques et les bugs à l'exécution. Ce document explorera en profondeur ces concepts, leurs mécanismes internes, leurs applications pratiques, et les meilleures pratiques pour une modélisation de données efficace en Rust.

## 2. Core Concepts and Detailed Terminology

### 2.1. Structs

Une **struct** est un type de données composite qui permet de regrouper plusieurs valeurs de types différents sous un seul nom. Ces valeurs sont appelées **champs** ou **membres** de la struct. Les structs sont similaires aux enregistrements dans d'autres langages ou aux objets sans méthodes dans un contexte orienté objet pur. En Rust, les structs sont principalement utilisées pour la composition de données.

Il existe trois types de structs en Rust :

*   **Structs classiques (Named-Field Structs)** : Ce sont les structs les plus courantes, où chaque champ a un nom et un type. Elles sont utilisées pour créer des enregistrements avec des étiquettes claires pour chaque pièce de données.

    ```rust
    struct User {
        active: bool,
        username: String,
        email: String,
        sign_in_count: u64,
    }
    ```

*   **Tuple Structs** : Similaires aux tuples, mais avec un nom de type. Elles sont utiles lorsque vous voulez donner un nom à un tuple entier et que les noms des champs individuels ne sont pas pertinents.

    ```rust
    struct Color(i32, i32, i32); // RGB
    struct Point(i32, i32, i32); // XYZ
    ```

*   **Unit-Like Structs** : Structs sans aucun champ. Elles sont principalement utilisées lorsque vous avez besoin d'implémenter un trait sur un type mais que ce type n'a pas de données à stocker. Elles sont souvent utilisées comme marqueurs.

    ```rust
    struct AlwaysTrue;
    ```

### 2.2. Enums

Une **enum** (énumération) est un type qui représente un ensemble de valeurs possibles, appelées **variantes**. Contrairement aux structs qui combinent des données, les enums représentent un choix parmi plusieurs options. Chaque variante d'une enum peut optionnellement avoir des données associées, ce qui rend les enums en Rust beaucoup plus puissantes que les enums de nombreux autres langages (où elles sont souvent de simples constantes entières).

```rust
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(i32, i32, i32),
}
```

Dans cet exemple :

*   `Quit` est une variante sans données associées (similaire à une unit-like struct).
*   `Move` est une variante avec une struct anonyme associée (champs nommés).
*   `Write` est une variante avec une seule `String` associée (similaire à une tuple struct).
*   `ChangeColor` est une variante avec trois `i32` associés (similaire à une tuple struct).

### 2.3. Pattern Matching avec `match`

L'expression `match` est un outil fondamental en Rust pour travailler avec les enums (et d'autres types). Elle permet d'exécuter du code différent en fonction de la variante d'une enum. Le compilateur Rust garantit que tous les cas possibles sont traités, ce qui rend le code plus sûr et plus robuste.

```rust
fn process_message(msg: Message) {
    match msg {
        Message::Quit => {
            println!("The Quit variant has no data to destructure.");
        }
        Message::Move { x, y } => {
            println!(
                "Move to x: {} and y: {}",
                x,
                y
            );
        }
        Message::Write(text) => println!("Text message: {}", text),
        Message::ChangeColor(r, g, b) => println!(
            "Change the color to red: {}, green: {}, and blue: {}",
            r,
            g,
            b
        ),
    }
}
```

### 2.4. `Option<T>` et `Result<T, E>`

Deux enums standard, `Option<T>` et `Result<T, E>`, sont omniprésentes en Rust pour gérer l'absence de valeur et la gestion des erreurs, respectivement. Elles sont des exemples parfaits de la puissance des enums pour la modélisation de données.

*   **`Option<T>`** : Utilisée pour représenter une valeur qui peut être présente (`Some(T)`) ou absente (`None`). Cela élimine le besoin de pointeurs nuls et les erreurs associées.

    ```rust
    enum Option<T> {
        None,
        Some(T),
    }
    ```

*   **`Result<T, E>`** : Utilisée pour représenter le succès (`Ok(T)`) ou l'échec (`Err(E)`) d'une opération. C'est le mécanisme principal de gestion des erreurs en Rust.

    ```rust
    enum Result<T, E> {
        Ok(T),
        Err(E),
    }
    ```

## 3. Internal Mechanics, Memory Model, and Compiler Behavior

Comprendre comment les structs et les enums sont gérées en interne par le compilateur Rust (`rustc`) et le runtime est crucial pour écrire du code performant et sûr.

### 3.1. Layout en Mémoire des Structs

Les structs sont des types composites dont les champs sont stockés contiguïment en mémoire. L'ordre des champs dans la déclaration de la struct peut affecter l'alignement et la taille totale de la struct en raison du *padding* ajouté par le compilateur pour optimiser l'accès à la mémoire. Rust ne garantit pas un ordre de layout spécifique pour les champs d'une struct par défaut, ce qui permet au compilateur de réorganiser les champs pour minimiser le padding et améliorer les performances.

Cependant, il est possible de forcer un layout spécifique en utilisant l'attribut `#[repr(...)]` :

*   `#[repr(C)]` : Garantit que les champs sont disposés dans l'ordre de déclaration, comme en C. C'est essentiel pour l'interopérabilité avec du code C ou d'autres langages.
*   `#[repr(packed)]` : Supprime tout padding entre les champs. Cela peut réduire la taille de la struct mais peut entraîner des problèmes de performance sur certaines architectures si l'accès aux champs n'est pas aligné.
*   `#[repr(align(N))]` : Force un alignement minimum de `N` octets pour la struct entière.

```rust
#[repr(C)]
struct MyCStruct {
    field1: u8,
    field2: u32,
    field3: u16,
}

struct MyRustStruct {
    field1: u8,
    field2: u32,
    field3: u16,
}
```

`MyCStruct` aura un layout prévisible, tandis que `MyRustStruct` pourrait avoir ses champs réorganisés par le compilateur. La taille de `MyCStruct` sera probablement plus grande en raison du padding nécessaire pour aligner `field2` et `field3` si `field1` est le premier.

### 3.2. Layout en Mémoire des Enums

Les enums sont plus complexes que les structs en termes de layout mémoire car elles doivent pouvoir représenter n'importe laquelle de leurs variantes. Rust utilise une technique appelée **tagging** et **union** pour stocker les enums de manière efficace.

Pour une enum simple sans données associées, comme `enum Direction { North, East, South, West }`, Rust peut la représenter comme un simple entier (un `u8` ou `u16` par exemple), où chaque variante correspond à une valeur numérique.

Pour les enums avec des données associées, Rust utilise un **discriminant** (le "tag") pour indiquer quelle variante est actuellement active, et un espace mémoire suffisant pour stocker la plus grande des données associées à n'importe quelle variante. C'est ce qu'on appelle une **union discriminée**.

Considérons l'enum `Message` :

```rust
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(i32, i32, i32),
}
```

Le compilateur va déterminer la taille maximale requise par les données de toutes les variantes. Par exemple, `Write(String)` contient une `String`, qui est un pointeur, une capacité et une longueur (généralement 3 `usize`). `Move { x: i32, y: i32 }` contient deux `i32`. La variante `Quit` ne contient rien. Le compilateur allouera suffisamment d'espace pour la plus grande variante et ajoutera un discriminant pour savoir quelle variante est active.

Une optimisation clé en Rust est le **"niche filling"** ou **"null pointer optimization" (NPO)**. Si une enum a une variante sans données (comme `None` dans `Option<T>`) et une autre variante contient un pointeur (`Some(T)` où `T` est un type qui ne peut pas être nul, comme `&T` ou `Box<T>`), Rust peut utiliser la valeur nulle du pointeur comme discriminant pour la variante sans données. Cela signifie que `Option<&T>` a la même taille qu'un simple `&T`.

Par exemple, `Option<Box<T>>` a la même taille qu'un `Box<T>` car `Box<T>` ne peut jamais être un pointeur nul. La valeur nulle est utilisée pour représenter `None`. Cette optimisation est appliquée à `Option<T>` et `Result<T, E>` pour de nombreux types de pointeurs, ce qui les rend très efficaces en termes de mémoire.

### 3.3. Stack vs Heap

Les structs et les enums sont des types de données qui, par défaut, sont stockés sur la **pile (stack)** si leur taille est connue à la compilation et qu'elles sont passées par valeur. C'est le cas pour la plupart des structs et enums simples.

Cependant, si une struct ou une enum contient des données dont la taille n'est pas connue à la compilation (par exemple, `String`, `Vec<T>`) ou si elle est explicitement allouée sur le **tas (heap)** (par exemple, via `Box<T>`, `Rc<T>`, `Arc<T>`), alors ces parties des données seront stockées sur le tas, tandis que la struct ou l'enum elle-même (qui contient les pointeurs vers le tas) restera sur la pile.

```rust
struct MyData {
    id: u32,
    name: String, // String est sur le tas, mais le pointeur de String est dans MyData sur la pile
}

enum MyEnum {
    VariantA(u32),
    VariantB(Box<[u8]>), // Box alloue le tableau sur le tas
}
```

La gestion de la mémoire en Rust est déterministe grâce au système d'ownership et de borrowing, ce qui signifie que la mémoire allouée pour les structs et les enums est libérée de manière prévisible lorsque leur propriétaire sort de portée, sans nécessiter de garbage collector.

### 3.4. LLVM Lowering

Le compilateur `rustc` traduit le code Rust en un langage intermédiaire appelé **LLVM IR (Intermediate Representation)**. C'est à ce niveau que les structs et les enums sont transformées en constructions de bas niveau que le backend LLVM peut optimiser et compiler en code machine.

*   **Structs** : Sont généralement transformées en types `struct` LLVM, avec leurs champs mappés directement aux membres de la struct LLVM. Les optimisations de layout mentionnées précédemment sont appliquées à ce stade.
*   **Enums** : Sont souvent transformées en une combinaison de types `struct` LLVM et de types `union` LLVM, avec un champ discriminant explicite si l'optimisation NPO ne peut pas être appliquée. Le *pattern matching* `match` est traduit en une série de comparaisons du discriminant et d'accès aux champs de l'union.

Cette étape de compilation est cruciale car elle permet à Rust de bénéficier des optimisations avancées de LLVM, ce qui contribue à la performance élevée du code Rust.

## 4. Detailed Syntax with Realistic, Clean, and Production-Grade Code Examples

### 4.1. Déclaration et Instanciation de Structs

```rust
// Déclaration d'une struct pour représenter un produit dans un système d'e-commerce
struct Product {
    id: u32,
    name: String,
    description: Option<String>, // Optionnel
    price: f64,
    available_stock: u32,
    is_active: bool,
}

// Déclaration d'une tuple struct pour des coordonnées géographiques
struct GeoCoordinate(f64, f64);

// Déclaration d'une unit-like struct pour un événement de type "ping"
struct PingEvent;

fn main() {
    // Instanciation d'une struct classique
    let mut laptop = Product {
        id: 101,
        name: String::from("Laptop Pro X"),
        description: Some(String::from("High-performance laptop for professionals.")),
        price: 1200.00,
        available_stock: 50,
        is_active: true,
    };

    println!("Product Name: {}", laptop.name);

    // Accès et modification des champs
    laptop.price = 1150.00; // Promotion
    println!("New Price: {}", laptop.price);

    // Instanciation avec la syntaxe de mise à jour de struct (Struct Update Syntax)
    let desktop = Product {
        name: String::from("Desktop Workstation"),
        id: 102,
        ..laptop // Copie les champs restants de `laptop`
    };

    println!("Desktop Name: {}", desktop.name);
    println!("Desktop Stock: {}", desktop.available_stock);

    // Instanciation d'une tuple struct
    let location = GeoCoordinate(48.8566, 2.3522); // Paris
    println!("Latitude: {}, Longitude: {}", location.0, location.1);

    // Instanciation d'une unit-like struct
    let _ping = PingEvent;
    println!("Ping event created.");
}
```

### 4.2. Implémentation de Méthodes pour les Structs

Les structs peuvent avoir des fonctions associées appelées **méthodes** (qui prennent `&self`, `&mut self`, ou `self` comme premier paramètre) et **fonctions associées** (qui ne prennent pas `self`). Elles sont définies dans un bloc `impl`.

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    // Fonction associée (constructeur)
    fn new(width: u32, height: u32) -> Self {
        Self {
            width,
            height,
        }
    }

    // Méthode qui prend une référence immuable à self
    fn area(&self) -> u32 {
        self.width * self.height
    }

    // Méthode qui prend une référence mutable à self
    fn scale(&mut self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }

    // Méthode qui prend ownership de self
    fn destroy(self) {
        println!("Rectangle with area {} is destroyed.", self.area());
        // `self` est déplacé ici, ne peut plus être utilisé après cet appel
    }

    // Méthode avec un autre paramètre de struct
    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}

fn main() {
    let rect1 = Rectangle::new(30, 50);
    println!("The area of rect1 is {} square pixels.", rect1.area());

    let mut rect2 = Rectangle::new(10, 20);
    rect2.scale(2);
    println!("Rect2 scaled: width={}, height={}", rect2.width, rect2.height);

    let rect3 = Rectangle::new(20, 40);
    println!("Can rect1 hold rect3? {}", rect1.can_hold(&rect3));

    rect2.destroy(); // rect2 est déplacé ici
    // println!("Rect2 width after destroy: {}", rect2.width); // Erreur: use of moved value
}
```

### 4.3. Déclaration et Utilisation d'Enums

```rust
// Enum pour représenter l'état d'une commande client
enum OrderStatus {
    Pending,
    Processing,
    Shipped(String), // Contient un numéro de suivi
    Delivered,
    Cancelled(Reason), // Contient une raison d'annulation
}

// Struct pour la raison d'annulation
struct Reason {
    code: u16,
    description: String,
}

impl OrderStatus {
    fn display_status(&self) {
        match self {
            OrderStatus::Pending => println!("Order is pending."),
            OrderStatus::Processing => println!("Order is being processed."),
            OrderStatus::Shipped(tracking_id) => {
                println!("Order shipped with tracking ID: {}", tracking_id);
            }
            OrderStatus::Delivered => println!("Order delivered successfully."),
            OrderStatus::Cancelled(reason) => {
                println!(
                    "Order cancelled. Reason Code: {}, Description: {}",
                    reason.code,
                    reason.description
                );
            }
        }
    }
}

fn main() {
    let status1 = OrderStatus::Pending;
    let status2 = OrderStatus::Shipped(String::from("TRK123456"));
    let status3 = OrderStatus::Cancelled(Reason {
        code: 4001,
        description: String::from("Customer requested cancellation"),
    });

    status1.display_status();
    status2.display_status();
    status3.display_status();

    // Utilisation de `if let` pour un pattern matching partiel
    if let OrderStatus::Shipped(id) = &status2 {
        println!("Quick check: Shipped with ID: {}", id);
    }

    // Utilisation de `while let`
    let mut messages = vec![
        Some(String::from("Hello")),
        None,
        Some(String::from("World")),
    ];

    while let Some(msg) = messages.pop() {
        println!("Processing message: {}", msg);
    }
}
```

### 4.4. Utilisation de `Option<T>` et `Result<T, E>`

```rust
fn find_user_by_id(id: u32) -> Option<String> {
    if id == 1 {
        Some(String::from("Alice"))
    } else {
        None
    }
}

fn divide(numerator: f64, denominator: f64) -> Result<f64, String> {
    if denominator == 0.0 {
        Err(String::from("Cannot divide by zero"))
    } else {
        Ok(numerator / denominator)
    }
}

fn main() {
    // Option<T> exemple
    let user_name = find_user_by_id(1);
    match user_name {
        Some(name) => println!("Found user: {}", name),
        None => println!("User not found."),
    }

    let user_name_none = find_user_by_id(2);
    if let Some(name) = user_name_none {
        println!("Found user (if let): {}", name);
    } else {
        println!("User not found (if let).");
    }

    // Result<T, E> exemple
    let division_result = divide(10.0, 2.0);
    match division_result {
        Ok(value) => println!("Division successful: {}", value),
        Err(e) => println!("Division error: {}", e),
    }

    let division_error = divide(10.0, 0.0);
    if let Err(e) = division_error {
        println!("Division error (if let): {}", e);
    }

    // Utilisation de `?` opérateur pour la propagation d'erreurs
    fn safe_division_chain(a: f64, b: f64, c: f64) -> Result<f64, String> {
        let res1 = divide(a, b)?;
        let res2 = divide(res1, c)?;
        Ok(res2)
    }

    println!("Safe division chain (success): {:?}", safe_division_chain(100.0, 10.0, 2.0));
    println!("Safe division chain (error): {:?}", safe_division_chain(100.0, 0.0, 2.0));
}
```

## 5. Common Workflows, Patterns, and Advanced Techniques

### 5.1. Dérivation de Traits (Derive)

Rust permet de dériver automatiquement l'implémentation de certains traits pour les structs et les enums en utilisant l'attribut `#[derive(...)]`. Cela réduit le boilerplate code et assure la cohérence.

Traits couramment dérivés :

*   `Debug`: Permet d'afficher des instances de la struct/enum pour le débogage avec `{:?}` ou `{:#?}`.
*   `PartialEq`, `Eq`: Pour la comparaison d'égalité (`==`, `!=`).
*   `PartialOrd`, `Ord`: Pour la comparaison d'ordre (`<`, `>`, `<=`, `>=`).
*   `Clone`: Pour créer une copie profonde d'une instance.
*   `Copy`: Pour permettre la sémantique de copie par bit (uniquement si tous les champs implémentent `Copy`).
*   `Hash`: Pour permettre le hachage d'instances (utile pour les `HashMap`).
*   `Default`: Pour créer une instance avec des valeurs par défaut.

```rust
#[derive(Debug, PartialEq, Clone, Copy)]
struct Point3D {
    x: i32,
    y: i32,
    z: i32,
}

#[derive(Debug, PartialEq)]
enum Event {
    Login { user_id: u32 },
    Logout,
    Error(String),
}

fn main() {
    let p1 = Point3D { x: 1, y: 2, z: 3 };
    let p2 = p1; // p1 est copié car Point3D implémente Copy
    let p3 = p1.clone(); // p1 est cloné explicitement

    println!("p1: {:?}", p1);
    println!("p2: {:?}", p2);
    println!("p3: {:?}", p3);
    println!("p1 == p2: {}", p1 == p2);

    let event1 = Event::Login { user_id: 123 };
    let event2 = Event::Login { user_id: 123 };
    let event3 = Event::Error(String::from("Network issue"));

    println!("event1: {:?}", event1);
    println!("event1 == event2: {}", event1 == event2);
    println!("event1 == event3: {}", event1 == event3);
}
```

### 5.2. Newtype Pattern

Le **Newtype Pattern** consiste à encapsuler un type existant dans une tuple struct à un seul champ. Cela permet de créer de nouveaux types distincts qui offrent une meilleure sécurité de type, une meilleure lisibilité et la possibilité d'implémenter des traits spécifiques sans affecter le type sous-jacent.

```rust
// Au lieu d'utiliser directement String pour un ID utilisateur
struct UserId(String);

// Au lieu d'utiliser directement u32 pour un âge
struct Age(u32);

impl UserId {
    fn new(id: String) -> Self {
        // Ici, on pourrait ajouter des validations pour l'ID
        if id.is_empty() {
            panic!("User ID cannot be empty");
        }
        UserId(id)
    }

    fn as_str(&self) -> &str {
        &self.0
    }
}

fn main() {
    let user_id = UserId::new(String::from("user_abc_123"));
    let age = Age(30);

    // Impossible de mélanger les types par erreur
    // let invalid_assignment: UserId = age; // Erreur de compilation

    println!("User ID: {}", user_id.as_str());
    println!("Age: {}", age.0);
}
```

### 5.3. State Pattern avec Enums

Les enums sont excellentes pour implémenter le **State Pattern**, où un objet peut changer son comportement en fonction de son état interne. Chaque variante de l'enum représente un état différent.

```rust
enum TrafficLight {
    Red,
    Yellow,
    Green,
}

impl TrafficLight {
    fn next_state(&self) -> TrafficLight {
        match self {
            TrafficLight::Red => TrafficLight::Green,
            TrafficLight::Yellow => TrafficLight::Red,
            TrafficLight::Green => TrafficLight::Yellow,
        }
    }

    fn duration(&self) -> u32 {
        match self {
            TrafficLight::Red => 30,
            TrafficLight::Yellow => 5,
            TrafficLight::Green => 45,
        }
    }
}

fn main() {
    let mut light = TrafficLight::Red;
    println!("Current light: {:?}, Duration: {}s", light, light.duration());

    light = light.next_state();
    println!("Current light: {:?}, Duration: {}s", light, light.duration());

    light = light.next_state();
    println!("Current light: {:?}, Duration: {}s", light, light.duration());
}
```

### 5.4. Composition vs Héritage

Rust favorise la **composition** sur l'**héritage** pour la réutilisation de code et la modélisation de données. Les structs sont le moyen principal d'implémenter la composition, en incluant d'autres structs ou enums comme champs.

```rust
struct Dimensions {
    width: u32,
    height: u32,
    depth: u32,
}

struct Material(String);

struct Box {
    id: u32,
    dimensions: Dimensions, // Composition
    material: Material,     // Composition (Newtype Pattern)
}

impl Box {
    fn volume(&self) -> u32 {
        self.dimensions.width * self.dimensions.height * self.dimensions.depth
    }
}

fn main() {
    let my_box = Box {
        id: 1,
        dimensions: Dimensions { width: 10, height: 20, depth: 15 },
        material: Material(String::from("Cardboard")),
    };

    println!("Box volume: {}", my_box.volume());
}
```

### 5.5. Enums génériques et Structs génériques

Les structs et les enums peuvent être génériques, ce qui permet de les utiliser avec différents types sans dupliquer le code. C'est la base de la flexibilité de types comme `Option<T>` et `Result<T, E>`.

```rust
struct Wrapper<T> {
    value: T,
}

enum Either<L, R> {
    Left(L),
    Right(R),
}

fn main() {
    let int_wrapper = Wrapper { value: 10 };
    let string_wrapper = Wrapper { value: String::from("Hello") };

    println!("Int wrapper value: {}", int_wrapper.value);
    println!("String wrapper value: {}", string_wrapper.value);

    let left_val: Either<i32, String> = Either::Left(100);
    let right_val: Either<i32, String> = Either::Right(String::from("World"));

    match left_val {
        Either::Left(val) => println!("Got left: {}", val),
        Either::Right(_) => unreachable!(),
    }

    match right_val {
        Either::Right(val) => println!("Got right: {}", val),
        Either::Left(_) => unreachable!(),
    }
}
```

## 6. Common Mistakes, Compiler Errors, and Pitfalls

### 6.1. Oubli de `mut` pour les champs de Struct

Les instances de struct sont immuables par défaut. Pour modifier un champ, l'instance de la struct elle-même doit être mutable.

```rust
struct Config {
    debug_mode: bool,
}

fn main() {
    let config = Config { debug_mode: false };
    // config.debug_mode = true; // Erreur: cannot assign to `config.debug_mode` because it is behind a `&` reference

    let mut mutable_config = Config { debug_mode: false };
    mutable_config.debug_mode = true; // OK
    println!("Debug mode: {}", mutable_config.debug_mode);
}
```

### 6.2. Ownership et Mouvement de Structs/Enums

Lorsqu'une struct ou une enum est passée à une fonction ou assignée à une nouvelle variable, elle est **déplacée** par défaut si elle ne contient pas de types qui implémentent `Copy`. Après un déplacement, la variable originale ne peut plus être utilisée.

```rust
struct UserData {
    name: String,
    email: String,
}

fn process_user(user: UserData) {
    println!("Processing user: {}", user.name);
}

fn main() {
    let user1 = UserData {
        name: String::from("Alice"),
        email: String::from("alice@example.com"),
    };

    process_user(user1); // user1 est déplacé ici

    // println!("User1 name after process: {}", user1.name); // Erreur: use of moved value: `user1.name`

    // Pour éviter le déplacement, passez une référence ou clonez
    let user2 = UserData {
        name: String::from("Bob"),
        email: String::from("bob@example.com"),
    };
    process_user_ref(&user2); // Passe une référence, user2 reste valide
    println!("User2 name after process_user_ref: {}", user2.name);

    let user3 = UserData {
        name: String::from("Charlie"),
        email: String::from("charlie@example.com"),
    };
    let user3_clone = user3.clone(); // Clone l'instance
    process_user(user3_clone); // Le clone est déplacé, user3 reste valide
    println!("User3 name after clone and process: {}", user3.name);
}

fn process_user_ref(user: &UserData) {
    println!("Processing user by reference: {}", user.name);
}
```

### 6.3. Exhaustivité du Pattern Matching

Le compilateur Rust exige que les expressions `match` soient **exhaustives**, c'est-à-dire qu'elles doivent couvrir tous les cas possibles pour une enum. Omettre une variante entraînera une erreur de compilation.

```rust
enum TrafficLightState {
    Red,
    Yellow,
    Green,
}

fn get_next_state(current: TrafficLightState) -> TrafficLightState {
    match current {
        TrafficLightState::Red => TrafficLightState::Green,
        TrafficLightState::Yellow => TrafficLightState::Red,
        // Erreur de compilation si Green est omis: non-exhaustive patterns: `Green` not covered
        TrafficLightState::Green => TrafficLightState::Yellow,
    }
}
```

Pour gérer les cas futurs ou inconnus, on peut utiliser `_` comme un *catch-all* pattern, mais cela doit être fait avec prudence pour ne pas masquer des bugs logiques.

```rust
fn handle_legacy_state(current: TrafficLightState) {
    match current {
        TrafficLightState::Red => println!("Red light."),
        _ => println!("Other light state."), // Gère Yellow et Green
    }
}
```

### 6.4. Problèmes d'Alignement et `#[repr(packed)]`

Utiliser `#[repr(packed)]` peut entraîner des problèmes de performance ou même des *undefined behaviors* sur certaines architectures si l'accès aux champs n'est pas aligné. Il est généralement préférable d'utiliser `#[repr(C)]` pour l'interopérabilité et de laisser le compilateur gérer l'alignement.

```rust
#[repr(packed)]
struct UnalignedData {
    a: u8,
    b: u32, // b pourrait ne pas être aligné sur 4 octets
}

fn main() {
    let data = UnalignedData { a: 1, b: 0xDEADBEEF };
    // Accéder à data.b pourrait être plus lent ou causer un crash sur certaines architectures
    println!("Unaligned data b: {:x}", data.b);
}
```

### 6.5. Utilisation Abusive de `unwrap()` et `expect()`

Bien que `Option::unwrap()` et `Result::unwrap()` soient pratiques pour le prototypage, leur utilisation en production est une source courante de paniques. Il est préférable d'utiliser le *pattern matching* avec `match`, `if let`, ou l'opérateur `?` pour gérer les cas `None` ou `Err` de manière robuste.

```rust
fn get_config_value(key: &str) -> Option<String> {
    // Simule la lecture d'une config
    if key == "timeout" {
        Some(String::from("3000"))
    } else {
        None
    }
}

fn parse_config_value(key: &str) -> Result<u32, String> {
    get_config_value(key)
        .ok_or_else(|| format!("Key '{}' not found", key))?
        .parse::<u32>()
        .map_err(|e| format!("Failed to parse value for '{}': {}", key, e))
}

fn main() {
    // Mauvaise pratique en production
    // let timeout = get_config_value("timeout").unwrap(); // Panique si "timeout" n'existe pas

    // Bonne pratique
    match get_config_value("timeout") {
        Some(val) => println!("Timeout: {}", val),
        None => println!("Timeout not configured."),
    }

    match parse_config_value("timeout") {
        Ok(val) => println!("Parsed timeout: {}", val),
        Err(e) => println!("Error parsing timeout: {}", e),
    }

    match parse_config_value("non_existent_key") {
        Ok(val) => println!("Parsed value: {}", val),
        Err(e) => println!("Error: {}", e),
    }
}
```

## 7. Performance, Security, and Scalability Considerations

### 7.1. Performance

*   **Layout Mémoire** : Comme mentionné, le layout des structs peut affecter les performances. L'alignement correct des champs peut améliorer l'efficacité du cache CPU. L'utilisation de `#[repr(C)]` ou `#[repr(packed)]` doit être faite en connaissance de cause.
*   **Taille des Enums** : Les enums sont dimensionnées pour la plus grande de leurs variantes. Si une enum a une variante très grande et d'autres très petites, cela peut entraîner un gaspillage de mémoire. Cependant, l'optimisation NPO de Rust atténue souvent ce problème pour `Option` et `Result`.
*   **Allocation sur le Tas** : L'allocation sur le tas est plus lente que sur la pile. Si une struct ou une enum contient des `String`, `Vec<T>`, `Box<T>`, etc., ces allocations se feront sur le tas. Minimiser les allocations dynamiques et préférer les types à taille fixe sur la pile lorsque c'est possible peut améliorer les performances.
*   **Pattern Matching** : Le `match` est très optimisé par LLVM. Il est souvent compilé en des sauts conditionnels efficaces ou des tables de branchement, ce qui le rend très rapide.

### 7.2. Security

*   **Sécurité de la Mémoire** : Le système d'ownership et de borrowing de Rust garantit l'absence de pointeurs nuls (grâce à `Option<T>`), de *dangling pointers* et de *data races* (pour les types non `Sync`/`Send` partagés mutablement). Cela élimine une classe entière de vulnérabilités de sécurité courantes dans les langages sans gestion de mémoire automatique.
*   **Modélisation de Données Robuste** : L'exhaustivité du `match` force le développeur à considérer tous les états possibles d'une enum, réduisant ainsi les bugs logiques qui pourraient être exploités. Le Newtype Pattern améliore la sécurité de type en empêchant l'affectation de valeurs incorrectes à des champs spécifiques.
*   **Interopérabilité FFI** : Lors de l'interopérabilité avec du code C (Foreign Function Interface), l'utilisation de `#[repr(C)]` est cruciale pour garantir la sécurité et la compatibilité du layout mémoire, évitant ainsi les corruptions de mémoire.

### 7.3. Scalability

*   **Clarté du Code** : Une modélisation de données claire et explicite avec des structs et des enums bien nommées améliore la lisibilité et la maintenabilité du code, ce qui est essentiel pour les grands projets et les équipes en croissance.
*   **Refactoring Sûr** : Le compilateur Rust est un allié puissant pour le refactoring. Si vous modifiez une struct ou une enum, le compilateur vous guidera à travers toutes les parties du code qui doivent être mises à jour, assurant que les changements sont propagés correctement et en toute sécurité.
*   **Concurrence** : Les structs et les enums peuvent être utilisées en toute sécurité dans des contextes concurrents, en particulier lorsqu'elles sont combinées avec des types de concurrence de la bibliothèque standard (comme `Mutex`, `RwLock`, `Arc`). Le système de types de Rust empêche les *data races* au moment de la compilation, ce qui est un avantage majeur pour la scalabilité des applications multithreadées.

## 8. Production Recommendations and Best Practices

*   **Nommage Clair et Sémantique** : Utilisez des noms descriptifs pour vos structs, enums, champs et variantes. Un bon nommage rend le code auto-documenté et plus facile à comprendre pour les autres développeurs.
    *   Structs : Noms en `PascalCase` (ex: `UserProfile`, `HttpRequest`).
    *   Enums : Noms en `PascalCase` (ex: `LogLevel`, `NetworkEvent`).
    *   Variantes d'Enums : Noms en `PascalCase` (ex: `LogLevel::Info`, `NetworkEvent::Connected`).
    *   Champs : Noms en `snake_case` (ex: `user_id`, `created_at`).

*   **Utiliser `Option<T>` et `Result<T, E>` systématiquement** : Évitez les paniques en production. Utilisez `Option` pour les valeurs potentiellement absentes et `Result` pour les opérations qui peuvent échouer. Préférez `match`, `if let`, `while let`, et l'opérateur `?` pour la gestion des erreurs.

*   **Newtype Pattern pour la Sécurité de Type** : Encapsulez les types primitifs ou existants dans des tuple structs pour créer des types sémantiquement distincts. Cela empêche les erreurs de type et permet d'implémenter des validations ou des comportements spécifiques au nouveau type.

*   **Composition sur Héritage** : Privilégiez la composition de structs pour construire des types complexes. Cela favorise la flexibilité et évite les problèmes associés aux hiérarchies d'héritage rigides.

*   **Dériver les Traits Nécessaires** : Utilisez `#[derive(...)]` pour implémenter automatiquement les traits standards comme `Debug`, `Clone`, `PartialEq`, `Eq`, `Hash`, etc. Cela réduit le code répétitif et assure la conformité aux conventions de Rust.

*   **Minimiser la Visibilité des Champs** : Par défaut, les champs de struct sont privés. Rendez-les publics (`pub`) uniquement si nécessaire. Utilisez des méthodes pour interagir avec les données internes, ce qui permet de maintenir l'encapsulation et de contrôler l'accès aux données.

*   **Structs pour les Données, Enums pour les États/Choix** : Utilisez les structs pour regrouper des données connexes qui forment une entité unique. Utilisez les enums pour représenter un ensemble fini d'états ou de choix mutuellement exclusifs.

*   **Documentation des Structs et Enums** : Utilisez les commentaires de documentation (`///` ou `//!`) pour expliquer le but de vos structs, enums, champs et variantes. Cela est crucial pour la maintenabilité à long terme.

    ```rust
    /// Représente un utilisateur enregistré dans le système.
    /// Contient les informations de base de l'utilisateur.
    struct UserProfile {
        /// L'identifiant unique de l'utilisateur.
        id: u64,
        /// Le nom d'utilisateur affiché.
        username: String,
        /// L'adresse email de l'utilisateur, utilisée pour la connexion.
        email: String,
    }
    ```

*   **Éviter les `#[repr(packed)]` Sauf Nécessité Absolue** : Utilisez `#[repr(C)]` pour l'interopérabilité FFI. Laissez le compilateur optimiser le layout mémoire pour les structs internes à Rust, sauf si vous avez des contraintes de mémoire très spécifiques et que vous comprenez les implications de `packed`.

## 9. Official References

*   **The Rust Programming Language (The Book)**
    *   [Chapitre 5: Using Structs to Structure Related Data](https://doc.rust-lang.org/book/ch05-00-structs.html)
    *   [Chapitre 6: Enums and Pattern Matching](https://doc.rust-lang.org/book/ch06-00-enums-and-pattern-matching.html)

*   **Rust Reference**
    *   [Struct Expressions](https://doc.rust-lang.org/reference/expressions/struct-expr.html)
    *   [Enum Definitions](https://doc.rust-lang.org/reference/items/enums.html)
    *   [Attributes - `repr`](https://doc.rust-lang.org/reference/attributes/type_system.html#the-repr-attribute)

*   **Rustonomicon**
    *   [Data Layout](https://doc.rust-lang.org/nomicon/data.html) (pour des détails avancés sur le layout mémoire)

*   **RFCs (Request for Comments)**
    *   [RFC 1514: Optimizing Enum Layout](https://github.com/rust-lang/rfcs/blob/master/text/1514-optimizing-enum-layout.md) (pour comprendre les optimisations des enums)

*   **Rust by Example**
    *   [Structs](https://doc.rust-lang.org/rust-by-example/custom_types/structs.html)
    *   [Enums](https://doc.rust-lang.org/rust-by-example/custom_types/enum.html)
