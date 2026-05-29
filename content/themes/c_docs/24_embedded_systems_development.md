# C
## Embedded Systems Development

Le langage C est le standard incontesté du développement de systèmes embarqués et de micrologiciels (firmware) pour microcontrôleurs. Dans ces environnements contraints, le programme s'exécute souvent sur du matériel "bare-metal" (sans système d'exploitation sous-jacent). Le développeur C doit interagir directement avec les registres matériels, gérer finement la mémoire physique et optimiser le code pour minimiser la consommation d'énergie et l'empreinte mémoire.

### Compilation Croisée (Cross-Compilation)

Dans le développement embarqué, le code est écrit et compilé sur une machine de développement puissante (la machine **hôte**, par exemple un PC x86_64) mais est destiné à s'exécuter sur une architecture matérielle totalement différente (la machine **cible**, par exemple un microcontrôleur ARM Cortex-M, RISC-V, ou AVR). Ce processus s'appelle la **compilation croisée**.

#### Exemple d'invocation de compilateur croisé (GCC pour ARM Cortex-M) :
```bash
arm-none-eabi-gcc -mcpu=cortex-m4 -mthumb -O2 -std=c17 -c main.c -o main.o
```
* `arm-none-eabi-` : Indique l'architecture cible (ARM), l'absence de système d'exploitation (`none`, bare-metal), et l'interface de programmation d'application binaire (`eabi`).

---

### Le Rôle Crucial du Qualificateur `volatile`

Le qualificateur `volatile` est l'un des concepts les plus importants et les plus mal compris du C embarqué. Il indique au compilateur que la valeur de la variable peut être modifiée par des facteurs externes au programme (comme une interruption matérielle ou un registre périphérique d'E/S) à tout instant.

#### Impact sur l'Optimisation du Compilateur :
Par défaut, si un compilateur voit une boucle lisant plusieurs fois la même variable sans la modifier à l'intérieur de la boucle, il va optimiser le code en plaçant la variable dans un registre du CPU pour éviter des accès RAM lents.
* Si la variable représente un registre matériel (par exemple, le statut d'un bouton poussoir ou l'arrivée d'un octet sur un port série), l'optimisation va "geler" la lecture sur la première valeur lue, rendant le programme incapable de détecter les changements matériels réels.
* **Le mot-clé `volatile` force le compilateur à générer une instruction de lecture/écriture physique en mémoire RAM à chaque accès**, interdisant toute mise en cache dans les registres.

```c
// Définition d'un pointeur vers un registre matériel (ex: LED d'état)
#define LED_REGISTER_ADDR  0x40021018
volatile uint32_t * const LED_REG = (volatile uint32_t *)LED_REGISTER_ADDR;

void blink_led(void) {
    *LED_REG |= (1 << 5);  // Allume la LED (Bit 5 à 1) - Écriture forcée
    *LED_REG &= ~(1 << 5); // Éteint la LED (Bit 5 à 0) - Écriture forcée
}
```

---

### Manipulation de Registres par Masquage de Bits

En programmation bare-metal, la configuration des périphériques matériels (UART, SPI, Timers) s'effectue en lisant et en écrivant des bits spécifiques dans des registres mappés en mémoire (Memory-Mapped I/O - MMIO).

#### Opérations Idiomatiques de Manipulation de Bits :

```c
uint8_t register_val = 0x00;

// 1. Forcer un bit à 1 (Set Bit) - Utilisation du OU bit-à-bit
register_val |= (1 << 3); // Force le bit 3 à 1

// 2. Forcer un bit à 0 (Clear Bit) - Utilisation du ET et du complément
register_val &= ~(1 << 3); // Force le bit 3 à 0

// 3. Basculer un bit (Toggle Bit) - Utilisation du XOR
register_val ^= (1 << 3); // Inverse l'état du bit 3

// 4. Tester l'état d'un bit
if (register_val & (1 << 3)) {
    // Le bit 3 est à 1
}
```

---

### Gestion des Interruptions (Interrupt Service Routines - ISR)

Une **interruption** est un événement matériel qui suspend instantanément l'exécution du programme principal pour forcer le CPU à exécuter une fonction spécifique appelée **ISR** (Interrupt Service Routine).

#### Contraintes de Conception des ISR :
* **Vitesse d'exécution** : Une ISR doit être extrêmement courte et rapide. Elle ne doit effectuer aucune opération bloquante (pas d'I/O lente, pas d'attente active).
* **Pas d'allocation dynamique** : Appeler `malloc` ou `free` dans une ISR est strictement interdit car ces fonctions ne sont pas réentrantes et peuvent corrompre le tas si l'interruption survient pendant un `malloc` du programme principal.
* **Communication avec le programme principal** : Toutes les variables partagées entre une ISR et le programme principal doivent obligatoirement être déclarées **`volatile`** et, si nécessaire, les accès dans le programme principal doivent être protégés par des sections critiques désactivant temporairement les interruptions pour garantir l'atomicité.

```c
// Variable globale partagée avec l'ISR
volatile uint32_t system_ticks = 0;

// Fonction d'interruption du Timer système (appelée automatiquement par le matériel)
void SysTick_Handler(void) {
    system_ticks++; // Incrémentation rapide
}
```

### Références

1. [ISO/IEC WG14. "C23 Draft Specification N3220", Section 6.7.3 "Type qualifiers".](https://www.iso-9899.info/wiki/The_Standard)
2. [Barr, Michael, & Massa, Anthony. (2006). "Programming Embedded Systems: With C and GNU Development Tools" (2nd ed.). O'Reilly Media.](https://www.oreilly.com/library/view/programming-embedded-systems/0596009836/)
3. [Arm Limited. "Arm Cortex-M4 Devices Generic User Guide".](https://developer.arm.com/documentation/dui0553/latest/)
