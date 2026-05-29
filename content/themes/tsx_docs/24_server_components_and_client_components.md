# TSX
## 24. Server Components and Client Components

L'introduction des React Server Components (RSC) marque un changement de paradigme fondamental dans l'écosystème React, redéfinissant la manière dont les applications web modernes sont architecturées et rendues. Historiquement, React a évolué d'une bibliothèque de rendu purement côté client (Client-Side Rendering - CSR) vers des approches hybrides intégrant le rendu côté serveur (Server-Side Rendering - SSR). Cependant, les Server Components vont au-delà du SSR traditionnel en permettant à des composants spécifiques de s'exécuter exclusivement sur le serveur, sans jamais envoyer leur code JavaScript au navigateur [1]. Cette évolution permet de combiner la simplicité du modèle requête/réponse des applications multi-pages (MPA) centrées sur le serveur avec l'interactivité fluide des applications à page unique (SPA) centrées sur le client [1].

Les Client Components, quant à eux, représentent les composants React traditionnels tels que nous les connaissons. Ils s'exécutent à la fois sur le serveur (lors du pré-rendu) et sur le client (lors de l'hydratation et des interactions ultérieures) [2]. La distinction entre ces deux types de composants n'est pas seulement une question de lieu d'exécution, mais implique des différences profondes en termes de capacités, de performances et de gestion des données. Ce document explore en détail l'architecture, le comportement et les meilleures pratiques associées aux Server Components et Client Components dans le contexte de React 19 et des frameworks modernes comme Next.js.

### Terminologie Essentielle

Pour appréhender pleinement l'architecture des Server Components, il est crucial de maîtriser la terminologie spécifique qui l'accompagne. Le tableau suivant définit les concepts clés utilisés tout au long de ce document.

| Terme | Définition |
| :--- | :--- |
| **Server Component (SC)** | Un composant React qui s'exécute exclusivement sur le serveur (à la compilation ou lors de la requête). Son code JavaScript n'est jamais envoyé au client [1]. |
| **Client Component (CC)** | Un composant React traditionnel qui s'exécute sur le client (et potentiellement pré-rendu sur le serveur). Il gère l'interactivité, l'état et les effets de cycle de vie [2]. |
| **RSC Payload** | Une représentation binaire compacte de l'arbre des Server Components rendus. Il contient le résultat du rendu des SC, des espaces réservés pour les CC, et les props passées des SC aux CC [2]. |
| **Hydratation** | Le processus par lequel React attache des gestionnaires d'événements au DOM statique généré par le serveur, rendant ainsi l'application interactive sur le client [2] [3]. |
| **Module Dependency Tree** | L'arbre des dépendances des modules de l'application. La directive `"use client"` crée une frontière dans cet arbre, marquant un sous-arbre de modules clients [4]. |
| **Server-Client Boundary** | La ligne de démarcation entre le code exécuté sur le serveur et celui exécuté sur le client, définie explicitement par la directive `"use client"` [4]. |

### Comportement du Système de Types (Type System Behavior)

L'introduction d'une frontière stricte entre le serveur et le client soulève des défis importants en matière de typage, particulièrement lors de l'utilisation de TypeScript. Étant donné que les données doivent traverser le réseau (du serveur vers le client), elles doivent impérativement être sérialisables [5]. Cela signifie que les fonctions, les instances de classes (comme `Date`), ou d'autres valeurs non JSON ne peuvent pas être passées directement comme props d'un Server Component à un Client Component [4] [5].

Pour garantir la sécurité des types à travers cette frontière, il est recommandé d'établir des contrats de données stricts. TypeScript peut être utilisé pour s'assurer que seules des données sérialisables traversent la frontière réseau. Une approche courante consiste à définir des types utilitaires qui filtrent les valeurs non sérialisables.

```typescript
// Types utilitaires pour garantir la sérialisation
type Serializable = string | number | boolean | null | undefined | SerializableObject | SerializableArray;
type SerializableObject = { [Key in string]: Serializable };
type SerializableArray = ReadonlyArray<Serializable>;

// Helper pour forcer un type à être sérialisable
type EnsureSerializable<T> = T extends Serializable ? T : never;
```

Dans un environnement de production, il est crucial de distinguer les types de données brutes provenant de la base de données (qui peuvent contenir des méthodes ou des objets complexes) des types de données sûrs pour le client. L'utilisation de types "marqués" (branded types) ou de symboles uniques permet de créer des garde-fous au niveau de la compilation [5].

```typescript
// Contrat de données côté serveur (non sérialisable)
export interface DatabaseProduct {
  id: string;
  name: string;
  price: number;
  createdAt: Date; // ❌ Non sérialisable
  updateInventory: (count: number) => Promise<void>; // ❌ Non sérialisable
}

// Contrat de données côté client (sérialisable)
export interface ClientSafeProduct {
  id: string;
  name: string;
  price: number;
  createdAt: string; // ✅ Sérialisé en chaîne ISO
}
```

