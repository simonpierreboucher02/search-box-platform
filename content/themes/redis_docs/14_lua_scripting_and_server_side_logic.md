# Redis
## 14. Lua Scripting and Server-Side Logic

L'introduction de la programmabilité côté serveur dans Redis a marqué une évolution majeure dans la manière dont les développeurs interagissent avec cette base de données en mémoire. En permettant l'exécution de scripts Lua directement sur le serveur, Redis offre la possibilité de déporter une partie de la logique applicative au plus près des données. Cette approche, souvent qualifiée de "data locality", réduit considérablement la latence réseau et permet d'exécuter des opérations complexes de manière atomique. Ce document explore en profondeur les mécanismes internes, les concepts fondamentaux, et les meilleures pratiques liés au scripting Lua et à la logique côté serveur dans Redis.

### Overview & Introduction historique/conceptuelle

Historiquement, Redis a été conçu comme un serveur de structures de données (Data Structure Server) offrant un ensemble de commandes spécialisées pour manipuler des types de données fondamentaux (chaînes, listes, ensembles, hachages, etc.). Bien que ces commandes couvrent la majorité des besoins, les développeurs se heurtaient parfois à des limitations lorsqu'ils devaient exécuter des transactions complexes impliquant plusieurs clés ou des conditions logiques. L'utilisation de pipelines ou de transactions classiques (`MULTI`/`EXEC`) ne permettait pas toujours de résoudre ces problèmes, notamment lorsque le résultat d'une commande dépendait du résultat d'une commande précédente.

Pour pallier cette limitation, Redis a introduit le support du scripting Lua à partir de la version 2.6.0. Lua, un langage de script léger, rapide et embarquable, a été choisi pour sa simplicité et ses performances. L'intégration d'un interpréteur Lua 5.1 directement dans le moteur de Redis permet aux utilisateurs de soumettre des scripts personnalisés via la commande `EVAL`. Ces scripts sont exécutés de manière atomique, garantissant qu'aucune autre commande ne peut interférer pendant leur exécution.

Avec la version 7.0, Redis a franchi une nouvelle étape en introduisant les "Redis Functions". Contrairement aux scripts `EVAL` qui sont considérés comme faisant partie de l'application cliente et sont éphémères, les fonctions sont des éléments de base de données de première classe. Elles peuvent être chargées, versionnées et persistées, offrant ainsi une meilleure séparation entre la logique applicative et la logique de la base de données [1].

### Core concepts & Terminology

La compréhension du scripting Lua dans Redis repose sur plusieurs concepts clés qui définissent la manière dont les scripts interagissent avec le serveur et les données.

| Concept | Description |
| :--- | :--- |
| **EVAL / EVALSHA** | Commandes permettant d'exécuter un script Lua. `EVAL` prend le code source du script, tandis que `EVALSHA` utilise le hash SHA1 d'un script préalablement chargé dans le cache du serveur. |
| **Atomicity** | Propriété fondamentale garantissant que l'exécution d'un script bloque toutes les autres opérations du serveur. Les effets du script sont appliqués en totalité ou pas du tout. |
| **KEYS & ARGV** | Variables globales injectées dans l'environnement Lua. `KEYS` contient les noms des clés Redis manipulées par le script, et `ARGV` contient les arguments supplémentaires. |
| **redis.call() / redis.pcall()** | Fonctions de l'API Lua permettant d'invoquer des commandes Redis depuis le script. `redis.call()` lève une exception Lua en cas d'erreur, tandis que `redis.pcall()` retourne l'erreur pour permettre une gestion personnalisée. |
| **Script Cache** | Mécanisme interne stockant les scripts compilés (identifiés par leur SHA1) pour éviter de recompiler le même script à chaque exécution, optimisant ainsi les performances et la bande passante. |
| **Redis Functions** | (Depuis Redis 7.0) Logique programmée persistée et gérée par le serveur, contrairement aux scripts `EVAL` qui sont éphémères et gérés par le client. |
| **Data Locality** | Principe consistant à exécuter la logique de traitement là où résident les données, minimisant ainsi les allers-retours réseau. |

### Internal mechanisms & Data structure internals

L'exécution de scripts Lua dans Redis repose sur une architecture soigneusement conçue pour garantir la sécurité, l'isolation et les performances. Redis intègre un interpréteur Lua 5.1 standard, mais l'exécute dans un environnement "bac à sable" (sandbox) strict.

