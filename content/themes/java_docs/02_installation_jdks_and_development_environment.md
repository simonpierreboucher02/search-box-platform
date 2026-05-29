# Java
## Installation, JDKs, and Development Environment

### Overview
La mise en place d'un environnement de développement Java robuste et performant est une étape cruciale pour tout ingénieur logiciel. L'écosystème Java moderne offre une grande variété de distributions du Kit de Développement Java (JDK), chacune répondant à des exigences spécifiques en termes de support, de licences et de performances. Ce document détaille le processus d'installation, la sélection des distributions JDK, la configuration des variables d'environnement, l'utilisation des outils de gestion de versions et la configuration des outils de build et environnements de développement intégrés (IDE) [1].

### Core Concepts and Terminology
*   **Distribution JDK :** Version packagée du code source d'OpenJDK (le projet open-source hébergeant le développement de Java). Bien qu'OpenJDK soit la référence technique, diverses entreprises fournissent des binaires compilés et supportés commercialement ou gratuitement [1].
*   **LTS (Long-Term Support) :** Versions de Java bénéficiant d'un support prolongé (généralement 5 ans ou plus) de la part des principaux fournisseurs. Les versions LTS actuelles majeures sont Java 8, 11, 17 et 21 [2].
*   **Toolchain :** Ensemble d'outils logiciels connectés pour accomplir des tâches de développement complexes (compilation, packaging, exécution).

### JVM Behavior and Runtime Internals
Lors de l'installation d'un JDK, plusieurs exécutables clés sont installés sur la machine hôte. Le comportement de la JVM dépend de la configuration du système d'exploitation et de la manière dont ces outils sont invoqués :
*   `java` : Lance la JVM en chargeant la classe spécifiée ou en exécutant un fichier JAR. Il initialise le runtime, configure le gestionnaire de mémoire (Garbage Collector) et démarre le thread principal (*main*).
*   `javac` : Le compilateur Java qui traduit le code source lisible par l'homme en bytecode interprétable par la JVM.
*   `jcmd` : Un outil de diagnostic polyvalent permettant d'envoyer des demandes de contrôle à une JVM en cours d'exécution (par exemple, pour obtenir un thread dump ou un heap dump).

### Selection of JDK Distributions
Le choix de la distribution JDK dépend des besoins de production, de conformité légale et de support.

| Distribution | Fournisseur | Licence | Caractéristiques Clés |
| :--- | :--- | :--- | :--- |
| **Temurin (Adoptium)** | Eclipse Foundation | GPLv2 w/ CPE | Neutre, hautement testée via la suite de tests AQAvit, recommandée pour un usage général gratuit [3]. |
| **Oracle JDK** | Oracle | OTN / NFTC | Gratuite pour le développement et la production sous conditions (NFTC pour les versions récentes), support commercial payant disponible [1]. |
| **Amazon Corretto** | Amazon | GPLv2 w/ CPE | Optimisée pour AWS, correctifs de sécurité à long terme gratuits, très stable en production cloud [4]. |
| **Liberica JDK** | BellSoft | GPLv2 w/ CPE | Distribution recommandée par Spring Boot, propose des images Docker ultra-légères basées sur Alpine Linux. |
| **Microsoft Build of OpenJDK** | Microsoft | GPLv2 w/ CPE | Optimisée pour Azure et les environnements Windows/Enterprise. |

### Installation and Version Management
Pour éviter les conflits de versions sur une même machine de développement, il est fortement déconseillé d'installer manuellement les JDK dans les répertoires système globaux sans outil de gestion. 

#### Utilisation de SDKMAN! (Recommandé sur Unix/macOS/WSL)
SDKMAN! est un outil en ligne de commande permettant de gérer plusieurs versions de kits de développement logiciels parallèles.
```bash
# Installation de SDKMAN!
curl -s "https://get.sdkman.io" | bash
source "$HOME/.sdkman/bin/sdkman-init.sh"

# Installer Java 21 Temurin
sdk install java 21.0.2-tem

# Définir la version par défaut
sdk default java 21.0.2-tem
```

