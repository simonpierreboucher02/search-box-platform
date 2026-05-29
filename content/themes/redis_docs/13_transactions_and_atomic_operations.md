# Redis
## Transactions and Atomic Operations

L'exécution de commandes de manière atomique et isolée est une exigence fondamentale pour les systèmes de gestion de bases de données, y compris les bases de données en mémoire comme Redis. Bien que Redis soit intrinsèquement monothread pour l'exécution des commandes, la gestion de la concurrence entre plusieurs clients nécessite des mécanismes spécifiques pour garantir la cohérence des données. Ce document explore en profondeur les transactions et les opérations atomiques dans Redis, en détaillant leurs concepts fondamentaux, leurs mécanismes internes, leur comportement en mémoire et sur le réseau, ainsi que des exemples d'utilisation avancés.

### Overview & Introduction historique/conceptuelle

Historiquement, les bases de données relationnelles ont défini les transactions à travers les propriétés ACID (Atomicité, Cohérence, Isolation, Durabilité). Redis, en tant que magasin de structures de données en mémoire, aborde ces concepts avec une philosophie différente, privilégiant la simplicité et les performances. Les transactions dans Redis ne supportent pas les rollbacks (annulations) en cas d'erreur d'exécution, ce qui constitue une divergence majeure par rapport aux systèmes traditionnels [1].

L'approche de Redis repose sur la sérialisation et l'exécution séquentielle d'un groupe de commandes. Une fois qu'une transaction est déclenchée, aucune commande provenant d'un autre client ne peut être intercalée. Cela garantit une isolation stricte pendant l'exécution. De plus, Redis a introduit le verrouillage optimiste (optimistic locking) via la commande `WATCH`, permettant d'implémenter des comportements de type "Check-and-Set" (CAS) pour gérer les conditions de concurrence sans bloquer les ressources [1].

### Core concepts & Terminology

Pour comprendre les transactions Redis, il est essentiel de maîtriser les commandes de base qui les composent. Le tableau suivant récapitule ces concepts clés :

| Commande | Description | Rôle dans la transaction |
| :--- | :--- | :--- |
| `MULTI` | Marque le début d'un bloc de transaction. | Initialise la file d'attente des commandes pour le client actuel. |
| `EXEC` | Exécute toutes les commandes préalablement mises en file d'attente. | Déclenche l'exécution atomique et séquentielle du bloc. |
| `DISCARD` | Annule la transaction en cours et vide la file d'attente. | Permet d'abandonner les opérations avant leur exécution. |
| `WATCH` | Surveille une ou plusieurs clés pour détecter des modifications. | Fournit un mécanisme de verrouillage optimiste (CAS). |
| `UNWATCH` | Annule la surveillance de toutes les clés précédemment ciblées par `WATCH`. | Réinitialise l'état de surveillance du client. |

Ces commandes forment la base des transactions interactives dans Redis. Il est important de noter que depuis Redis 2.6, les scripts Lua offrent une alternative puissante, car l'exécution d'un script est par nature atomique et transactionnelle [1].

### Internal mechanisms & Data structure internals

Lorsqu'un client émet la commande `MULTI`, Redis modifie l'état de la connexion de ce client pour indiquer qu'il est dans un contexte transactionnel. Les commandes subséquentes ne sont pas exécutées immédiatement. Au lieu de cela, elles sont stockées dans une file d'attente (queue) associée au client. Le serveur répond avec la chaîne `QUEUED` pour chaque commande valide [1].

La file d'attente des transactions est implémentée sous forme de tableau ou de liste liée dans la structure de données représentant le client (`client` struct dans le code source C de Redis). Chaque élément de cette file contient le pointeur vers la fonction de la commande, les arguments fournis et le nombre d'arguments.

Lors de l'appel à `EXEC`, Redis parcourt cette file d'attente et exécute chaque commande séquentiellement. Puisque Redis utilise un modèle d'exécution monothread pour le traitement des commandes, l'exécution de la boucle `EXEC` bloque le traitement des requêtes des autres clients jusqu'à ce que toutes les commandes de la transaction soient terminées. Cela garantit l'atomicité au niveau de l'exécution.

Le mécanisme `WATCH` repose sur une structure de données interne qui mappe les clés surveillées aux clients qui les observent. Lorsqu'une commande modifie une clé (par exemple, `SET`, `INCR`, ou même une expiration), Redis vérifie si cette clé est surveillée. Si c'est le cas, il marque les clients correspondants avec un drapeau (flag) indiquant que leur transaction a échoué (dirty flag). Lors de l'appel à `EXEC`, si ce drapeau est défini pour le client, la transaction est avortée et `EXEC` retourne une réponse nulle (Null reply) [1].

### Memory behavior & Network behavior

Sur le plan de la mémoire, les transactions Redis nécessitent d'allouer de l'espace pour stocker les commandes en file d'attente. Si une transaction contient un nombre massif de commandes avec de gros arguments, cela peut entraîner une consommation de mémoire significative pour le client concerné. Il est donc recommandé de maintenir les transactions aussi courtes que possible.