Le bac à sable empêche les scripts d'accéder au système hôte sous-jacent. Les appels système, l'accès au système de fichiers, ou les communications réseau depuis le script sont formellement interdits. De plus, la déclaration de variables globales en Lua est bloquée pour éviter les fuites d'état entre différentes exécutions de scripts. Toutes les variables doivent être déclarées localement (avec le mot-clé `local`). L'utilisation de la fonction `require` pour charger des modules Lua externes est également désactivée, limitant les scripts aux bibliothèques standard fournies par Redis (comme `math`, `string`, `table`, et `cjson`) [2].

En mémoire, Redis gère un dictionnaire (implémenté via la structure `dict` interne de Redis) qui fait office de cache de scripts. Les clés de ce dictionnaire sont les empreintes SHA1 des scripts, et les valeurs sont les fonctions Lua compilées. Lorsqu'un client utilise `SCRIPT LOAD` ou `EVAL`, Redis compile le script et l'ajoute à ce dictionnaire. Ce cache est volatile ; il n'est pas sauvegardé sur le disque (ni dans le RDB, ni dans l'AOF) et est vidé lors d'un redémarrage du serveur ou via la commande `SCRIPT FLUSH`.

Concernant la conversion des types de données, Redis implémente une correspondance bidirectionnelle stricte entre les types Lua et le protocole RESP (Redis Serialization Protocol). Par exemple, un nombre Lua est converti en un entier RESP (la partie décimale est tronquée), et une table Lua est convertie en un tableau RESP. Il est crucial de noter que Lua ne fait pas la distinction entre les entiers et les flottants ; pour retourner un nombre à virgule flottante depuis un script, il doit être converti en chaîne de caractères Lua avant d'être retourné [2].

### Memory behavior & Network behavior

Le comportement réseau est l'un des principaux avantages du scripting Lua. En regroupant plusieurs opérations conditionnelles dans un seul script, le client n'a besoin d'effectuer qu'un seul aller-retour (round-trip) réseau. Cela réduit drastiquement la latence globale par rapport à l'exécution séquentielle de multiples commandes depuis le client. L'utilisation de `EVALSHA` optimise encore ce comportement en évitant de transmettre le code source complet du script à chaque appel, ne transmettant que le hash SHA1 de 40 caractères.

Sur le plan de la mémoire, les scripts Lua consomment de la RAM pour le cache des scripts et pour l'environnement d'exécution Lua lui-même. Bien que l'empreinte mémoire d'un script compilé soit généralement faible, la génération dynamique de scripts uniques (un anti-pattern majeur) peut conduire à une explosion de la taille du cache de scripts, épuisant potentiellement la mémoire du serveur. Les scripts doivent toujours être paramétrés via `KEYS` et `ARGV` plutôt que d'inclure des valeurs codées en dur dans le code source [1].

Lors de l'exécution sous des conditions de mémoire faible (lorsque la limite `maxmemory` est atteinte), le comportement dépend de la nature du script. Si la première commande d'écriture du script nécessite de la mémoire supplémentaire, le script est avorté. Cependant, si la première commande libère de la mémoire (comme `DEL`), le script est autorisé à s'exécuter pour garantir l'atomicité, même si des commandes ultérieures dans le même script dépassent la limite de mémoire. Pour les scripts purement en lecture, l'utilisation du flag `no-writes` (via un shebang `#!lua flags=no-writes`) permet leur exécution même en état OOM (Out Of Memory) [2].

### Common workflows & Advanced techniques

Le scripting Lua excelle dans l'implémentation de workflows qui nécessitent une atomicité stricte et une logique conditionnelle. Un cas d'usage classique est l'implémentation d'un "Rate Limiter" (limiteur de débit).

Un script de rate limiting typique vérifie le nombre de requêtes effectuées par un utilisateur dans une fenêtre de temps donnée. Si la limite n'est pas atteinte, le compteur est incrémenté ; sinon, la requête est rejetée.

```lua
-- Script Lua pour un Rate Limiter
local current = redis.call('GET', KEYS[1])
if current and tonumber(current) > tonumber(ARGV[1]) then
    return 0 -- Limite dépassée
end
current = redis.call('INCR', KEYS[1])
if tonumber(current) == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[2])
end
return 1 -- Requête autorisée
```

