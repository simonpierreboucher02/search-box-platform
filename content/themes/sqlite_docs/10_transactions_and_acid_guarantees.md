# SQLite
## Transactions and ACID Guarantees

### Overview
SQLite est réputé pour sa fiabilité exceptionnelle et sa conformité stricte aux propriétés ACID (Atomicité, Cohérence, Isolation, Durabilité) [1]. Même en cas de panne de courant, de crash du système d'exploitation ou d'arrêt brutal de l'application au milieu d'une transaction d'écriture, SQLite garantit que la base de données ne sera pas corrompue et sera restaurée dans un état parfaitement cohérent lors de sa prochaine ouverture [1] [2].

### Core Concepts and Terminology
* **ACID** :
  * **Atomicité** : Toutes les modifications d'une transaction sont appliquées avec succès, ou aucune ne l'est [1].
  * **Cohérence** : La base de données passe d'un état valide à un autre état valide, en respectant toutes les contraintes du schéma [1].
  * **Isolation** : Les transactions s'exécutent de manière indépendante ; les modifications d'une transaction en cours ne sont pas visibles par les autres connexions [1].
  * **Durabilité** : Une fois la transaction validée (commit), les modifications sont enregistrées de manière permanente sur le disque et survivent aux pannes [1].
* **Rollback Journal (Journal de retour arrière)** : Le mécanisme par défaut de SQLite pour garantir l'atomicité. Il stocke les pages d'origine avant modification [1] [2].
* **Hot Journal (Journal actif)** : Un fichier journal laissé sur le disque après un crash, contenant les données nécessaires pour restaurer la base de données lors du prochain accès [2].
* **Atomic Commit (Validation atomique)** : Le protocole en plusieurs étapes utilisé par le Pager pour écrire les modifications sur le disque de manière sécurisée [1] [2].

### How SQLite Implements ACID (The Rollback Journal Mode)
Dans le mode de journalisation traditionnel (Rollback Journal), le processus de validation d'une transaction d'écriture se déroule selon les étapes physiques rigoureuses suivantes [2] :

```
[Début de Transaction]
       |
       v
1. Obtenir un verrou RESERVED sur la base de données.
       |
       v
2. Créer le fichier journal de rollback (`base.db-journal`).
       |
       v
3. Écrire les pages originales (non modifiées) dans le fichier journal.
       |
       v
4. Synchroniser le fichier journal sur le disque physique (`fsync()`).
       |
       v
5. Modifier les pages de données directement dans le cache mémoire de l'application.
       |
       v
6. Obtenir un verrou EXCLUSIVE, puis écrire les pages modifiées dans le fichier principal (`base.db`).
       |
       v
7. Synchroniser le fichier de base de données principal sur le disque physique (`fsync()`).
       |
       v
8. Supprimer le fichier journal de rollback (ou tronquer son en-tête).
       |
       v
[Transaction validée et durable - Libérer les verrous]
```

#### Gestion des Crashs et Récupération (Recovery)
Si l'alimentation électrique est coupée à l'étape 5, le fichier principal n'a pas été modifié. Lors du redémarrage, SQLite constate que le fichier journal est vide ou incomplet et l'ignore.
Si le crash survient à l'étape 6 ou 7, le fichier principal est partiellement modifié et donc incohérent. Lors du prochain accès à la base de données, SQLite détecte la présence d'un **Hot Journal** (un fichier journal existant alors que la base de données n'est pas verrouillée) [2]. SQLite applique alors immédiatement l'étape de récupération : il lit le fichier journal et réécrit l'ensemble des pages d'origine dans le fichier principal, annulant ainsi proprement la transaction interrompue avant de permettre toute lecture ou écriture [2].

### Isolation Levels in SQLite
SQLite supporte le niveau d'isolation **Serializable** [1].
* Dans le mode Rollback Journal traditionnel, l'isolation est assurée par des verrous exclusifs : un rédacteur bloque tous les lecteurs, et les lecteurs bloquent le rédacteur [2].
* En mode WAL (Write-Ahead Logging), l'isolation est améliorée : les lecteurs n'interrompent pas les rédacteurs, et le rédacteur n'interrompt pas les lecteurs. Les lecteurs lisent une version figée de la base de données correspondant à l'état du dernier commit au moment où leur transaction a commencé [3].

### Best Practices and Production Recommendations
* **Regrouper les écritures dans des transactions explicites** : Ne lancez jamais de multiples écritures individuelles. Utilisez `BEGIN TRANSACTION;` au début et `COMMIT;` à la fin. Cela évite à SQLite de devoir exécuter le protocole d'atomic commit complet (avec de multiples appels système `fsync()` extrêmement lents) pour chaque ligne insérée [2].
* **Choisir le bon mode de synchronisation** :
  * `PRAGMA synchronous = FULL;` (par défaut) : Offre la sécurité maximale mais est plus lent car il attend que le disque physique confirme l'écriture à chaque étape critique [2].
  * `PRAGMA synchronous = NORMAL;` : Fortement recommandé en mode WAL. Les transactions restent entièrement protégées contre les crashs de l'application, bien qu'il existe un risque minime de perte de la toute dernière transaction en cas de panne de courant totale du serveur [3]. Les performances d'écriture sont considérablement accrues.
* **Ne pas interrompre le processus de récupération** : Si vous constatez la présence d'un fichier `-journal` ou `-wal` après un crash, ne tentez pas de le supprimer manuellement. Laissez SQLite ouvrir la base de données normalement ; il effectuera la récupération de manière totalement transparente et sécurisée en quelques millisecondes [2].

### Common Mistakes
* **Oublier de gérer les transactions imbriquées** : SQLite ne supporte pas les transactions imbriquées de manière native. Si vous exécutez `BEGIN` alors qu'une transaction est déjà active, SQLite lèvera une erreur. Pour implémenter des sous-transactions sécurisées, utilisez le mécanisme de **SAVEPOINT** (`SAVEPOINT mon_point;` et `RELEASE mon_point;`) [2].
* **Ignorer le code de retour de `COMMIT`** : Croire que l'appel à `COMMIT` réussit toujours. Si le disque est plein ou si un verrou n'a pas pu être obtenu, le `COMMIT` peut échouer et retourner `SQLITE_BUSY` ou `SQLITE_FULL`. Votre application doit impérativement vérifier ce code de retour pour s'assurer de la durabilité des données.

### References
[1] SQLite Documentation (Features). https://sqlite.org/docs.html  
[2] File Locking And Concurrency In SQLite Version 3. https://sqlite.org/lockingv3.html  
[3] Write-Ahead Logging. https://sqlite.org/wal.html