Pour renforcer ces frontières, l'utilisation de bibliothèques de validation à l'exécution comme Zod est fortement recommandée. Zod permet de définir des schémas qui valident la structure des données avant qu'elles ne soient envoyées au client, offrant ainsi une double sécurité : à la compilation avec TypeScript et à l'exécution [5].

```typescript
import { z } from 'zod';

// Schéma Zod pour les données sérialisables
const SerializableProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().positive(),
  createdAt: z.string().datetime(), // Chaîne ISO
});

export type SerializableProduct = z.infer<typeof SerializableProductSchema>;
```

Cette rigueur dans le système de types prévient les erreurs d'exécution subtiles où un composant client tenterait d'invoquer une méthode ou d'accéder à une propriété d'un objet complexe qui aurait été silencieusement supprimée lors de la sérialisation par le framework.

### Comportement du Rendu (Rendering Behavior)

Le comportement de rendu des Server Components et Client Components est au cœur de leur distinction et de leurs avantages. Comprendre comment React orchestre le rendu entre le serveur et le client est essentiel pour optimiser les performances et l'expérience utilisateur.

Les **Server Components** sont rendus sur le serveur, soit au moment de la compilation (build time) pour le contenu statique, soit à la demande (request time) pour le contenu dynamique [1]. Lors de ce processus, React exécute le code du composant sur le serveur, accède directement aux sources de données (bases de données, systèmes de fichiers, API internes) sans nécessiter d'appels API supplémentaires depuis le client [1] [2]. Le résultat de ce rendu n'est pas du HTML brut, mais un format spécial appelé **RSC Payload**. Ce payload est une représentation compacte de l'arbre des Server Components rendus, incluant des références aux fichiers JavaScript des Client Components et les props sérialisées qui leur sont destinées [2]. Le code JavaScript des Server Components n'est jamais envoyé au navigateur, ce qui réduit considérablement la taille du bundle client [1].

Les **Client Components**, en revanche, sont les composants interactifs qui s'exécutent sur le client. Lors du premier chargement de la page, Next.js (et d'autres frameworks compatibles) utilise le RSC Payload pour pré-rendre le HTML. Ce HTML est ensuite envoyé au client, offrant un affichage rapide et non interactif. Par la suite, le JavaScript des Client Components est téléchargé et exécuté, et le processus d'**hydratation** a lieu. L'hydratation est le mécanisme par lequel React attache les gestionnaires d'événements au DOM statique, rendant ainsi l'application interactive [2] [3].

Un aspect puissant de cette architecture est l'**interleaving** des Server et Client Components. Il est possible de passer des Server Components en tant que props (notamment `children`) à des Client Components. Dans ce scénario, le Server Component est toujours rendu sur le serveur, et son résultat (sous forme de RSC Payload) est transmis au Client Component. Le Client Component reçoit alors le contenu déjà rendu du Server Component, qu'il peut afficher sans avoir à le rendre lui-même [2].

Le rendu asynchrone est une caractéristique clé des Server Components. Ils peuvent être des fonctions `async` et utiliser `await` directement dans leur logique de rendu pour attendre la résolution de promesses (par exemple, pour le fetching de données) [1]. Cette capacité, combinée à **Suspense**, permet un streaming progressif du contenu. Le serveur peut envoyer des parties de l'interface utilisateur dès qu'elles sont prêtes, et le client peut afficher des indicateurs de chargement (`fallback`) pour les parties encore en attente, améliorant ainsi le **First Contentful Paint (FCP)** et le **Largest Contentful Paint (LCP)** [1] [3].

### Architecture des Composants

L'architecture des applications React modernes, en particulier avec l'App Router de Next.js, est profondément influencée par la distinction entre Server Components et Client Components. Par défaut, tous les composants sont considérés comme des Server Components [2]. Cette approche permet de maximiser les avantages des Server Components en termes de performance et de sécurité. Pour qu'un composant devienne un Client Component, il doit être explicitement marqué avec la directive `"use client"` en haut du fichier [4].

La directive `"use client"` agit comme une **frontière serveur-client** dans l'arbre de dépendances des modules [4]. Tout module marqué avec `"use client"`, ainsi que toutes ses dépendances transitives, sont considérés comme du code client et sont inclus dans le bundle JavaScript envoyé au navigateur. Cela signifie qu'il n'est pas nécessaire d'ajouter la directive à chaque composant destiné au client ; une fois qu'un module est marqué, tout ce qu'il importe devient client [2].

**Organisation des fichiers et des modules**

Une architecture typique implique de séparer les composants en fonction de leur nature. Les composants qui nécessitent de l'interactivité (hooks d'état, gestionnaires d'événements, accès aux API du navigateur) sont placés dans des fichiers marqués `"use client"`. Les composants qui effectuent des opérations côté serveur (accès à la base de données, API keys) restent des Server Components par défaut. Il est courant de co-localiser les composants Server et Client au sein d'un même dossier, en utilisant des conventions de nommage ou en plaçant la directive `"use client"` de manière stratégique.

