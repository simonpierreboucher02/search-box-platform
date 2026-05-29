# C
## Interoperability with Other Languages

Le langage C est le dénominateur commun de l'infrastructure logicielle mondiale. Presque tous les langages de programmation modernes (Python, Rust, Java, Go, C++) disposent d'un mécanisme permettant d'appeler du code C ou d'être appelés par lui. Cette interopérabilité repose sur la définition d'une **interface de programmation d'application binaire** (Application Binary Interface - ABI) standardisée, qui dicte comment les types de données et les appels de fonctions sont structurés au niveau binaire.

### Le Concept d'ABI (Application Binary Interface)

Alors que l'API (Application Programming Interface) définit la compatibilité au niveau du code source, l'**ABI** définit la compatibilité au niveau du code machine binaire. L'ABI spécifie :
* La taille, l'alignement et la disposition en mémoire des types de données.
* La convention d'appel (quels registres CPU sont utilisés pour passer les paramètres de fonction, comment la pile est gérée).
* Le format des fichiers objets et exécutables (par exemple ELF sur Linux, PE sur Windows).

**L'ABI du C est le standard de facto** utilisé pour l'interopérabilité inter-langages. On parle souvent de "C ABI" ou de "C Linkage".

---

### Interopérabilité C / C++ : Le rôle de `extern "C"`

Le C++ est un descendant direct du C, mais il introduit des fonctionnalités complexes comme la surcharge de fonctions, les classes, et les espaces de noms. Pour supporter la surcharge de fonctions, le compilateur C++ utilise un mécanisme appelé **mutilation des noms** (Name Mangling) : il modifie le nom des fonctions dans le fichier objet final pour y intégrer le type des paramètres (par exemple, `void print(int)` devient `_Z5printi`).
* **Le problème** : Un compilateur C classique ne pratique pas le name mangling. Si un programme C tente d'appeler la fonction `print`, l'éditeur de liens échouera car il cherchera le symbole brut `print` et non le symbole mutilé `_Z5printi`.

#### La Solution : La directive `extern "C"`
Pour désactiver le name mangling du compilateur C++ et forcer l'utilisation de la liaison binaire C brute, on encapsule les déclarations dans un bloc `extern "C"`.

```cpp
// Fichier d'en-tête compatible C et C++ (my_module.h)
#ifndef MY_MODULE_H
#define MY_MODULE_H

// La macro __cplusplus est définie uniquement par les compilateurs C++
#ifdef __cplusplus
extern "C" {
#endif

// Déclaration de la fonction avec liaison binaire C
void process_data(int value);

#ifdef __cplusplus
}
#endif

#endif /* MY_MODULE_H */
```

---

### Interopérabilité avec les Langages de Haut Niveau (FFI)

Les langages de haut niveau utilisent un mécanisme appelé **FFI** (Foreign Function Interface) pour charger dynamiquement des bibliothèques partagées C (fichiers `.so` sous Linux, `.dll` sous Windows) et invoquer leurs fonctions directement depuis leur propre environnement d'exécution.

#### 1. Exemple d'appel de code C depuis Python (via `ctypes`)
Soit la bibliothèque C suivante compilée sous le nom `libmath.so` :
```c
// math.c
int add_integers(int a, int b) {
    return a + b;
}
```

On peut charger et appeler cette fonction directement en Python sans écrire de code d'extension complexe :
```python
import ctypes

# 1. Charger la bibliothèque partagée C
lib = ctypes.CDLL("./libmath.so")

# 2. Définir les types des arguments et du retour pour la sécurité
lib.add_integers.argtypes = [ctypes.c_int, ctypes.c_int]
lib.add_integers.restype = ctypes.c_int

# 3. Appeler la fonction C
result = lib.add_integers(15, 27)
print(f"Résultat calculé par le C : {result}") # Affiche 42
```

#### 2. Interopérabilité Rust / C
Rust est conçu pour être un remplaçant moderne du C, mais il garantit une interopérabilité parfaite et sans coût avec le C existant. Rust utilise le mot-clé `extern` pour déclarer des fonctions C externes et le qualificateur `#[no_mangle]` pour exporter des fonctions Rust utilisables en C.

```rust
// Code Rust exportant une fonction vers le C
#[no_mangle]
pub extern "C" fn rust_calculate(a: i32, b: i32) -> i32 {
    a * b
}
```

Le code C peut déclarer et appeler cette fonction Rust comme s'il s'agissait d'une fonction C classique :
```c
extern int rust_calculate(int a, int b);

int main(void) {
    int res = rust_calculate(6, 7); // Appelle le code Rust !
    return 0;
}
```

### Références

1. [System V Application Binary Interface: AMD64 Architecture Processor Supplement.](https://gitlab.com/x86-psABIs/x86-64-ABI)
2. [Python Software Foundation. "ctypes — A foreign function library for Python".](https://docs.python.org/3/library/ctypes.html)
3. [The Rust Project Developers. "The Rust Foreign Function Interface (FFI) Omnibus".](https://doc.rust-lang.org/nomicon/ffi.html)
