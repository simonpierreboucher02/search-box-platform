# JSX
## Security Considerations

La sécurité des applications web est une préoccupation majeure pour les entreprises. Bien que React intègre par défaut des protections robustes contre de nombreuses vulnérabilités courantes (notamment les attaques par injection de scripts), une mauvaise utilisation de certaines fonctionnalités de JSX peut introduire des failles de sécurité critiques, principalement des vulnérabilités de type Cross-Site Scripting (XSS) [1].

### Protection Native de JSX contre les Injections (XSS)

Par défaut, React sécurise automatiquement toutes les expressions dynamiques insérées au sein du JSX. Avant d'effectuer le rendu d'une valeur textuelle dans le DOM réel, React convertit systématiquement tous les caractères en chaînes de caractères échappées [1].

```tsx
const userInput = '<script>alert("Hacked!")</script>';

// React échappe automatiquement cette valeur. Le navigateur affichera le texte brut
// et n'exécutera jamais le script !
<div>{userInput}</div>
```

De plus, la propriété interne `$$typeof: Symbol.for('react.element')` présente sur chaque objet d'élément React empêche les attaques où un pirate tenterait de faire passer un objet JSON malveillant pour un élément JSX valide à rendre par l'application.

### Les Failles de Sécurité Majeures et comment les Éviter

#### 1. L'utilisation de `dangerouslySetInnerHTML`
Il est parfois nécessaire d'injecter du code HTML brut (provenant d'un éditeur de texte enrichi ou d'un CMS externe) au sein du JSX. Pour vous avertir du danger, React vous force à utiliser l'attribut au nom explicite **`dangerouslySetInnerHTML`** [1].

```tsx
// DANGER CRITIQUE : Si htmlContent contient un script malveillant, il sera exécuté !
<div dangerouslySetInnerHTML={{ __html: htmlContent }} />
```

##### Règle de sécurité :
N'injectez jamais de contenu HTML brut non vérifié. Si vous devez utiliser `dangerouslySetInnerHTML`, vous devez impérativement **assainir (Sanitizer)** le contenu HTML en amont à l'aide d'une bibliothèque robuste comme `DOMPurify` pour supprimer tout script ou attribut malveillant avant de le passer à React :

```tsx
import DOMPurify from 'dompurify';

function SafeHtml({ rawHtml }: { rawHtml: string }) {
  // Nettoyage rigoureux du HTML sur le client
  const cleanHtml = DOMPurify.sanitize(rawHtml);

  return <div dangerouslySetInnerHTML={{ __html: cleanHtml }} />;
}
```

#### 2. L'injection d'URLs malveillantes (Attributs `href` et `src`)
L'échappement automatique de React ne protège pas contre l'injection de protocoles malveillants au sein d'attributs de liens ou d'images. Un utilisateur malveillant pourrait fournir une URL commençant par `javascript:` qui s'exécutera lorsque l'utilisateur cliquera sur le lien [1].

```tsx
// FAILLE : Si userWebsite vaut "javascript:alert('XSS')", le script s'exécute au clic !
<a href={userWebsite}>Visiter le site</a>
```

##### Règle de sécurité :
Validez et filtrez toujours les URLs dynamiques avant de les lier à un attribut `href` ou `src` en JSX :

```tsx
function validateUrl(url: string) {
  try {
    const parsed = new URL(url);
    // Autoriser uniquement les protocoles sécurisés
    return ['http:', 'https:'].includes(parsed.protocol) ? url : '#';
  } catch {
    return '#';
  }
}

export default function SafeLink({ url, label }: { url: string; label: string }) {
  return <a href={validateUrl(url)}>{label}</a>;
}
```

### Références

[1] Legacy React Documentation, "Introducing JSX - Security": https://legacy.reactjs.org/docs/introducing-jsx.html#jsx-prevents-injection-attacks (ou concept de sécurité React)
