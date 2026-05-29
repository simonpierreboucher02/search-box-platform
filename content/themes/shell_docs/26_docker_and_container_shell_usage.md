# Shell
## Docker and Container Shell Usage

La conteneurisation a révolutionné le déploiement d'applications, mais elle n'a pas éliminé le besoin du Shell. Au contraire, le Shell est l'interface principale utilisée par les développeurs et les administrateurs pour configurer les images de conteneurs, exécuter des diagnostics en direct et automatiser l'orchestration des cycles de vie des conteneurs [1].

### Le Shell dans la Construction des Images (Dockerfile)

Le fichier d'instruction de construction d'une image Docker, le **Dockerfile**, s'appuie presque exclusivement sur des commandes Shell pour installer les dépendances et configurer l'environnement système du conteneur [1].

```dockerfile
# Exemple de Dockerfile standard
FROM ubuntu:22.04

# Exécuter des commandes Shell pour installer des paquets
RUN apt-get update && apt-get install -y     curl     nginx     && rm -rf /var/lib/apt/lists/*
# Note : L'utilisation de '&&' permet de chaîner les commandes pour réduire le nombre de couches de l'image.
```

### Modes d'Exécution : Shell vs Exec

Docker propose deux manières distinctes d'exécuter des instructions dans les directives `RUN`, `CMD` et `ENTRYPOINT` :

1. **Shell Form** : `CMD node app.js`
   * Docker exécute la commande en l'enveloppant dans un Shell de base : `/bin/sh -c "node app.js"`.
   * **Inconvénient** : Le processus applicatif (`node`) s'exécute comme un processus fils du Shell. Il ne recevra pas directement les signaux système (comme `SIGTERM` lors d'un `docker stop`), empêchant un arrêt propre de l'application.
2. **Exec Form (Recommandé)** : `CMD ["node", "app.js"]`
   * Docker exécute directement l'exécutable spécifié sans passer par un Shell.
   * **Avantage** : L'application s'exécute avec le PID 1 et reçoit tous les signaux système directement, garantissant une extinction propre [2].

### Interaction en Direct avec les Conteneurs

Pour diagnostiquer une application défaillante s'exécutant dans un conteneur, l'administrateur système utilise le Shell pour ouvrir une session interactive à l'intérieur du conteneur actif [2] [3].

```bash
# Ouvrir un Shell interactif (-it) dans un conteneur en cours d'exécution
docker exec -it mon-conteneur-nginx /bin/bash
```

Si le conteneur est basé sur une image ultra-légère de production (comme Alpine Linux) qui n'intègre pas `bash`, l'administrateur doit spécifier le Shell standard `/bin/sh` [3] :

```bash
docker exec -it mon-conteneur-alpine /bin/sh
```

### Références
* [1] [how to run a Bash shell in Docker - Warp](https://www.warp.dev/terminus/docker-run-bash)
* [2] [docker container exec - Docker Documentation](https://docs.docker.com/reference/cli/docker/container/exec/)
* [3] [How can I run bash in a docker container? - Stack Overflow](https://stackoverflow.com/questions/43308319/how-can-i-run-bash-in-a-docker-container)
