# C
## Performance Engineering and Profiling

L'un des principaux arguments en faveur de l'utilisation du langage C est sa performance brute et sa faible consommation de ressources. Cependant, écrire du code C performant ne relève pas de la conjecture ; cela nécessite une méthodologie scientifique rigoureuse d'ingénierie de la performance, s'appuyant sur des outils de profilage (profiling) pour identifier les goulots d'étranglement (hotspots) réels avant d'appliquer des optimisations ciblées.

### Méthodologie d'Optimisation : Mesurer d'Abord

> "L'optimisation prématurée est la racine de tous les maux (ou presque) en programmation." — Donald Knuth [1]

En ingénierie de la performance, la règle absolue est de **ne jamais optimiser au hasard**. L'intuition humaine est notoirement mauvaise pour deviner où un programme passe réellement son temps d'exécution.
1. **Établir une ligne de base** (baseline) : Mesurer le temps d'exécution global et la consommation mémoire actuels à l'aide de scénarios de test représentatifs de la production.
2. **Profiler le programme** : Utiliser des outils de diagnostic pour identifier la fonction ou la ligne de code exacte qui consomme le plus de cycles CPU ou provoque le plus de cache misses.
3. **Optimiser de manière ciblée** : Appliquer des optimisations uniquement sur le goulot d'étranglement identifié.
4. **Valider l'optimisation** : Mesurer à nouveau pour vérifier si l'optimisation a réellement amélioré les performances sans introduire de bugs ou dégrader d'autres aspects du système.

---

### Outils de Profilage Professionnels sous Linux

#### 1. Gprof (Profilage d'Instrumentation)
Gprof est l'outil de profilage historique du projet GNU. Il nécessite de compiler le programme avec le drapeau spécifique `-pg` :
```bash
gcc -pg -O2 main.c -o app
./app # Génère un fichier de statistiques nommé gmon.out
gprof ./app gmon.out > report.txt
```
* **Limites** : Gprof instrumente le code en insérant des compteurs d'appels. Cela ralentit l'exécution et peut fausser les mesures des fonctions très courtes. De plus, il ne mesure pas le temps passé dans les appels système ou en attente d'I/O.

#### 2. Perf (Profilage par Échantillonnage - Recommandé)
**Perf** est l'outil d'analyse de performance officiel du noyau Linux. Il fonctionne par **échantillonnage statistique** (sampling) à l'aide des compteurs de performance matériels du CPU, ce qui permet de profiler un binaire de production non modifié avec un impact négligeable sur les performances (<1%).

```bash
# 1. Enregistrer l'exécution du programme à une fréquence de 99 Hertz
perf record -F 99 -g ./app

# 2. Analyser le rapport de profilage de manière interactive
perf report
```
Perf permet de visualiser la trace d'appels complète et d'identifier précisément les fonctions consommatrices, ainsi que des métriques de bas niveau comme le nombre d'instructions par cycle (IPC) ou le taux de cache misses.

---

### Techniques d'Optimisation de Bas Niveau

Une fois le goulot d'étranglement localisé, plusieurs techniques d'optimisation de bas niveau peuvent être appliquées :

#### 1. Optimisation des Accès Mémoire (Cache-Friendly Code)
Comme vu dans le Document 9 et 20, la vitesse d'accès à la mémoire RAM est le principal facteur limitant des processeurs modernes.
* **Organiser les structures de données en structures de tableaux** (Structure of Arrays - SoA) plutôt qu'en tableaux de structures (Array of Structures - AoS) pour les boucles critiques, afin de maximiser la localité spatiale dans le cache L1.
* Éviter les listes chaînées ou les arbres dispersés en mémoire pour les calculs intensifs ; leur préférer des tableaux contigus.

#### 2. Élimination des Branchements Conditionnels (Branchless Programming)
Pour éviter les pénalités de mauvaise prédiction de branchement du CPU (branch misprediction), on peut remplacer des structures conditionnelles `if-else` simples par des expressions arithmétiques ou logiques directes.

```c
// Version avec branchement (sensible aux mauvaises prédictions du CPU)
int absolute_value(int x) {
    if (x < 0) return -x;
    else return x;
}

// Version sans branchement (Branchless)
int absolute_value_branchless(int x) {
    int mask = x >> (sizeof(int) * 8 - 1); // Crée un masque de 0xFFFFFFFF si négatif, 0x00000000 si positif
    return (x + mask) ^ mask;
}
```

#### 3. Vectorisation SIMD (Single Instruction Multiple Data)
Les processeurs modernes intègrent des registres vectoriels (comme AVX-512 sur x86 ou NEON sur ARM) capables d'exécuter la même instruction sur plusieurs données simultanément (par exemple, additionner 8 nombres flottants en un seul cycle d'horloge).
* **Vectorisation automatique** : En compilant avec `-O3 -march=native`, le compilateur analyse les boucles indépendantes et génère automatiquement des instructions SIMD.
* **Intrinsèques SIMD** : Si le compilateur ne parvient pas à vectoriser automatiquement, le développeur peut écrire du code vectoriel explicite à l'aide des fonctions intrinsèques fournies par `<immintrin.h>`.

### Références

1. [Knuth, Donald E. (1974). "Structured Programming with go to Statements". ACM Computing Surveys.](https://dl.acm.org/doi/10.1145/356635.356640)
2. [Gregrah, Brendan. (2021). "Systems Performance: Enterprise and the Cloud" (2nd ed.). Addison-Wesley.](https://www.brendangregg.com/systems-performance-2nd-edition.html)
3. [Intel Corporation. "Intel Intrinsics Guide" (for SIMD operations).](https://software.intel.com/sites/landingpage/IntrinsicsGuide/)