Ce script est exécuté avec `EVALSHA <sha1> 1 rate_limit:user123 10 60`, où `10` est la limite et `60` la fenêtre de temps en secondes. L'atomicité garantit qu'aucune condition de concurrence (race condition) ne peut se produire entre le `GET` et le `INCR`.

Une technique avancée concerne la gestion des erreurs avec `redis.pcall()`. Contrairement à `redis.call()` qui interrompt l'exécution du script en cas d'erreur d'une commande Redis, `redis.pcall()` capture l'erreur et la retourne sous forme de table Lua contenant un champ `err`. Cela permet au script d'implémenter une logique de repli (fallback) ou de journaliser l'erreur via `redis.log()` avant de retourner une réponse formatée au client [2].

### Real-world examples & Production recommendations

En production, l'utilisation de Lua doit suivre des règles strictes pour garantir la stabilité du cluster Redis.

1. **Déclaration explicite des clés** : Toutes les clés manipulées par le script doivent être passées via le tableau `KEYS`. Le script ne doit jamais générer dynamiquement des noms de clés ou lire des noms de clés à partir de la base de données pour les modifier ensuite. Cette règle est vitale pour le fonctionnement de Redis Cluster, qui s'appuie sur les arguments `KEYS` pour router la requête vers le bon nœud (shard) avant même l'exécution du script [1].
2. **Scripts déterministes** : Historiquement (avant Redis 5.0), Redis répliquait les scripts verbatim vers les réplicas et l'AOF. Cela exigeait que les scripts soient parfaitement déterministes (produisant les mêmes effets d'écriture à chaque exécution). Bien que Redis utilise désormais la réplication des effets (reproduisant uniquement les commandes d'écriture générées par le script), il reste recommandé de concevoir des scripts prévisibles.
3. **Gestion du temps d'exécution** : Les scripts bloquent le serveur. Un script mal conçu contenant une boucle infinie ou un traitement trop lourd bloquera toutes les autres requêtes. Redis dispose d'un mécanisme de protection (`busy-reply-threshold`, par défaut 5 secondes). Si un script dépasse ce délai, Redis commence à répondre aux autres clients avec une erreur `BUSY`. L'administrateur peut alors utiliser `SCRIPT KILL` (si le script n'a pas encore effectué d'écritures) ou `SHUTDOWN NOSAVE` en dernier recours [1].

### Performance, Reliability, Scalability, and Security considerations

**Performance** : L'exécution de Lua dans Redis est extrêmement rapide, le surcoût de l'interpréteur étant minime. Cependant, la performance globale dépend de la complexité algorithmique du script. Les scripts doivent être conçus pour s'exécuter en moins d'une milliseconde. Les opérations de tri complexes ou les itérations sur de vastes ensembles de données (`SMEMBERS` sur des millions d'éléments) doivent être évitées au sein des scripts.

**Reliability** : La fiabilité repose sur l'atomicité. En cas de panne du serveur pendant l'exécution d'un script, les mécanismes de persistance de Redis (AOF) garantissent que les effets du script sont soit totalement enregistrés, soit ignorés, préservant ainsi la cohérence des données. La réplication des effets (introduite dans Redis 3.2 et devenue la norme) améliore la fiabilité en répliquant uniquement les commandes d'écriture résultantes, évitant aux réplicas de recalculer la logique Lua [2].

**Scalability** : Dans un environnement Redis Cluster, la scalabilité des scripts est contrainte par la règle des "cross-slot keys". Un script ne peut opérer que sur des clés résidant sur le même nœud (hash slot). Les développeurs doivent utiliser des "hash tags" (ex: `{user123}:balance` et `{user123}:profile`) pour forcer les clés associées à résider sur le même slot, permettant ainsi au script de les manipuler conjointement.

**Security** : La sécurité est assurée par le bac à sable Lua. De plus, depuis Redis 7.0, la fonction `redis.acl_check_cmd()` permet aux scripts de vérifier si l'utilisateur authentifié dispose des permissions nécessaires (Access Control Lists) pour exécuter une commande spécifique, offrant un contrôle d'accès granulaire au sein même de la logique programmée [2].

### References

[1] [Redis Programmability and Lua Scripting Introduction](https://redis.io/docs/latest/develop/programmability/eval-intro/)
[2] [Redis Lua API Reference](https://redis.io/docs/latest/develop/programmability/lua-api/)