| Type de Composant | Caractéristiques Clés | Exemples d'Utilisation |
| :---------------- | :-------------------- | :---------------------- |
| **Server Component** | Exécution sur le serveur (build time ou request time). Accès direct aux ressources backend. Ne peut pas utiliser les hooks d'état/effet. Code JS non envoyé au client. | Fetching de données, logique métier sensible, rendu de contenu statique ou dynamique sans interactivité. |
| **Client Component** | Exécution sur le client (et pré-rendu sur le serveur). Utilise les hooks d'état (`useState`), d'effet (`useEffect`). Accès aux API du navigateur (`window`, `localStorage`). Code JS envoyé au client. | Gestion de l'interactivité (boutons, formulaires), animations, gestion de l'état local, accès aux API du navigateur. |

L'API Context de React, bien que fondamentale pour la gestion de l'état global côté client, n'est pas directement supportée dans les Server Components [2]. Pour utiliser le contexte avec des Server Components, la solution consiste à créer un Client Component qui encapsule le fournisseur de contexte et rend ses `children`. Les `children` peuvent alors être des Server Components, qui recevront le contexte via le Client Component parent.

### Syntaxe et Règles d'Écriture

La syntaxe et les règles d'écriture des Server Components et Client Components sont relativement simples, mais leur application correcte est cruciale pour tirer parti de leurs avantages et éviter les erreurs courantes.

#### La directive `"use client"`

La directive `"use client"` doit être placée au tout début du fichier, avant toute importation ou autre code (les commentaires sont autorisés) [4]. Elle doit être écrite avec des guillemets simples ou doubles, mais pas des backticks. Son rôle est de signaler au bundler que le module et toutes ses dépendances doivent être traités comme du code client.

```typescript
// Client Component
"use client";

import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>{count} likes</p>
      <button onClick={() => setCount(count + 1)}>Click me</button>
    </div>
  );
}
```

#### Composants Asynchrones dans les Server Components

Les Server Components peuvent être des fonctions asynchrones, ce qui permet d'utiliser `await` directement dans leur logique de rendu pour le fetching de données. Cette capacité simplifie grandement la gestion des données asynchrones, éliminant le besoin de `useEffect` ou de bibliothèques de fetching de données côté client pour les données initiales [1].

```typescript
// Server Component
import db from './database';

async function Note({ id }: { id: string }) {
  const note = await db.notes.get(id);
  return (
    <div>
      <p>{note.content}</p>
    </div>
  );
}
```

#### Limitations des Server Components

Étant donné que les Server Components ne s'exécutent pas dans le navigateur, ils ne peuvent pas utiliser les API spécifiques au client. Cela inclut [1] :

*   Les hooks d'état (`useState`, `useReducer`)
*   Les hooks d'effet (`useEffect`, `useLayoutEffect`)
*   Les gestionnaires d'événements interactifs (comme `onClick`, `onChange`)
*   Les API du navigateur (`window`, `localStorage`, `Navigator.geolocation`)
*   Les hooks personnalisés qui dépendent de ces API client.

#### Limitations des Client Components

Les Client Components, bien qu'interactifs, ne peuvent pas accéder directement aux ressources sensibles du serveur comme les bases de données ou les clés API. Toute donnée sensible doit être récupérée par un Server Component et passée au Client Component via des props sérialisables [2].

#### Passage de Props Sérialisables

Comme mentionné précédemment dans la section sur le système de types, toutes les props passées d'un Server Component à un Client Component doivent être sérialisables. Cela signifie qu'elles doivent être des types de données qui peuvent être convertis en JSON (chaînes, nombres, booléens, tableaux, objets simples) [4] [5]. Les fonctions, les dates non sérialisées, les symboles, les classes, etc., ne peuvent pas être passées directement.

#### Importations Conditionnelles (`server-only`, `client-only`)

Pour renforcer l'isolation entre le code serveur et client, des packages comme `server-only` et `client-only` peuvent être utilisés. En important `"server-only"` dans un fichier, on s'assure que ce module ne sera jamais inclus dans le bundle client, et vice-versa pour `"client-only"`. Cela permet de détecter les erreurs d'importation entre les frontières au moment de la compilation [5].

```typescript
// server-utils.ts
import 'server-only'; // Empêche l'inclusion dans le bundle client

export async function fetchUserFromDatabase(id: string) {
  // Logique d'accès à la base de données
}

// client-utils.ts
import 'client-only'; // Empêche l'utilisation côté serveur

export function trackUserInteraction(event: string) {
  // Logique d'analyse côté navigateur
}
```

### Workflows Communs et Exemples Concrets du Monde Réel

L'intégration des Server Components et Client Components permet de construire des applications React performantes et réactives. Voici quelques workflows courants et des exemples concrets illustrant leur utilisation.

#### 1. Fetching de Données dans un Server Component

L'un des principaux avantages des Server Components est leur capacité à effectuer des opérations de fetching de données directement sur le serveur, sans exposer les informations sensibles au client et sans impacter la taille du bundle JavaScript client. Cela inclut l'accès direct à une base de données ou à des API internes.

