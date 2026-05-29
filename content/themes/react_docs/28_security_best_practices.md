# React
## Security Best Practices

La sécurité des applications web est un enjeu critique pour les entreprises. Bien que React intègre nativement de nombreuses protections par défaut (comme l'échappement automatique des chaînes de caractères pour prévenir les attaques par injection), une mauvaise configuration ou l'utilisation de patterns non sécurisés peut exposer l'application à des vulnérabilités majeures [1].

De plus, l'introduction des **React Server Components (RSC)** dans **React 19** redéfinit la frontière de sécurité en introduisant de nouveaux risques liés à la sérialisation des données entre le serveur et le client [2] [3]. Cette documentation explore en profondeur les meilleures pratiques de sécurité pour React 19.

---

### 1. Prévenir les Attaques Cross-Site Scripting (XSS)

L'attaque XSS consiste à injecter du code JavaScript malveillant dans l'application pour qu'il soit exécuté par le navigateur d'autres utilisateurs.

#### L'Échappement Automatique de React
Par défaut, React échappe automatiquement toutes les valeurs affichées au sein du JSX avant de les rendre dans le DOM réel [1]. Si un utilisateur tente de saisir `<script>alert('hack')</script>` dans un champ de texte, React affichera cette chaîne sous forme de texte brut sécurisé, sans l'exécuter.

```js
// Sûr par défaut (React échappe automatiquement la valeur)
return <div>{userInput}</div>;
```

#### Le Danger de `dangerouslySetInnerHTML`
Il existe des scénarios où vous devez afficher du HTML brut (par exemple, du contenu rédigé via un éditeur de texte riche). Pour cela, React propose la prop au nom volontairement effrayant : **`dangerouslySetInnerHTML`** [4].

L'utilisation directe de cette prop avec des données utilisateur non nettoyées est la source numéro un de failles XSS dans les applications React.

```js
// ❌ Extrêmement Dangereux (Vulnérabilité XSS critique !)
return <div dangerouslySetInnerHTML={{ __html: userInput }} />;

//  Sûr (Nettoyage obligatoire avec DOMPurify avant le rendu)
import DOMPurify from 'dompurify';

const cleanHTML = DOMPurify.sanitize(userInput);
return <div dangerouslySetInnerHTML={{ __html: cleanHTML }} />;
```

---

### 2. Sécuriser les URL dynamiques

Un autre vecteur d'attaque XSS fréquent consiste à injecter du code JavaScript dans les attributs d'ancrage `href` d'un lien. Si un utilisateur saisit `javascript:alert('XSS')` comme URL de profil, cliquer sur le lien exécutera le code.

```js
// ❌ Vulnérable au XSS par injection d'URL
return <a href={userWebsite}>Visiter le site</a>;

//  Sécurisé (Validation stricte du protocole de l'URL)
function validateURL(url) {
  try {
    const parsed = new URL(url);
    // Autorise uniquement HTTP et HTTPS
    return ['http:', 'https:'].includes(parsed.protocol) ? url : '#';
  } catch {
    return '#';
  }
}

return <a href={validateURL(userWebsite)}>Visiter le site</a>;
```

---

### 3. Sécurité et React Server Components (RSC) dans React 19

L'architecture hybride de **React 19** unifie le serveur et le client. Cependant, cette proximité introduit un risque majeur : **la sérialisation accidentelle de données sensibles du serveur vers le client** [2] [3].

Puisque les Server Components s'exécutent sur le serveur et transmettent des données aux Client Components via le protocole Flight (JSON), il est crucial de s'assurer qu'aucun objet sensible (comme des clés privées, des jetons de session ou des hashs de mots de passe) ne traverse cette frontière.

```
[ Serveur ] --(Données sérialisées en JSON Flight)--> [ Client ]
     |                                                     |
     | ❌ ERREUR : Envoyer l'objet User complet avec      |
     |    le mot de passe crypté.                          |
     v                                                     v
[ Fuite de données visible dans l'onglet Réseau du navigateur ! ]
```

#### Recommandation 1 : Utiliser le paquet `server-only`
Pour garantir de manière stricte que certains modules contenant de la logique serveur sensible (comme des requêtes de base de données directes) ne soient jamais importés par inadvertance dans des composants clients, utilisez le paquet officiel `server-only` [5].

```js
// database.js
import 'server-only'; // Va lever une erreur de compilation immédiate si importé dans un Client Component

export async function getUserPrivateData(userId) {
  return db.query("SELECT * FROM users WHERE id = ?", [userId]);
}
```

#### Recommandation 2 : Valider les données des Server Actions
Les Server Actions (fonctions serveur appelées depuis le client) sont des points d'entrée HTTP publics déguisés. **Vous devez traiter chaque Server Action exactement comme une route d'API classique** : valider l'authentification de l'utilisateur et vérifier l'intégrité des données d'entrée [2].

```js
// actions.js
"use server";

import { z } from 'zod';

// Schéma de validation strict avec Zod
const schema = z.object({
  amount: z.number().positive()
});

export async function transferMoneyAction(formData) {
  // 1. Valider l'authentification de l'utilisateur sur le serveur
  const session = await getSession();
  if (!session) throw new Error("Non autorisé");

  // 2. Valider la structure et le type des données reçues
  const result = schema.safeParse({
    amount: Number(formData.get("amount"))
  });
  if (!result.success) throw new Error("Données invalides");

  // 3. Exécuter l'action de manière sécurisée
  await db.executeTransfer(session.userId, result.data.amount);
}
```

---

### 4. Recommandations de Sécurité pour l'Entreprise

Pour garantir un niveau de sécurité maximal en production :

1.  **Mettre en place une politique de sécurité du contenu (CSP) stricte :** Configurez les en-têtes HTTP de votre serveur pour interdire l'exécution de scripts en ligne (inline scripts) non autorisés et restreindre les sources de chargement de scripts externes.
2.  **Mettre à jour régulièrement les dépendances :** Utilisez des outils automatisés comme `npm audit`, Snyk ou Dependabot pour identifier et corriger rapidement les vulnérabilités connues au sein de vos paquets npm (notamment suite aux rapports de vulnérabilités critiques sur le protocole Flight comme la CVE-2025-55182) [3].
3.  **Proscrire le stockage de données sensibles dans le LocalStorage :** Ne stockez jamais de jetons d'accès (JWT) ou d'informations d'authentification critiques dans le `localStorage` ou le `sessionStorage`, car ils sont accessibles par n'importe quel script s'exécutant sur le domaine (vulnérabilité en cas de faille XSS). Utilisez des cookies sécurisés `HttpOnly` et `SameSite` pour stocker les sessions.

---

### 5. Références

*   [1] [Sécurité en React - Ancienne documentation de référence](https://legacy.reactjs.org/docs/introducing-jsx.html#jsx-prevents-injection-attacks)
*   [2] [Sécuriser les Server Actions et Server Components - React 19](https://react.dev/reference/rsc/server-components)
*   [3] [Analyse de la vulnérabilité critique CVE-2025-55182 sur le protocole Flight](https://unit42.paloaltonetworks.com/cve-2025-55182-react-and-cve-2025-66478-next/)
*   [4] [dangerouslySetInnerHTML - Documentation officielle](https://react.dev/reference/react-dom/components/common#dangerously-set-inner-html)
*   [5] [Sécuriser le code serveur avec le paquet server-only](https://react.dev/reference/rsc/server-components#server-components-with-a-server)
