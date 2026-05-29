# React
## React Server Components

Les **React Server Components (RSC)** représentent la plus grande révolution architecturale de l'histoire de React. Introduits de manière stable dans **React 19**, ils unifient le développement serveur et client en permettant de rendre des composants directement sur le serveur, avant même que l'application ne soit packagée (bundling) ou envoyée au navigateur [1].

Cette documentation explore en profondeur le fonctionnement des RSC, la distinction cruciale entre Server et Client Components, le protocole de streaming Flight, et comment cette architecture redéfinit les performances des applications web modernes [1] [2].

---

### 1. Qu'est-ce que les React Server Components ?

Traditionnellement, les applications React s'exécutaient entièrement sur le client (Single Page Applications - SPA) ou utilisaient du rendu côté serveur (SSR) pour générer du HTML initial qui devait ensuite être entièrement ré-exécuté sur le client (hydratation) [3].

Les **Server Components** introduisent une troisième voie : des composants qui s'exécutent **exclusivement sur le serveur** [1].

```
[ Client (Navigateur) ]                  [ Serveur (Node.js / Edge) ]
         |                                            |
         | <--- Requête de la page ------------------ |
         |                                            | -- Exécute les Server Components
         |                                            | -- Lit la Base de Données / FS
         | <--- Stream de données RSC (JSON Flight) - |
         |                                            |
         v
- Reçoit le JSON Flight
- Hydrate uniquement les Client Components ("use client")
- Construit l'interface utilisateur finale
```

#### Caractéristiques clés des Server Components
*   **Accès direct aux ressources serveur :** Un Server Component peut lire directement le système de fichiers, interroger une base de données SQL ou appeler des API internes de manière sécurisée [1].
*   **Zéro JavaScript envoyé au client :** Les dépendances et bibliothèques importées dans un Server Component (comme un parseur Markdown lourd de 100 Ko) ne sont pas incluses dans le bundle JavaScript envoyé au navigateur. Seul le résultat du rendu est transmis [1].
*   **Sécurité accrue :** Les clés d'API secrètes, les requêtes SQL et les données sensibles restent confinées sur le serveur et ne sont jamais exposées au client.

---

### 2. Server Components vs Client Components

Dans une application React moderne, les deux types de composants coexistent et collaborent de manière transparente [1].

| Caractéristique | Server Components (Par défaut) | Client Components (Déclarés avec `"use client"`) |
| :--- | :--- | :--- |
| **Environnement d'exécution** | Serveur uniquement (Build-time ou Run-time) [1]. | Serveur (pour le SSR initial) ET Client [1]. |
| **Accès aux API Navigateur** | Non (pas de `window`, `document`, `localStorage`). | Oui (accès complet au DOM, stockage, etc.). |
| **Gestion d'État (`useState`)** | Non (les Server Components sont sans état dynamique). | Oui (gestion d'état complète). |
| **Effets de bord (`useEffect`)** | Non (les effets s'exécutent sur le client). | Oui (effets de bord complets). |
| **Taille du Bundle JS** | 0 octet (les dépendances restent sur le serveur) [1]. | Variable (les composants et dépendances sont packagés). |

> **Le malentendu de `"use server"`**
> Une erreur fréquente est de penser que `"use server"` est l'opposé de `"use client"`. C'est faux. Il n'y a pas de directive pour déclarer un Server Component (ils le sont par défaut). La directive `"use server"` sert à déclarer des **Server Functions (Server Actions)**, c'est-à-dire des fonctions serveur que le client peut appeler directement via des requêtes HTTP transparentes [4].

---

### 3. Comment Composer Server et Client Components ?

Pour maximiser les performances, vous devez garder vos composants serveurs aussi haut que possible dans l'arbre, et descendre les composants clients uniquement là où l'interactivité (état, événements) est requise [1].

```js
// ❌ Incorrect : Importer un Server Component dans un Client Component
"use client";
import MyServerComponent from './MyServerComponent'; // Brise le modèle RSC !
```

```js
//  Correct : Passer le Client Component comme enfant ou prop
// (Le Server Component orchestre le rendu)
import MyClientComponent from './MyClientComponent';
import MyServerComponent from './MyServerComponent';

function Page() {
  return (
    <MyClientComponent>
      <MyServerComponent /> {/* Injecté via la prop children */}
    </MyClientComponent>
  );
}
```

---

### 4. Le Protocole de Streaming Flight

Contrairement au SSR classique qui doit attendre que l'intégralité de la page soit générée avant d'envoyer le HTML au navigateur, les Server Components utilisent le protocole **Flight** [2].

Flight sérialise l'arbre de composants serveur dans un format JSON spécial (RSC Stream) qui est diffusé en continu (streaming) vers le navigateur au fur et à mesure de l'exécution des composants [2]. Le client interprète ce flux en direct et reconstruit l'arbre de composants de manière progressive, sans perdre l'état des composants clients existants.

---

### 5. Recommandations d'Architecture pour l'Entreprise

Pour concevoir des applications d'entreprise performantes avec les RSC :

1.  **Colocaliser les requêtes de données :** N'hésitez pas à effectuer des requêtes de données directement à l'intérieur de vos Server Components en utilisant `async/await`. C'est beaucoup plus performant et plus simple à maintenir que de multiplier les API REST ou GraphQL intermédiaires [1].
2.  **Isoler l'interactivité :** Si un composant nécessite un simple bouton d'activation (comme un bouton de favori), n'en faites pas un Client Component complet. Extrayez uniquement le bouton dans un petit composant `"use client"` et gardez le reste de la fiche produit côté serveur.
3.  **Gérer la sécurité des données (CVE-2025-55182) :** Veillez à ne jamais sérialiser par inadvertance des objets complexes ou sensibles du serveur (comme des connexions de base de données ou des jetons d'authentification) vers des Client Components. Utilisez des paquets comme `server-only` pour garantir que certains modules ne s'exécutent jamais sur le client [5].

---

### 6. Références

*   [1] [Server Components - Documentation officielle](https://react.dev/reference/rsc/server-components)
*   [2] [Josh W. Comeau - Comprendre les React Server Components](https://www.joshwcomeau.com/react/server-components/)
*   [3] [Annonce officielle de React v19](https://react.dev/blog/2024/12/05/react-19)
*   [4] [Directives de composants et Server Actions](https://react.dev/reference/rsc/directives)
*   [5] [Rapport de vulnérabilité RSC Flight Protocol CVE-2025-55182](https://unit42.paloaltonetworks.com/cve-2025-55182-react-and-cve-2025-66478-next/)