```tsx
// app/page.tsx (Server Component par défaut)
import { getProducts } from './lib/data';
import ProductListClient from './components/ProductListClient';

interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
}

export default async function HomePage() {
  // Accès direct à la base de données ou à une API interne sécurisée
  const products: Product[] = await getProducts();

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Nos Produits</h1>
      {/* Passe les données sérialisables au Client Component */}
      <ProductListClient initialProducts={products} />
    </div>
  );
}

// lib/data.ts (Logique de fetching de données côté serveur)
// Ce fichier ne sera jamais inclus dans le bundle client
import 'server-only';
import { db } from './db'; // Supposons une instance de base de données

export async function getProducts(): Promise<Product[]> {
  // Simule un délai de fetching de données
  await new Promise(resolve => setTimeout(resolve, 500));
  const products = await db.products.findMany();
  return products.map(p => ({
    id: p.id,
    name: p.name,
    price: p.price,
    imageUrl: p.imageUrl,
  }));
}
```

Dans cet exemple, `HomePage` est un Server Component qui récupère la liste des produits. La fonction `getProducts` s'exécute entièrement sur le serveur, garantissant que la logique d'accès à la base de données et les identifiants ne sont jamais exposés au client. Les données sont ensuite passées à `ProductListClient`, un Client Component qui gérera l'affichage interactif.

#### 2. Interactivité avec un Client Component

Les Client Components sont essentiels pour toute fonctionnalité nécessitant de l'interactivité, de l'état local ou l'accès aux API du navigateur. Ils encapsulent la logique côté client tout en recevant les données initiales des Server Components.

```tsx
// components/ProductListClient.tsx (Client Component)
"use client";

import { useState } from 'react';

interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
}

interface ProductListClientProps {
  initialProducts: Product[];
}

export default function ProductListClient({ initialProducts }: ProductListClientProps) {
  const [products, setProducts] = useState(initialProducts);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <input
        type="text"
        placeholder="Rechercher des produits..."
        className="p-2 border rounded mb-4 w-full"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredProducts.map((product) => (
          <div key={product.id} className="border p-4 rounded shadow">
            <img src={product.imageUrl} alt={product.name} className="w-full h-48 object-cover mb-2" />
            <h2 className="text-xl font-semibold">{product.name}</h2>
            <p className="text-gray-700">{product.price} €</p>
            <button className="mt-2 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
              Ajouter au panier
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

Ici, `ProductListClient` utilise `useState` pour gérer l'état local des produits filtrés et du terme de recherche. L'input de recherche et le bouton d'ajout au panier sont interactifs, ce qui justifie l'utilisation d'un Client Component. Les données initiales (`initialProducts`) sont passées par le Server Component parent.

#### 3. Combinaison de Server Components et Client Components pour une Page

Une page web typique combine souvent des Server Components pour le contenu statique ou les données initiales et des Client Components pour les parties interactives. L'App Router de Next.js facilite cette composition en rendant les pages et les layouts par défaut des Server Components.

```tsx
// app/layout.tsx (Server Component par défaut)
import { Inter } from 'next/font/google';
import './globals.css';
import NavbarClient from './components/NavbarClient';

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <NavbarClient /> {/* Client Component pour l'interactivité de la navigation */}
        <main>{children}</main>
      </body>
    </html>
  );
}

// components/NavbarClient.tsx (Client Component)
"use client";

import { useState } from 'react';
import Link from 'next/link';

export default function NavbarClient() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-gray-800 p-4 text-white">
      <div className="container mx-auto flex justify-between items-center">
        <Link href="/" className="text-xl font-bold">Mon App</Link>
        <button onClick={() => setIsOpen(!isOpen)} className="md:hidden">
          Menu
        </button>
        <div className={`${isOpen ? 'block' : 'hidden'} md:block`}>
          <ul className="md:flex space-x-4">
            <li><Link href="/products">Produits</Link></li>
            <li><Link href="/about">À Propos</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
      </div>
    </nav>
  );
}
```

Dans cet exemple, `RootLayout` est un Server Component qui définit la structure globale de la page. Il importe `NavbarClient`, un Client Component qui gère l'état d'ouverture/fermeture du menu de navigation et les liens interactifs. Le contenu dynamique de la page est rendu via `children`, qui peut lui-même contenir un mélange de Server et Client Components.

#### 4. Optimisation de la Taille du Bundle JS avec des Client Components Ciblés

Pour minimiser la quantité de JavaScript envoyée au navigateur, il est recommandé de marquer uniquement les parties strictement nécessaires de l'interface utilisateur comme Client Components. Les Server Components ne contribuent pas au bundle JS client, ce qui améliore les temps de chargement [2].

```tsx
// app/dashboard/page.tsx (Server Component)
import { getUserProfile } from './lib/user-data';
import UserGreetingClient from './components/UserGreetingClient';
import StaticDashboardContent from './components/StaticDashboardContent';

