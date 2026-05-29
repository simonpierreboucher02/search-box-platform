# C
## Operating System Development Concepts

Le langage C est le langage de choix pour le développement de noyaux de systèmes d'exploitation (comme le noyau Linux, le noyau XNU de macOS, ou Windows). Écrire un système d'exploitation en C nécessite de s'affranchir complètement de la bibliothèque standard (`libc`), car celle-ci s'appuie sur le système d'exploitation pour fonctionner. On entre alors dans le monde du développement **hors-système** (freestanding), où le code C doit configurer directement le processeur, gérer la mémoire physique et orchestrer l'exécution des tâches.

### Environnement Freestanding vs Hosted

Le standard C distingue deux types d'environnements d'exécution pour un programme [1] :

* **Environnement Hosted (Hébergé)** : C'est l'environnement de développement d'applications classique. Le programme s'exécute au-dessus d'un OS. Il dispose de l'intégralité de la bibliothèque standard C (`libc`) et le point d'entrée du programme est la fonction `int main()`.
* **Environnement Freestanding (Autonome / Hors-système)** : C'est l'environnement utilisé pour écrire un chargeur de démarrage (bootloader) ou un noyau d'OS. Le programme s'exécute directement sur le matériel nu. Il ne dispose d'**aucune fonction de la `libc`** (pas de `printf`, pas de `malloc`, pas de `fopen`). Le point d'entrée n'est pas obligatoirement `main` et est défini par le développeur dans le script de liaison.
  * Les seuls en-têtes de la bibliothèque standard autorisés en mode freestanding sont ceux qui ne génèrent pas de code binaire et ne font pas d'appels système, uniquement des définitions de types et de macros : `<stddef.h>`, `<stdint.h>`, `<limits.h>`, `<stdarg.h>`, et `<stdbool.h>`.

Pour compiler du code en mode freestanding avec GCC/Clang :
```bash
gcc -ffreestanding -nostdlib -nostartfiles -O2 kernel.c -o kernel.elf
```

---

### Le Processus de Démarrage (Bootstrapping) et le Code d'Initialisation

Lors de la mise sous tension d'un ordinateur, le processeur s'initialise dans un état matériel très limité (par exemple, le mode réel 16 bits sur les architectures x86) et commence à exécuter le code du micrologiciel (BIOS ou UEFI) stocké sur la carte mère.
1. Le BIOS/UEFI charge un petit programme appelé **bootloader** (comme GRUB) depuis le disque de démarrage.
2. Le bootloader configure le processeur dans un état minimal (activation du mode protégé 32 bits ou du mode long 64 bits, initialisation d'une table des pages basique).
3. Le bootloader charge le binaire du noyau (kernel) en mémoire et saute à son adresse d'entrée.

#### Le Code d'Initialisation en Assembleur (`boot.s`)
Puisque le processeur n'est pas encore totalement configuré, l'entrée du noyau doit être écrite en assembleur pour réaliser les tâches infaisables en C, avant de pouvoir sauter vers la première fonction C du noyau.

```assembly
; Exemple de code d'initialisation x86 (syntaxe NASM)
section .multiboot
align 4
    dd 0x1BADB002             ; Nombre magique Multiboot
    dd 0x00                   ; Drapeaux (Flags)
    dd -(0x1BADB002 + 0x00)   ; Somme de contrôle (Checksum)

section .bootstrap_stack nobits
stack_bottom:
    resb 16384                ; Réserve 16 Ko pour la pile du noyau
stack_top:

section .text
global _start
_init_kernel:
    mov esp, stack_top        ; Configure le pointeur de pile (ESP) obligatoire pour le C
    
    extern kernel_main
    call kernel_main          ; Saute vers la première fonction C du noyau

    cli
.hang:
    hlt                       ; Arrête le CPU si kernel_main retourne
    jmp .hang
```

---

### Gestion de la Mémoire dans le Noyau : Pagination et Allocateur Physique

Dans un noyau d'OS, le C doit implémenter ses propres mécanismes de gestion de la mémoire à partir de rien.

#### 1. L'Allocateur de Pages Physiques (Page Frame Allocator)
Le noyau doit tenir à jour une carte de la mémoire RAM physique disponible pour savoir quelles pages (blocs de 4 Ko) sont libres ou allouées. La technique la plus courante consiste à utiliser un **Bitmap** (un tableau de bits où chaque bit représente l'état d'une page physique) ou une **liste chaînée de pages libres** (Free List).

#### 2. L'Allocateur de Mémoire Virtuelle (Virtual Memory Manager)
Le noyau doit configurer les tables de pages du processeur pour mapper l'espace d'adressage virtuel du noyau et des processus utilisateurs.
* **Le problème de la poule et de l'œuf** : Pour allouer de la mémoire dynamique dans le noyau (équivalent de `malloc`, souvent appelé `kmalloc`), le noyau a besoin d'un allocateur de tas. Mais pour configurer cet allocateur, il doit d'abord mapper des pages de mémoire virtuelle. Le noyau commence donc par utiliser un allocateur très simple appelé *Buddy Allocator* ou *Slab Allocator* travaillant directement sur des pages physiques contiguës.

---

### Multitâche et Ordonnancement (Scheduling)

Le multitâche permet de simuler l'exécution simultanée de plusieurs processus sur un seul cœur CPU en commutant rapidement d'un processus à un autre.

#### La Commutation de Contexte (Context Switching)
La commutation de contexte consiste à suspendre l'exécution d'un processus pour en charger un autre. Cette opération doit être écrite en assembleur car elle manipule directement les registres internes du CPU.
1. Sauvegarder l'état actuel des registres du CPU (y compris le pointeur de pile `ESP/RSP` et le pointeur d'instruction `EIP/RIP`) dans la structure de contrôle du processus (Process Control Block - PCB).
2. Charger l'état des registres du nouveau processus à exécuter depuis son PCB.
3. Modifier le registre de table des pages du processeur (par exemple le registre `CR3` sur x86) pour activer l'espace d'adressage virtuel du nouveau processus.
4. Sauter à l'adresse d'instruction sauvegardée du nouveau processus pour reprendre son exécution.

### Références

1. [ISO/IEC 9899:2011. "Programming Languages — C", Section 5.1.2.1 "Freestanding environment".](https://www.iso.org/standard/74528.html)
2. [Tanenbaum, Andrew S., & Bos, Herbert. (2014). "Modern Operating Systems" (4th ed.). Pearson.](https://www.pearson.com/en-us/subject-catalog/p/modern-operating-systems/P200000003295)
3. [OSDev Wiki. "OSDev Wiki: Operating System Development Resource".](https://wiki.osdev.org/)
