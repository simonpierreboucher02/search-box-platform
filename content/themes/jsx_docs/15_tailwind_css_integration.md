# JSX
## Tailwind CSS Integration

Tailwind CSS est un framework CSS utilitaire hautement populaire qui s'intègre parfaitement avec JSX. Contrairement aux approches traditionnelles basées sur des feuilles de style séparées, Tailwind permet de concevoir des interfaces utilisateur complexes directement au sein du balisage JSX en appliquant des classes utilitaires prédéfinies sur l'attribut `className` [1].

### Avantages de l'Association Tailwind et JSX

L'alliance de Tailwind CSS et de la structure de composants de JSX offre des gains d'efficacité majeurs pour le développement frontend :
*   **Conception Rapide (Rapid Prototyping) :** Plus besoin de basculer constamment entre un fichier JSX et un fichier CSS externe. Toute la structure visuelle et stylistique est concentrée au même endroit.
*   **Pas de CSS Orphelin :** Tailwind analyse statiquement vos fichiers JSX/TSX pour extraire uniquement les classes réellement utilisées (Tree-Shaking), garantissant un fichier CSS de production extrêmement léger (généralement inférieur à 100 Ko).
*   **Cohérence du Design System :** Tailwind impose l'utilisation de valeurs d'espacement, de couleurs et de typographies standardisées configurées dans un thème unique, assurant l'harmonie visuelle de l'application.

### Syntaxe d'Utilisation en JSX

Les classes utilitaires de Tailwind sont passées sous forme de chaîne de caractères sur l'attribut `className` [1] :

```tsx
export default function UserCard() {
  return (
    <div className="max-w-sm mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl m-4">
      <div className="md:flex">
        <div className="md:shrink-0">
          <img 
            className="h-48 w-full object-cover md:h-full md:w-48" 
            src="/img/store.jpg" 
            alt="Façade du magasin" 
          />
        </div>
        <div className="p-8">
          <div className="uppercase tracking-wide text-sm text-indigo-500 font-semibold">
            Annonce Spéciale
          </div>
          <p className="block mt-1 text-lg leading-tight font-medium text-black">
            Trouvez des solutions UI scalables.
          </p>
        </div>
      </div>
    </div>
  );
}
```

### Gestion Dynamique des Classes avec `tailwind-merge` et `clsx`

Lors de la création de composants réutilisables, il est fréquent de vouloir surcharger ou fusionner des classes Tailwind passées en propriétés (`props`). L'utilisation simple d'une concaténation de chaînes peut provoquer des conflits où deux classes contradictoires (ex: `px-4` et `px-6`) s'affrontent.

Pour résoudre proprement ce problème, on utilise une fonction utilitaire combinant `clsx` et `tailwind-merge` :

```tsx
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Fonction utilitaire de fusion robuste pour Tailwind
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        // Classes de base systématiques
        "px-4 py-2 rounded font-medium transition-colors duration-200 focus:outline-none focus:ring-2",
        // Classes conditionnelles de variantes
        variant === 'primary' 
          ? "bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500" 
          : "bg-gray-200 text-gray-800 hover:bg-gray-300 focus:ring-gray-400",
        // Fusion sécurisée des classes personnalisées passées par le parent
        className
      )}
      {...props}
    />
  );
}
```

### Références

[1] Tailwind CSS Official Documentation, "Installation with Vite": https://tailwindcss.com/docs/guides/vite (ou guide général d'intégration JSX)