#### Variables d'Environnement Clés
*   `JAVA_HOME` : Doit pointer vers le répertoire racine de l'installation du JDK actif (par exemple, `/home/ubuntu/.sdkman/candidates/java/current`). De nombreux outils (Maven, Gradle, IDE) s'appuient exclusivement sur cette variable pour localiser le compilateur et le runtime.
*   `PATH` : Doit inclure `$JAVA_HOME/bin` pour permettre l'exécution directe des commandes `java`, `javac` et autres depuis n'importe quel terminal.

### IDE and Build Tools Configuration
Le développement Java moderne repose sur des outils de build standardisés qui gèrent le cycle de vie de l'application et ses dépendances.

*   **Apache Maven :** Utilise un fichier de configuration XML (`pom.xml`) basé sur un modèle de projet objet (POM). Il impose une structure de projet stricte et conventionnelle.
*   **Gradle :** Utilise un DSL basé sur Groovy ou Kotlin (`build.gradle.kts`). Il offre une plus grande flexibilité et des performances accrues grâce à un système de cache incrémental avancé.

**Structure de projet standardisée (Maven/Gradle) :**
```
mon-projet/
├── src/
│   ├── main/
│   │   ├── java/         # Code source Java
│   │   └── resources/    # Fichiers de configuration, propriétés, etc.
│   └── test/
│       ├── java/         # Tests unitaires et d'intégration
│       └── resources/    # Ressources dédiées aux tests
├── pom.xml               # Configuration Maven
└── build.gradle.kts      # Configuration Gradle
```

### Common Mistakes
*   **Mélanger JRE et JDK :** Tenter de compiler du code ou d'exécuter des outils de build avec un JRE uniquement. Un JDK est requis pour tout environnement de développement.
*   **Conflits de variables d'environnement :** Avoir une variable `JAVA_HOME` pointant vers une version de Java (ex. Java 11) alors que le `PATH` pointe vers une autre version (ex. Java 17). Cela provoque des erreurs de compilation mystérieuses ("Unsupported class file version").
*   **Ignorer le fichier .gitignore :** Commiter les répertoires générés par les IDE (comme `.idea/`, `.settings/`) ou par les outils de build (comme `target/`, `build/`) dans le système de contrôle de version Git.

### Advanced Techniques: Custom Runtimes with jlink
Depuis l'introduction du système de modules (JPMS) en Java 9, il est possible de créer un runtime Java personnalisé et minimaliste contenant uniquement les modules requis par l'application, réduisant ainsi l'empreinte mémoire et la surface d'attaque en production [5].

```bash
# Exemple de création d'un runtime minimal contenant uniquement le module java.base
jlink --module-path $JAVA_HOME/jmods \
      --add-modules java.base \
      --output /home/ubuntu/mini-runtime \
      --strip-debug \
      --compress=2 \
      --no-header-files \
      --no-man-pages
```

### Performance, Security, and Scalability Considerations
*   **Performance :** Utiliser des outils de build récents (comme Gradle 8+) qui tirent parti des démons d'arrière-plan pour accélérer les temps de compilation incrémentale.
*   **Sécurité :** Configurer les IDE et les outils de build pour analyser automatiquement les vulnérabilités des dépendances tierces (par exemple, via le plugin OWASP Dependency-Check ou Snyk).
*   **Scalabilité :** Configurer des caches de build partagés au sein des équipes de développement pour éviter de recompiler inutilement le code partagé.

### Production Recommendations
Pour les déploiements en production, privilégiez des images de conteneurs multi-étapes (*multi-stage builds*) dans Docker. Utilisez un JDK complet pour compiler l'application, puis copiez le fichier JAR généré dans une image finale contenant uniquement un JRE ou un runtime personnalisé généré par `jlink`.

### References
*   [1] [Oracle JDK Installation Guide](https://docs.oracle.com/en/java/javase/21/install/)
*   [2] [Java Version History and Support Roadmap](https://www.oracle.com/java/technologies/java-se-support-roadmap.html)
*   [3] [Eclipse Adoptium - Temurin](https://adoptium.net/temurin/)
*   [4] [Amazon Corretto Documentation](https://aws.amazon.com/corretto/)
*   [5] [JEP 282: jlink: The Java Linker](https://openjdk.org/jeps/282)