export default async function DashboardPage() {
  const user = await getUserProfile(); // Données utilisateur côté serveur

  return (
    <div className="p-8">
      {/* Client Component pour le message d'accueil interactif */}
      <UserGreetingClient userName={user.name} />
      {/* Server Component pour le contenu statique du tableau de bord */}
      <StaticDashboardContent data={user.dashboardData} />
    </div>
  );
}

// components/UserGreetingClient.tsx (Client Component)
"use client";

import { useState, useEffect } from 'react';

export default function UserGreetingClient({ userName }: { userName: string }) {
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Bonjour');
    else if (hour < 18) setGreeting('Bon après-midi');
    else setGreeting('Bonsoir');
  }, []);

  return (
    <h1 className="text-3xl font-bold mb-4">{greeting}, {userName}!</h1>
  );
}

// components/StaticDashboardContent.tsx (Server Component par défaut)
// Ce composant ne contient aucune interactivité client et reste sur le serveur
export default function StaticDashboardContent({ data }: { data: any }) {
  return (
    <div className="bg-gray-100 p-6 rounded-lg">
      <h2 className="text-2xl font-semibold mb-3">Statistiques</h2>
      <p>Total des ventes: {data.totalSales}</p>
      <p>Utilisateurs actifs: {data.activeUsers}</p>
      {/* ... autres éléments statiques */}
    </div>
  );
}
```

Ici, seul `UserGreetingClient` est un Client Component car il nécessite un état local (`useState`) et un effet (`useEffect`) pour afficher un message d'accueil dynamique. Le reste du tableau de bord, qui est statique, reste un Server Component, réduisant ainsi le JavaScript envoyé au client.

#### 5. Passage de Server Components comme `children` à un Client Component

Il est possible de passer du JSX généré par un Server Component en tant que `children` ou d'autres props à un Client Component. Le Client Component reçoit alors le contenu déjà rendu du Server Component, et non le code source du Server Component [2].

```tsx
// app/page.tsx (Server Component)
import ModalClient from './components/ModalClient';
import ProductDetailsServer from './components/ProductDetailsServer';

export default function ProductPage() {
  return (
    <ModalClient>
      {/* ProductDetailsServer est un Server Component passé comme children */}
      <ProductDetailsServer productId="prod-123" />
    </ModalClient>
  );
}

// components/ModalClient.tsx (Client Component)
"use client";

import { useState } from 'react';

export default function ModalClient({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Ouvrir les détails</button>
      {isOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button onClick={() => setIsOpen(false)}>Fermer</button>
            {children} {/* Le contenu du Server Component est rendu ici */}
          </div>
        </div>
      )}
    </>
  );
}

// components/ProductDetailsServer.tsx (Server Component)
import { getProductById } from '../lib/product-data';

export default async function ProductDetailsServer({ productId }: { productId: string }) {
  const product = await getProductById(productId);

  if (!product) {
    return <p>Produit non trouvé.</p>;
  }

  return (
    <div>
      <h3 className="text-xl font-bold">{product.name}</h3>
      <p>{product.description}</p>
      <p>Prix: {product.price} €</p>
    </div>
  );
}
```

Dans cet exemple, `ProductDetailsServer` est un Server Component qui récupère et affiche les détails d'un produit. Il est passé comme `children` au `ModalClient`, un Client Component qui gère l'ouverture et la fermeture d'une modale. Le `ModalClient` reçoit le HTML déjà rendu de `ProductDetailsServer`, ce qui signifie que la logique de fetching de données et le rendu initial du produit se sont produits sur le serveur.

#### 6. Streaming de Données avec `use` API et Suspense

Les Server Components, combinés à l'API `use` de React et à `Suspense`, permettent un streaming de données et un rendu progressif, améliorant la perception de performance [1].

```tsx
// app/comments/page.tsx (Server Component)
import { Suspense } from 'react';
import { fetchPost, fetchComments } from './lib/data';
import PostDetails from './components/PostDetails';
import CommentsList from './components/CommentsList';

export default async function CommentsPage({ params }: { params: { postId: string } }) {
  const postPromise = fetchPost(params.postId); // Lance le fetching du post
  const commentsPromise = fetchComments(params.postId); // Lance le fetching des commentaires

  return (
    <div className="p-8">
      <Suspense fallback={<p>Chargement du post...</p>}>
        <PostDetails postPromise={postPromise} />
      </Suspense>
      <Suspense fallback={<p>Chargement des commentaires...</p>}>
        <CommentsList commentsPromise={commentsPromise} />
      </Suspense>
    </div>
  );
}

// components/PostDetails.tsx (Server Component)
import { use } from 'react';

export default function PostDetails({ postPromise }: { postPromise: Promise<any> }) {
  const post = use(postPromise); // Attend la résolution de la promesse
  return (
    <div className="mb-8">
      <h1 className="text-4xl font-bold">{post.title}</h1>
      <p className="text-gray-700">{post.content}</p>
    </div>
  );
}

// components/CommentsList.tsx (Client Component - peut aussi être un Server Component si pas d'interactivité)
"use client";

import { use } from 'react';

