# C
## File Systems and Input/Output

La gestion des entrées/sorties (I/O) et des fichiers en C s'effectue principalement à travers la bibliothèque standard `<stdio.h>`. Le C propose un modèle d'I/O basé sur la notion de **flux** (streams), qui masque les détails matériels sous-jacents (disques durs, terminaux, connexions réseau) derrière une interface uniforme. Ce document détaille le fonctionnement des flux, la différence entre I/O tamponnées et non tamponnées, et la gestion sécurisée des fichiers.

### Le Modèle de Flux (Streams) et la structure `FILE`

En C, l'accès à un fichier ou à un périphérique se fait via un pointeur vers une structure opaque appelée `FILE`. Cette structure contient les métadonnées nécessaires à la gestion du flux (position actuelle, buffers internes, indicateurs d'erreurs et de fin de fichier).

#### Les Flux Standardisés :
Au démarrage du programme, trois flux sont automatiquement ouverts par l'environnement d'exécution :
* `stdin` (Standard Input) : Entrée standard (généralement le clavier, descripteur de fichier POSIX `0`).
* `stdout` (Standard Output) : Sortie standard (généralement l'écran, descripteur de fichier POSIX `1`).
* `stderr` (Standard Error) : Sortie d'erreur standard (généralement l'écran, non tamponnée, descripteur POSIX `2`).

---

### Mécanismes de Tamponnage (Buffering)

Pour éviter de solliciter le système d'exploitation et le disque physique à chaque écriture d'octet (ce qui détruirait les performances), la `libc` utilise des tampons (buffers) mémoire internes.

Le standard C définit trois modes de tamponnage [1] :

* **Tamponnage Complet (Fully Buffered - `_IOFBF`)** : Les données ne sont réellement écrites sur le disque (ou lues depuis le disque) que lorsque le tampon interne est complètement plein (généralement 4 Ko ou 8 Ko). C'est le mode par défaut pour tous les fichiers physiques.
* **Tamponnage par Ligne (Line Buffered - `_IOLBF`)** : Les données sont écrites dès qu'un caractère de saut de ligne (`'\n'`) est rencontré, ou lorsque le tampon est plein. C'est le mode par défaut pour `stdout` lorsqu'il est connecté à un terminal interactif.
* **Non Tamponné (Unbuffered - `_IONBF`)** : Les données sont transmises immédiatement au système d'exploitation sans aucun stockage intermédiaire. C'est le mode par défaut pour `stderr`.

#### Forcer l'Écriture Physique (`fflush`)
Pour vider manuellement le tampon d'un flux d'écriture et forcer la transmission des données au système d'exploitation sans attendre que le tampon soit plein, on utilise la fonction `fflush(FILE *stream)`.
* *Attention* : Appliquer `fflush` sur un flux d'entrée (`stdin`) est un **comportement indéfini** selon le standard C, bien que certaines implémentations non standard (comme MSVC) le supportent.

---

### Opérations Fondamentales sur les Fichiers

#### 1. Ouverture et Fermeture
L'ouverture d'un fichier s'effectue via `fopen()`, en spécifiant le mode d'accès :
* `"r"` (Lecture seule), `"w"` (Écriture avec écrasement), `"a"` (Ajout à la fin).
* `"rb"`, `"wb"`, `"ab"` (Modes binaires, indispensables sous Windows pour éviter la conversion automatique des caractères de fin de ligne `\r\n` en `\n`).

```c
FILE *f = fopen("data.bin", "rb");
if (f == NULL) {
    perror("Erreur lors de l'ouverture du fichier");
    return;
}
// Traitement...
fclose(f); // Ne pas oublier de fermer pour libérer le descripteur du système d'exploitation
```

#### 2. Lecture et Écriture Séquentielles
* **`fread` / `fwrite`** : Fonctions d'I/O binaires à haute performance. Elles lisent/écrivent des blocs de taille fixe directement depuis/vers le tampon.
* **`fgets` / `fputs`** : Lecture/écriture de chaînes de caractères par ligne. `fgets` est hautement sécurisé car il nécessite de spécifier la taille maximale du tampon de destination, évitant ainsi tout débordement.
* **`fscanf` / `fprintf`** : I/O formatées. `fprintf` est indispensable pour générer des fichiers texte structurés.

```c
// Lecture sécurisée d'une ligne de texte
char buffer[256];
if (fgets(buffer, sizeof(buffer), stdin) != NULL) {
    printf("Saisie : %s", buffer);
}
```

---

### Positionnement dans un Fichier (I/O Aléatoires)

La bibliothèque standard fournit des fonctions pour se déplacer arbitrairement dans un fichier :
* `ftell(FILE *stream)` : Renvoie la position actuelle dans le fichier (décalage en octets par rapport au début).
* `fseek(FILE *stream, long offset, int whence)` : Modifie la position actuelle. `whence` peut valoir `SEEK_SET` (début du fichier), `SEEK_CUR` (position actuelle), ou `SEEK_END` (fin du fichier).

#### Limitation Historique et Alternative Moderne
La fonction `fseek` utilise un type `long` pour le décalage, ce qui limite son utilisation à des fichiers de moins de 2 Go sur les architectures où `long` est codé sur 32 bits (comme Windows 64 bits ou les systèmes 32 bits).
* **Alternative POSIX** : Utiliser `fseeko()` et `ftello()` qui utilisent le type `off_t` (généralement codé sur 64 bits, permettant de gérer des fichiers de plusieurs téraoctets).

### Références

1. [ISO/IEC 9899:2011. "Programming Languages — C", Section 7.21 "Input/output <stdio.h>".](https://www.iso.org/standard/74528.html)
2. [Kerrisk, Michael. (2010). "The Linux Programming Interface". No Starch Press.](https://man7.org/tlpi/)
3. [IEEE Std 1003.1-2017. "The Open Group Base Specifications Issue 7" (POSIX specifications).](https://pubs.opengroup.org/onlinepubs/9699919799/)
