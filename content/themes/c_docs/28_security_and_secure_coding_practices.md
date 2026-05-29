# C
## Security and Secure Coding Practices

Le langage C offre un contrôle total sur la mémoire et le matériel, mais cette liberté s'accompagne d'une absence quasi-totale de filets de sécurité à l'exécution. C'est pourquoi le C est historiquement le langage le plus associé aux vulnérabilités de sécurité logicielles. Écrire du code C de niveau production exige l'application systématique de pratiques de codage sécurisées et l'intégration de mécanismes de durcissement (hardening) lors de la compilation.

### Les Vulnérabilités de Sécurité Majeures en C

La quasi-totalité des failles de sécurité en C proviennent d'une mauvaise gestion de la mémoire ou des types.

#### 1. Le Dépassement de Tampon sur la Pile (Stack Buffer Overflow)
Se produit lorsqu'un programme écrit plus de données dans un tampon alloué sur la pile que ce que ce dernier peut contenir.
* **Le danger d'exploitation** : Comme vu dans le Document 7, le cadre de pile contient l'**adresse de retour** de la fonction courante. Si un attaquant parvient à déborder d'un tableau local, il peut écraser cette adresse de retour pour la faire pointer vers un code malveillant qu'il a injecté en mémoire (shellcode) ou vers une fonction système existante (attaque *Return-to-libc*).

#### 2. Les Corruptions de Tas (Heap Corruption / Use-After-Free)
L'exploitation des pointeurs suspendus (dangling pointers) après un `free()` permet à un attaquant de modifier les structures de données internes de l'allocateur de mémoire ou de réutiliser un bloc de mémoire réalloué à un autre objet sensible pour en détourner l'usage.

#### 3. Les Dépassements d'Entiers (Integer Overflow / Underflow)
Comme vu dans le Document 5, le dépassement d'un entier signé ou la conversion implicite d'un entier signé négatif en un grand entier non signé peut fausser les calculs de taille lors d'allocations de mémoire.

```c
// EXEMPLE DE VULNÉRABILITÉ MAJEURE (Dépassement d'entier menant à un Buffer Overflow)
void process_packets(int num_packets) {
    if (num_packets > 100) return; // Semble sécurisé...
    
    // Si num_packets est négatif (ex: -5), la multiplication peut déborder ou être mal interprétée
    size_t size = num_packets * sizeof(Packet); 
    Packet *buffer = malloc(size); // Allocation d'une taille minuscule ou nulle
    
    for (int i = 0; i < num_packets; i++) {
        buffer[i] = read_packet_from_network(); // Écrit hors limites ! CORRUPTION !
    }
}
```

---

### Pratiques de Codage Sécurisées (Secure Coding)

Pour éliminer ces vulnérabilités à la source, les règles suivantes doivent être appliquées de manière non négociable en production :

* **Vérification systématique des limites** : Ne jamais assumer qu'une entrée utilisateur ou réseau respecte la taille attendue. Valider explicitement les tailles avant toute copie de données.
* **Bannir les fonctions obsolètes de la `libc`** : Remplacer systématiquement `gets()`, `strcpy()`, `strcat()`, `sprintf()` par leurs équivalents sécurisés comme `fgets()`, `snprintf()`, ou `memset_explicit()` [1].
* **Initialisation systématique** : Ne jamais laisser une variable locale ou un pointeur non initialisé. Utiliser l'initialisation vide `{}` de C23 pour mettre à zéro toutes les structures [2].
* **Mettre les pointeurs à `nullptr` après libération** : Immédiatement après un appel à `free(ptr)`, affecter `ptr = nullptr;` pour éliminer tout risque d'utilisation après libération (Use-After-Free).

---

### Mécanismes de Durcissement (Hardening) du Compilateur

Les compilateurs et éditeurs de liens modernes proposent des technologies de durcissement extrêmement efficaces pour intercepter ou bloquer l'exploitation des vulnérabilités résiduelles à l'exécution. Ces options doivent être activées sur toutes les chaînes de compilation de production.

| Option de Compilation (GCC/Clang) | Technologie de Durcissement | Description et Mécanisme de Protection |
| :--- | :--- | :--- |
| **`-fstack-protector-strong`** | Canaris de pile (Stack Canaries) | Insère une valeur aléatoire secrète (le "canari") sur la pile juste avant l'adresse de retour. Avant de retourner, la fonction vérifie si le canari a été modifié. Si oui, le programme s'arrête immédiatement pour empêcher le détournement. |
| **`-D_FORTIFY_SOURCE=2`** | Fortification de la `libc` | Remplace les appels aux fonctions de manipulation de chaînes (comme `memcpy`) par des variantes sécurisées qui vérifient dynamiquement la taille des tampons de destination à l'exécution si elle est connue. |
| **`-fPIE -pie`** | Position Independent Executable | Génère un exécutable dont le code peut être chargé n'importe où en mémoire virtuelle. Indispensable pour permettre au système d'exploitation d'appliquer l'**ASLR** (Address Space Layout Randomization), qui rend l'adresse des fonctions imprévisible pour un attaquant. |
| **`-Wl,-z,relro -Wl,-z,now`** | RELRO (Read-Only Relocations) | Force l'éditeur de liens à marquer la table de résolution des fonctions externes (GOT - Global Offset Table) en lecture seule après le chargement du programme, empêchant les attaques par écrasement de pointeurs de fonctions de la `libc`. |

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 7.24 "String handling <string.h>".](https://www.iso-9899.info/wiki/The_Standard)
2. [Seacord, Robert C. (2020). "Effective C: An Introduction to Professional C Programming", Chapter 10: "Security and Integrity". No Starch Press.](https://nostarch.com/effective_c)
3. [OWASP Foundation. "OWASP Top 10 Software Security Vulnerabilities".](https://owasp.org/www-project-top-ten/)