export default function CommentsList({ commentsPromise }: { commentsPromise: Promise<any> }) {
  const comments = use(commentsPromise); // Attend la résolution de la promesse

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Commentaires</h2>
      {comments.length === 0 ? (
        <p>Aucun commentaire pour le moment.</p>
      ) : (
        <ul>
          {comments.map((comment: any) => (
            <li key={comment.id} className="mb-2 p-3 bg-white rounded shadow">
              <p className="font-medium">{comment.author}</p>
              <p>{comment.text}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// lib/data.ts (Logique de fetching de données côté serveur)
import 'server-only';

export async function fetchPost(postId: string) {
  await new Promise(resolve => setTimeout(resolve, 1000)); // Simule un délai
  return { id: postId, title: `Titre du Post ${postId}`, content: `Contenu détaillé du post ${postId}.` };
}

export async function fetchComments(postId: string) {
  await new Promise(resolve => setTimeout(resolve, 2000)); // Simule un délai plus long
  return [
    { id: 'c1', author: 'Alice', text: 'Super article !' },
    { id: 'c2', author: 'Bob', text: 'Très instructif.' },
  ];
}
```

Dans cet exemple, le fetching du post et des commentaires est lancé en parallèle sur le serveur. `Suspense` permet d'afficher des fallbacks pendant que les données sont en cours de chargement. Le `PostDetails` et `CommentsList` utilisent le hook `use` pour déballer les promesses, et React gère le streaming du contenu au fur et à mesure de sa disponibilité. Cela permet d'afficher le post plus rapidement, même si les commentaires prennent plus de temps à charger.

### Bonnes Pratiques (Best Practices)

L'adoption des Server Components et Client Components s'accompagne de nouvelles bonnes pratiques pour maximiser les performances, la maintenabilité et l'expérience développeur.

1.  **Privilégier les Server Components par défaut** : Dans un environnement comme Next.js App Router, les composants sont des Server Components par défaut. Adoptez cette mentalité et n'utilisez `"use client"` que lorsque l'interactivité client est absolument nécessaire [2]. Cela minimise la quantité de JavaScript envoyée au navigateur.
2.  **Utiliser `"use client"` de manière granulaire** : Appliquez la directive `"use client"` au niveau le plus bas possible de l'arbre des composants. Si un composant parent est marqué `"use client"`, tous ses enfants et leurs dépendances le seront aussi, même s'ils n'ont pas besoin d'interactivité client [2]. Identifiez les feuilles de l'arbre qui nécessitent l'interactivité et marquez-les spécifiquement.
3.  **Minimiser la quantité de JavaScript côté client** : L'un des principaux objectifs des RSC est de réduire la taille du bundle JavaScript. Évitez d'importer de grandes bibliothèques côté client si elles ne sont utilisées que dans des Server Components. Déplacez la logique de fetching de données et les opérations lourdes vers les Server Components [1].
4.  **Gérer la sérialisation des données avec TypeScript** : Mettez en place des contrats de type stricts et utilisez des utilitaires de sérialisation (comme `EnsureSerializable` ou Zod) pour garantir que seules des données sérialisables sont passées entre les Server et Client Components. Cela prévient les erreurs d'exécution et améliore la robustesse de l'application [5].
5.  **Utiliser les Server Actions pour les mutations côté serveur** : Pour les interactions client qui nécessitent des mutations de données ou l'exécution de logique côté serveur (par exemple, soumission de formulaire, mise à jour de base de données), utilisez les Server Actions. Elles permettent d'appeler des fonctions côté serveur directement depuis les Client Components de manière sécurisée et performante.
6.  **Exploiter le streaming et Suspense pour une meilleure UX** : Utilisez les Server Components asynchrones avec `Suspense` pour charger progressivement les parties de l'interface utilisateur. Cela permet d'afficher rapidement le contenu essentiel et de charger les parties moins prioritaires en arrière-plan, améliorant le FCP et la perception de performance [1].
7.  **Co-location des données et des composants** : Placez la logique de fetching de données et les composants qui l'utilisent à proximité les uns des autres. Les Server Components facilitent cette co-location en permettant d'accéder directement aux sources de données au sein du composant.

### Erreurs Courantes à Éviter (Common Mistakes)

Malgré les avantages, l'adoption des Server Components peut entraîner des erreurs si les principes fondamentaux ne sont pas bien compris.

1.  **Tenter d'utiliser des hooks d'état/effet dans un Server Component** : C'est l'erreur la plus fréquente. Les Server Components ne s'exécutent pas dans le navigateur et n'ont pas accès à l'état local (`useState`), aux effets (`useEffect`) ou aux API du navigateur. Toute tentative d'utiliser ces fonctionnalités dans un Server Component entraînera une erreur [1].
2.  **Passer des props non sérialisables d'un Server Component à un Client Component** : Les fonctions, les dates non sérialisées, les symboles, les instances de classes, etc., ne peuvent pas être passées directement. Cela peut entraîner des erreurs de sérialisation à l'exécution ou un comportement inattendu [4] [5]. Assurez-vous que toutes les props sont des types de données JSON valides.
3.  **Placer `"use client"` au mauvais endroit** : La directive doit être au tout début du fichier. La placer après des importations ou d'autres lignes de code peut la rendre inopérante ou entraîner des erreurs de compilation [4].
4.  **Confondre SSR et RSC** : Bien que les deux impliquent un rendu côté serveur, les Server Components sont une évolution qui va au-delà du SSR traditionnel. Le SSR rend l'intégralité de l'application React en HTML sur le serveur, puis l'hydrate sur le client. Les RSC permettent un rendu granulaire de composants spécifiques sur le serveur, sans envoyer leur JS au client, et peuvent être entrelacés avec des Client Components [1] [2].
5.  **Ne pas optimiser les importations** : Importer un module marqué `"use client"` dans un Server Component transformera ce dernier en Client Component si l'importation est directe. Soyez conscient de l'arbre de dépendances des modules et utilisez des importations conditionnelles (`server-only`, `client-only`) si nécessaire pour éviter d'inclure du code client inutilement dans le bundle serveur, ou vice-versa [4] [5].
6.  **Problèmes de waterfall avec le fetching de données** : Avant les Server Components, il était courant d'avoir des "waterfalls" de requêtes de données où un composant attendait les données d'un parent avant de lancer sa propre requête. Les Server Components asynchrones permettent de lancer plusieurs requêtes de données en parallèle, réduisant ainsi ces problèmes [1].

### Techniques Avancées

Les Server Components ouvrent la voie à des techniques de développement avancées, transformant la manière dont les applications web sont construites.

#### Server Actions

Les Server Actions sont une extension des Server Components qui permettent aux Client Components d'appeler directement des fonctions asynchrones exécutées sur le serveur. Elles facilitent la gestion des mutations de données et des soumissions de formulaires en éliminant le besoin de créer des API REST ou GraphQL séparées pour les opérations côté serveur. Une fonction est marquée `"use server"` pour indiquer qu'elle doit être exécutée sur le serveur.

```tsx
// actions/product.ts (Server Action)
"use server";

import { revalidatePath } from "next/cache";
import { db } from "../lib/db";

export async function addProduct(formData: FormData) {
  const name = formData.get("name") as string;
  const price = parseFloat(formData.get("price") as string);

  if (!name || isNaN(price)) {
    throw new Error("Nom et prix du produit requis.");
  }

  await db.product.create({ data: { name, price } });
  revalidatePath("/products"); // Revalide le cache pour la page des produits
}

// components/AddProductForm.tsx (Client Component)
"use client";

import { addProduct } from "../actions/product";

export default function AddProductForm() {
  return (
    <form action={addProduct} className="space-y-4">
      <input type="text" name="name" placeholder="Nom du produit" className="border p-2 rounded w-full" />
      <input type="number" name="price" placeholder="Prix" step="0.01" className="border p-2 rounded w-full" />
      <button type="submit" className="bg-green-500 text-white p-2 rounded">Ajouter Produit</button>
    </form>
  );
}
```

Les Server Actions simplifient l'architecture en permettant une communication directe et sécurisée entre le client et le serveur pour les opérations de mutation.

#### Streaming HTML et Progressive Enhancement

Les Server Components, couplés à Suspense, permettent le streaming HTML. Cela signifie que le serveur peut envoyer des parties de l'interface utilisateur au fur et à mesure qu'elles sont prêtes, sans attendre que toutes les données soient chargées. Le navigateur peut alors commencer à afficher le contenu plus tôt, améliorant la perception de performance. Les parties interactives (Client Components) sont ensuite hydratées progressivement [1].

#### Intégration avec des Frameworks

Des frameworks comme Next.js (avec son App Router) et Remix ont été conçus pour tirer pleinement parti des Server Components. Ils fournissent l'infrastructure nécessaire pour le rendu hybride, la gestion des Server Actions, le streaming et l'optimisation du bundle, offrant une expérience de développement complète et performante.

#### Pattern `server-only` et `client-only` pour l'isolation du code

Ces packages, bien que simples, sont cruciaux pour maintenir une séparation stricte entre le code serveur et client. Ils permettent de s'assurer qu'aucune dépendance côté serveur ne se retrouve accidentellement dans le bundle client, et vice-versa, en générant des erreurs de compilation si une importation non autorisée est détectée [5].

### Considérations d'Accessibilité, de Performance et de Sécurité

L'architecture des Server Components et Client Components a des implications significatives sur ces trois piliers du développement web moderne.

#### Performance

*   **Réduction de la taille du bundle JavaScript** : C'est l'un des avantages les plus directs. En exécutant une grande partie du code sur le serveur, les Server Components réduisent la quantité de JavaScript qui doit être téléchargée, analysée et exécutée par le navigateur. Cela se traduit par des temps de chargement initiaux plus rapides et une meilleure expérience utilisateur, en particulier sur les réseaux lents ou les appareils moins puissants [1] [3].
*   **Amélioration du FCP et LCP** : Le rendu initial sur le serveur permet d'envoyer un HTML déjà rempli au navigateur, ce qui améliore le First Contentful Paint (FCP) et le Largest Contentful Paint (LCP). L'utilisateur voit du contenu significatif plus rapidement [1] [3].
*   **Optimisation des requêtes réseau (réduction des waterfalls)** : Les Server Components peuvent effectuer des requêtes de données en parallèle sur le serveur, éliminant les "waterfalls" de requêtes qui ralentissent les applications côté client. Le `await` direct dans les Server Components simplifie la logique de fetching et réduit la latence [1].
*   **Impact sur le Time To Interactive (TTI)** : Bien que le FCP et LCP soient améliorés, le Time To Interactive (TTI) peut être affecté par le processus d'hydratation des Client Components. Une utilisation judicieuse de `"use client"` et du streaming avec Suspense est essentielle pour maintenir un TTI bas et une interactivité rapide [3].
*   **Importance du compilateur React (futur)** : Des innovations futures, comme le compilateur React (React Forget), promettent d'optimiser davantage les performances en réduisant les re-rendus inutiles, ce qui bénéficiera à la fois aux Server et Client Components.

#### Sécurité

*   **Protection des secrets côté serveur** : Les Server Components peuvent accéder directement aux bases de données, aux clés API et aux variables d'environnement sensibles sans jamais les exposer au navigateur. Cela renforce considérablement la sécurité des applications en gardant les informations confidentielles hors du client [2].
*   **Prévention des attaques XSS (Cross-Site Scripting)** : En rendant le contenu sur le serveur, il est plus facile d'appliquer des mesures de sanitization strictes avant que le HTML ne soit envoyé au client. Bien que React offre déjà une protection contre le XSS par défaut, l'exécution côté serveur ajoute une couche de contrôle supplémentaire.

#### Accessibilité

*   **Impact sur le rendu initial et l'hydratation** : Un rendu initial rapide via les Server Components assure que le contenu est disponible pour les technologies d'assistance (lecteurs d'écran) dès le premier chargement, même avant l'hydratation complète des Client Components. Cela améliore l'accessibilité perçue.
*   **Importance de l'ARIA pour les composants interactifs côté client** : Pour les Client Components qui gèrent l'interactivité, il est crucial de suivre les directives ARIA (Accessible Rich Internet Applications) pour s'assurer que les éléments interactifs sont correctement étiquetés et navigables pour tous les utilisateurs.

### Recommandations de Production

Pour déployer des applications utilisant les Server Components et Client Components en production, plusieurs considérations sont à prendre en compte pour garantir robustesse, performance et maintenabilité.

1.  **Stratégie de déploiement (CDN, Edge Functions)** : Déployez les Server Components sur des plateformes qui supportent le rendu côté serveur et les Edge Functions (comme Vercel, Netlify, AWS Lambda). Cela permet de rapprocher la logique serveur des utilisateurs, réduisant la latence et améliorant les performances. Les actifs statiques (HTML, CSS, JS des Client Components) doivent être servis via un CDN.
2.  **Monitoring et observabilité des SC et CC** : Mettez en place des outils de monitoring pour suivre les performances des Server Components (temps de réponse, utilisation des ressources serveur) et des Client Components (temps d'hydratation, erreurs client). Des outils comme Sentry, Datadog ou les solutions intégrées des plateformes de déploiement sont essentiels.
3.  **Tests (unitaires, d'intégration, de bout en bout)** : Adaptez votre stratégie de test. Les Server Components peuvent être testés de manière unitaire et d'intégration comme n'importe quelle logique serveur. Les Client Components nécessitent des tests d'interface utilisateur plus traditionnels. Les tests de bout en bout sont cruciaux pour valider l'interaction entre les deux types de composants.
4.  **Gestion des erreurs et des fallback UI** : Implémentez des mécanismes robustes de gestion des erreurs et des interfaces utilisateur de secours (`fallback UI`) avec `Suspense` pour les Server Components qui pourraient échouer ou prendre du temps à charger. Cela garantit une expérience utilisateur fluide même en cas de problèmes.

### Références Officielles

[1] React.dev. *Server Components*. Disponible sur: [https://react.dev/reference/rsc/server-components](https://react.dev/reference/rsc/server-components)
[2] Next.js. *Server and Client Components*. Disponible sur: [https://nextjs.org/docs/app/getting-started/server-and-client-components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
[3] Josh W. Comeau. *Making Sense of React Server Components*. Disponible sur: [https://www.joshwcomeau.com/react/server-components/](https://www.joshwcomeau.com/react/server-components/)
[4] React.dev. *'use client' directive*. Disponible sur: [https://react.dev/reference/rsc/use-client](https://react.dev/reference/rsc/use-client)
[5] Steve Kinney. *React Server Components Types*. Disponible sur: [https://stevekinney.com/courses/react-typescript/react-server-components-types](https://stevekinney.com/courses/react-typescript/react-server-components-types)
[6] DeveloperWay. *React Server Components: Do They Really Improve Performance?*. Disponible sur: [https://www.developerway.com/posts/react-server-components-performance](https://www.developerway.com/posts/react-server-components-performance)
