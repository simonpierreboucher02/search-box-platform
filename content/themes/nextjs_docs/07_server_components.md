# Next.js
## Server Components

### Overview
Les React Server Components (RSC) constituent le fondement de l'architecture moderne de Next.js [1]. Ils permettent aux développeurs d'écrire des composants React qui s'exécutent exclusivement sur le serveur, ouvrant la voie à des performances accrues, une sécurité renforcée et une intégration directe avec les ressources backend (bases de données, systèmes de fichiers, API privées) [1] [2].

### Core Concepts
Les Server Components reposent sur des principes fondamentaux qui transforment la façon de concevoir des applications web :
* **Exécution côté serveur exclusive** : Contrairement aux composants React classiques, le code source des Server Components n'est jamais envoyé au navigateur [1]. Seul le résultat de leur rendu (sous forme de HTML et de RSC Payload) est transmis [1].
* **Zéro JavaScript côté client (Zero-Bundle-Size)** : Puisque le code des Server Components s'exécute sur le serveur, les bibliothèques et dépendances utilisées à l'intérieur de ces composants (comme les parseurs de Markdown, les utilitaires de date ou les clients de base de données) n'augmentent pas la taille du bundle JavaScript envoyé à l'utilisateur [1].
* **Accès direct au Backend** : Les Server Components peuvent être définis comme des fonctions asynchrones (`async/await`), leur permettant d'effectuer des requêtes SQL directes ou d'appeler des services backend sans passer par une API intermédiaire [1] [3].

### Terminology
* **React Server Components (RSC)** : Composants exécutés uniquement sur le serveur par défaut dans l'App Router [1].
* **RSC Payload** : Un format de données compact et binaire généré par le serveur React qui contient l'arbre des composants serveur rendu et sert à hydrater et mettre à jour le DOM côté client [1].
* **Serialization (Sérialisation)** : Le processus de conversion des propriétés (props) transmises d'un Server Component à un Client Component dans un format transmissible sur le réseau (comme JSON) [1].

### Internal Mechanisms & Architecture Principles
Sur le serveur, Next.js utilise les API de React pour orchestrer le rendu par segments de route [1]. Le processus se déroule en plusieurs étapes :
1. Les Server Components sont exécutés et convertis en **RSC Payload** [1].
2. Next.js utilise ce RSC Payload et le code des Client Components pour générer du **HTML statique** sur le serveur [1].
3. Le HTML est envoyé immédiatement au navigateur pour un affichage rapide (FCP) [1].
4. En parallèle ou juste après, le RSC Payload et les fichiers JavaScript des composants client sont chargés pour **hydrater** la page et réconcilier l'interface utilisateur sans perte d'état [1].

```text
[Serveur] Exécution RSC ──► [RSC Payload] ──► [Génération HTML] ──► [Client] Affichage initial (FCP)
                                 │
                                 └──────────► [Envoi RSC Payload] ──► [Client] Hydratation & Réconciliation
```

### Common Workflows & Real-World Examples

#### Récupération directe de données depuis une base de données
Dans un Server Component, vous pouvez utiliser `async/await` et interroger directement votre base de données :
```tsx
import { db } from '@/lib/db'

async function getArticles() {
  // Requête directe à la base de données
  return await db.query('SELECT * FROM articles ORDER BY created_at DESC')
}

export default async function BlogPage() {
  const articles = await getArticles()

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Derniers Articles</h1>
      <ul className="space-y-4">
        {articles.map((article: any) => (
          <li key={article.id} className="border p-4 rounded shadow-sm">
            <h2 className="text-xl font-semibold">{article.title}</h2>
            <p className="text-gray-600">{article.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

### Advanced Techniques & Production Recommendations
* **Sérialisation des Props** : Lorsque vous passez des données d'un Server Component à un Client Component, assurez-vous que ces données sont sérialisables [1]. Les types complexes comme les fonctions, les classes, les instances de Map/Set ou les objets contenant des méthodes ne peuvent pas être transmis directement [1].
* **Sécurité des données** : N'importez jamais de code contenant des secrets (clés d'API privées, mots de passe de base de données) dans des fichiers destinés au client. Pour vous prémunir contre cela, utilisez le package `server-only` pour bloquer la compilation si un module serveur est importé par erreur par un composant client.

### References
* [1] [Next.js Official Documentation - Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
* [2] [React Official Documentation - Server Components](https://react.dev/reference/rsc/server-components)
* [3] [Next.js Official Documentation - Data Fetching, Caching, and Revalidating](https://nextjs.org/docs/14/app/building-your-application/data-fetching/fetching-caching-and-revalidating)
