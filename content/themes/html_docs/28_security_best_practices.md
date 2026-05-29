# HTML
## Security Best Practices

### Overview
La sécurité d'une application web commence dès la couche HTML. Bien que l'HTML ne soit pas un langage de programmation exécutable, un balisage incorrect ou l'omission d'attributs de sécurité essentiels peut ouvrir des vulnérabilités critiques, telles que les attaques par injection de scripts (**XSS**), le détournement de clic (**Clickjacking**), ou le vol de session [1] [2].

### Core Concepts & Terminology
*   **XSS (Cross-Site Scripting)** : Vulnérabilité permettant à un attaquant d'injecter et d'exécuter des scripts malveillants dans le navigateur d'autres utilisateurs via des données HTML non nettoyées [1].
*   **CSP (Content Security Policy)** : Un mécanisme de sécurité déclaratif transmis via un en-tête HTTP ou une balise `<meta>` HTML, permettant de restreindre les sources de contenu autorisé (scripts, styles, images) [2].
*   **CSRF (Cross-Site Request Forgery)** : Attaque consistant à forcer un utilisateur authentifié à exécuter des actions non désirées sur une application web à son insu.
*   **Clickjacking (Détournement de clic)** : Technique consistant à superposer de manière invisible votre site dans une iframe sur un site malveillant pour intercepter les clics de l'utilisateur [3].

### Critical Security Attributes & Configurations

| Élément / Attribut | Rôle de Sécurité | Risque en cas d'Omission | Recommandation de Production |
| :--- | :--- | :--- | :--- |
| `<meta http-equiv="Content-Security-Policy">` | Restreint les sources de chargement autorisées [2]. | Attaques XSS majeures, vol de données [2]. | Configurer une politique stricte limitant l'exécution de scripts en ligne [2]. |
| `rel="noopener noreferrer"` | Sécurise l'ouverture de liens externes dans un nouvel onglet [4]. | Détournement d'onglet d'origine via `window.opener` [4]. | **Obligatoire** sur tout lien `target="_blank"` [4]. |
| `sandbox` | Confine l'exécution de contenu dans une iframe [5]. | Exécution de scripts malveillants, redirection de la page parente [5]. | **Obligatoire** sur toutes les iframes tierces [5]. |
| `integrity` et `crossorigin` | Valide l'intégrité des fichiers chargés depuis un CDN (SRI) [1]. | Remplacement du script externe par du code malveillant sur le CDN [1]. | Utiliser pour charger des bibliothèques externes (jQuery, Bootstrap) [1]. |

### Syntax & Code Examples

#### 1. Implémentation d'une Content Security Policy (CSP) stricte via `<meta>`

```html
<head>
    <meta charset="UTF-8">
    <!-- Configuration CSP : autorise uniquement les scripts provenant du même domaine et bloque les scripts inline non autorisés -->
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://trusted-cdn.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none';">
    <title>Portail Sécurisé</title>
</head>
```

#### 2. Sécurisation des Liens Externes et Intégrité des Ressources (SRI)

```html
<!-- Lien externe sécurisé s'ouvrant dans un nouvel onglet -->
<p>
    Consultez les directives de sécurité de l'
    <a href="https://cheatsheetseries.owasp.org/" target="_blank" rel="noopener noreferrer">OWASP Cheat Sheet</a>.
</p>

<!-- Chargement d'une bibliothèque externe sécurisée par Subresource Integrity (SRI) -->
<script src="https://code.jquery.com/jquery-3.7.1.min.js" 
        integrity="sha256-/JqT3SQfawRcv/BIHPThkBvs0OEvtFFmqPF/lYI/Cxo=" 
        crossorigin="anonymous" 
        defer>
</script>
```

### Best Practices & Common Mistakes
*   **Ne jamais injecter de données utilisateur brutes via `innerHTML`** : C'est la source numéro un d'attaques XSS en développement frontend. Si vous devez afficher du texte fourni par un utilisateur, utilisez exclusivement `element.textContent` ou `element.innerText`. Le navigateur traitera alors la saisie comme du texte pur et n'exécutera aucune balise `<script>` injectée.
*   **Protéger contre le Clickjacking** : Configurez votre serveur pour envoyer l'en-tête `Content-Security-Policy: frame-ancestors 'self'` (ou l'en-tête historique `X-Frame-Options: SAMEORIGIN`) pour interdire à d'autres sites d'encapsuler vos pages dans des iframes malveillantes [3].
*   **Utiliser des cookies sécurisés pour les formulaires (Jetons CSRF)** : S'assurer que tout formulaire de modification de données (`POST`, `PUT`) intègre un jeton CSRF unique sous forme de champ masqué (`<input type="hidden" name="csrf_token" value="...">`) validé rigoureusement côté serveur.

### References
*   [1] [OWASP - Cross-Site Scripting (XSS) Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
*   [2] [MDN Web Docs - Content Security Policy (CSP)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP)
*   [3] [OWASP - Clickjacking Defense Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html)
*   [4] [MDN Web Docs - Anchor Element (rel attribute)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a)
*   [5] [MDN Web Docs - Inline Frame Element (sandbox attribute)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