Concernant le comportement réseau, les transactions interactives (`MULTI` / `EXEC`) impliquent de multiples allers-retours (round-trips) entre le client et le serveur. Chaque commande mise en file d'attente nécessite une requête réseau et une réponse `QUEUED`. Pour optimiser cela, les clients Redis utilisent souvent le pipelining en conjonction avec les transactions, envoyant toutes les commandes du bloc `MULTI`...`EXEC` dans une seule requête TCP, réduisant ainsi drastiquement la latence réseau.

En cas de défaillance du serveur (crash) pendant l'écriture d'une transaction dans le fichier Append-Only File (AOF), il est possible qu'une transaction soit partiellement écrite. Redis détecte cette condition au redémarrage et refuse de démarrer. L'outil `redis-check-aof` permet de tronquer la transaction partielle pour restaurer l'intégrité du fichier [1].

### Common workflows & Advanced techniques

L'un des flux de travail les plus courants implique l'utilisation de `WATCH` pour implémenter des opérations atomiques personnalisées. Par exemple, pour incrémenter une valeur de manière conditionnelle :

```redis
WATCH mykey
val = GET mykey
val = val + 1
MULTI
SET mykey $val
EXEC
```

Si un autre client modifie `mykey` entre le `WATCH` et le `EXEC`, la transaction échouera, et le client devra réessayer l'opération. C'est le principe du verrouillage optimiste.

Une technique avancée consiste à utiliser des scripts Lua au lieu des transactions classiques. Les scripts Lua sont évalués de manière atomique par Redis. Pendant l'exécution d'un script, aucune autre commande n'est traitée. Cela élimine le besoin de `WATCH` et réduit la surcharge réseau, car la logique conditionnelle est exécutée directement sur le serveur.

```lua
-- Exemple de script Lua pour un Check-and-Set
local current = redis.call('GET', KEYS[1])
if current == ARGV[1] then
    return redis.call('SET', KEYS[1], ARGV[2])
else
    return nil
end
```

Depuis Redis 8.4, de nouvelles commandes de comparaison et d'échange (Compare-and-Set) telles que `SET` avec les options `IFEQ`, `IFNE`, et la commande `DELEX` ont été introduites pour simplifier ces opérations atomiques sur les chaînes de caractères sans nécessiter de transactions complexes ou de scripts Lua [1].

### Real-world examples & Production recommendations

Dans des scénarios de production, les transactions sont souvent utilisées pour maintenir la cohérence entre plusieurs structures de données. Par exemple, lors du transfert de fonds entre deux comptes bancaires modélisés par des clés Redis, il est impératif que le débit d'un compte et le crédit de l'autre se produisent simultanément.

Cependant, il est crucial de comprendre la gestion des erreurs. Redis distingue deux types d'erreurs dans une transaction :
1. Les erreurs avant `EXEC` (ex: erreur de syntaxe, limite de mémoire atteinte). Depuis Redis 2.6.5, le serveur détecte ces erreurs lors de la mise en file d'attente et refuse d'exécuter la transaction lors de l'appel à `EXEC` [1].
2. Les erreurs après `EXEC` (ex: opération de liste sur une clé contenant une chaîne). Dans ce cas, Redis n'interrompt pas la transaction. Les commandes valides sont exécutées, et les commandes invalides retournent une erreur. Il n'y a pas de rollback [1].

Recommandations pour la production :
- Préférer les scripts Lua aux transactions `MULTI`/`EXEC` pour les logiques complexes nécessitant des lectures suivies d'écritures conditionnelles, afin de minimiser les allers-retours réseau et d'éviter les échecs liés à `WATCH` sous forte contention.
- Utiliser le pipelining avec `MULTI`/`EXEC` pour réduire la latence.
- Gérer explicitement les échecs de transaction (réponses nulles de `EXEC`) dans le code de l'application en implémentant des mécanismes de réessai (retry) avec un backoff exponentiel.

### Performance, Reliability, Scalability, and Security considerations

**Performance :** Les transactions bloquent le thread principal de Redis pendant l'exécution du bloc `EXEC`. Des transactions trop longues peuvent introduire une latence significative pour les autres clients. Il est impératif de limiter le nombre de commandes par transaction.

**Fiabilité :** L'absence de rollback signifie que l'application doit être conçue pour tolérer des exécutions partielles en cas d'erreurs de type de données (erreurs d'exécution). La persistance AOF garantit que les transactions sont écrites de manière atomique sur le disque via un seul appel système `write(2)` [1].

**Scalabilité :** Dans un environnement Redis Cluster, les transactions (et les scripts Lua) sont limitées aux clés résidant sur le même nœud (hash slot). Tenter d'exécuter une transaction sur des clés réparties sur plusieurs nœuds entraînera une erreur `CROSSSLOT`. Pour contourner cela, il faut utiliser des "hash tags" (ex: `{user:1000}:balance` et `{user:1000}:history`) pour forcer les clés à être allouées au même slot.

**Sécurité :** Les transactions n'introduisent pas de vulnérabilités de sécurité spécifiques, mais l'utilisation de scripts Lua nécessite de la prudence. Les scripts malveillants ou mal conçus (boucles infinies) peuvent bloquer le serveur indéfiniment. Redis fournit la commande `SCRIPT KILL` pour interrompre les scripts en lecture seule qui s'exécutent depuis trop longtemps.

### References

[1] Redis Documentation, "Transactions", https://redis.io/docs/latest/develop/using-commands/transactions/