# Next.js
## Images and Media Optimization

### Overview
L'optimisation des images et des médias est un facteur déterminant pour obtenir d'excellents scores de performance (Core Web Vitals) [1]. Next.js fournit un composant d'image intelligent (`next/image`) qui automatise entièrement l'optimisation des images à la volée, évitant ainsi le téléchargement d'images inutilement lourdes et éliminant les sauts de mise en page (CLS - Cumulative Layout Shift) [1].

### Core Concepts
* **Le composant `<Image>`** : Ce composant remplace la balise HTML standard `<img>` [1]. Il applique automatiquement des techniques d'optimisation avancées sans configuration complexe [1].
* **Optimisation automatique à la volée** : Next.js redimensionne, compresse et convertit automatiquement vos images dans des formats modernes (comme WebP ou AVIF) en fonction des capacités du navigateur de l'utilisateur [1].
* **Prévention du CLS (Cumulative Layout Shift)** : Le composant exige que vous spécifiiez les dimensions de l'image (`width` et `height`) pour réserver l'espace requis dans la mise en page avant le chargement de l'image, empêchant tout déplacement brutal des éléments de la page [1].
* **Lazy Loading par défaut** : Les images ne sont chargées que lorsqu'elles entrent dans le viewport de l'utilisateur, économisant ainsi de la bande passante et accélérant le chargement initial de la page [1].

| Fonctionnalité Optimisation | Effet sur l'Application | Impact Core Web Vitals |
| :--- | :--- | :--- |
| **Lazy Loading Natif** | Ne télécharge l'image que si elle est visible à l'écran [1]. | Améliore le temps de chargement initial (LCP). |
| **Formats Modernes (WebP/AVIF)** | Compression d'image supérieure par rapport au PNG/JPEG [1]. | Réduit la taille des données transférées. |
| **Réservation d'Espace (Aspect Ratio)** | Empêche la page de sauter pendant le chargement de l'image [1]. | Réduit le Cumulative Layout Shift (CLS) à 0. |
| **Images Réactives (`srcset`)** | Sert une image de taille adaptée à l'écran de l'utilisateur (Mobile vs Desktop) [1]. | Évite le gaspillage de bande passante. |

### Terminology
* **CLS (Cumulative Layout Shift)** : Métrique mesurant la stabilité visuelle d'une page web pendant son chargement [1].
* **LCP (Largest Contentful Paint)** : Métrique mesurant le temps nécessaire pour afficher le plus grand élément visible de la page (souvent une image de héros ou une bannière) [1].
* **AVIF / WebP** : Formats d'image de nouvelle génération offrant des taux de compression nettement supérieurs aux formats traditionnels (JPEG, PNG).

### Common Workflows & Real-World Examples

#### Utilisation d'une image locale (statique)
Pour les images locales, Next.js peut analyser les dimensions de l'image automatiquement lors de l'importation, vous dispensant de spécifier `width` et `height` [1] :
```tsx
import Image from 'next/image'
import profilePic from '@/public/images/profile.jpg'

export default function ProfileCard() {
  return (
    <div className="p-4 border rounded shadow">
      <Image 
        src={profilePic} 
        alt="Photo de profil de l'utilisateur" 
        placeholder="blur" // Affiche un flou artistique pendant le chargement
        className="rounded-full"
      />
      <h2 className="text-lg font-bold mt-2">Jean Dupont</h2>
    </div>
  )
}
```

#### Utilisation d'une image distante (dynamique)
Pour les images distantes, vous devez obligatoirement spécifier `width` et `height` (ou utiliser la propriété `fill`) et déclarer les domaines autorisés dans votre fichier de configuration Next.js [1] :
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // Autorise Unsplash
      },
    ],
  },
}

export default nextConfig
```

```tsx
// app/blog/post-image.tsx
import Image from 'next/image'

export default function BlogPostImage({ src, title }: { src: string, title: string }) {
  return (
    <div className="relative w-full h-64">
      <Image 
        src={src} 
        alt={`Image d'illustration pour ${title}`}
        fill // L'image remplit tout le conteneur parent (qui doit être en position relative/absolute)
        className="object-cover rounded-lg"
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        priority // Charge cette image en priorité haute si elle est au-dessus de la ligne de flottaison (LCP)
      />
    </div>
  )
}
```

### References
* [1] [Next.js Official Documentation - Images and Media Optimization](https://nextjs.org/docs/app/building-your-application/optimizing/images)
