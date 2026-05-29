# HTML
## iframes and Embedding External Content

### Overview
L'élément `<iframe>` (Inline Frame) représente un contexte de navigation imbriqué, permettant d'intégrer un document HTML complet provenant d'un autre domaine ou du même serveur directement au sein de la page courante [1]. Bien que très puissant pour intégrer des widgets tiers (cartes, vidéos, formulaires), l'usage des iframes introduit des défis majeurs en termes de sécurité, de performance et d'accessibilité qu'il convient de maîtriser rigoureusement en production [1] [2].

### Core Concepts & Terminology
*   **Contexte de Navigation Imbriqué (Nested Browsing Context)** : Un environnement d'exécution isolé possédant son propre objet `window`, son propre historique de session et son propre arbre DOM [1].
*   **Sandboxing (Bac à sable)** : Mécanisme de sécurité restrictif appliqué à l'iframe pour limiter les actions du document imbriqué (exécution de scripts, soumission de formulaires, ouvertures de popups) [1] [2].
*   **Origine (Same-Origin / Cross-Origin)** : Détermine si le document imbriqué provient du même protocole, domaine et port que la page parente. Les interactions entre le parent et l'iframe sont régies par la politique de même origine (*Same-Origin Policy*) [1].

### Important Elements & Attributes

| Attribut | Rôle Fonctionnel | Valeurs Communes | Recommandation de Production |
| :--- | :--- | :--- | :--- |
| `src` | URL du document à intégrer [1]. | URL absolue ou relative [1]. | Toujours utiliser le protocole sécurisé **HTTPS** [1]. |
| `sandbox` | Applique des restrictions de sécurité au contenu imbriqué [1]. | Chaîne vide (restrictions maximales) ou jetons d'autorisation [1]. | **Obligatoire**. N'activer que les autorisations strictement nécessaires [1]. |
| `loading` | Détermine le moment de chargement de l'iframe [1]. | `eager` (immédiat), `lazy` (différé) [1]. | Utiliser `lazy` pour les iframes situées sous la ligne de flottaison [1]. |
| `allow` | Définit une politique d'accès aux fonctionnalités matérielles [1]. | `camera; microphone; geolocation` [1]. | Restreindre l'accès au matériel au strict minimum [1]. |
| `title` | Fournit une description textuelle du contenu imbriqué [1]. | Chaîne de caractères libre [1]. | **Obligatoire pour l'accessibilité** [1]. |

### Syntax & Code Examples

#### 1. Intégration d'une iframe Sécurisée et Optimisée en Production

```html
<!-- Exemple d'intégration de carte externe sécurisée et responsive -->
<div class="iframe-container">
    <iframe 
        src="https://www.openstreetmap.org/export/embed.html?bbox=-0.004%2C51.476%2C0.000%2C51.478"
        title="Carte interactive de localisation de nos bureaux à Greenwich"
        width="600"
        height="450"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin"
        allow="geolocation"
        referrerpolicy="no-referrer-when-downgrade"
        style="border: 0;">
    </iframe>
</div>

<style>
/* Conteneur responsive pour maintenir le ratio d'aspect de l'iframe */
.iframe-container {
    position: relative;
    width: 100%;
    padding-bottom: 56.25%; /* Ratio 16:9 */
    height: 0;
    overflow: hidden;
}
.iframe-container iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
}
</style>
```

### Best Practices & Common Mistakes
*   **Toujours utiliser l'attribut `sandbox`** : Ne chargez jamais une iframe tierce sans l'attribut `sandbox`. Sans lui, un script malveillant présent dans l'iframe peut rediriger la page parente, voler des cookies de session ou exécuter des attaques de phishing [1] [2].
*   **Éviter l'association `allow-scripts` et `allow-same-origin` sur le même domaine** : Si le document imbriqué provient du même domaine que la page parente, l'utilisation conjointe de ces deux jetons permet au script de l'iframe de modifier programmatiquement l'attribut `sandbox` de son propre conteneur, annulant ainsi toutes les restrictions de sécurité [1].
*   **Ne pas oublier l'attribut `title`** : C'est l'erreur d'accessibilité la plus fréquente sur les iframes. Les lecteurs d'écran ont besoin de l'attribut `title` pour annoncer le contenu de l'iframe à l'utilisateur (ex. "Cadre : Carte interactive") afin qu'il puisse décider d'entrer ou non dans le cadre pour interagir [1].

### Security Considerations
*   **Clickjacking (Détournement de clic)** : Pour empêcher que votre propre site web ne soit imbriqué dans une iframe malveillante à votre insu (pour intercepter des clics utilisateurs), configurez l'en-tête HTTP de votre serveur avec la directive `Content-Security-Policy: frame-ancestors 'self'` ou l'en-tête historique `X-Frame-Options: SAMEORIGIN` [2].

### References
*   [1] [MDN Web Docs - Inline Frame Element (iframe)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
*   [2] [MDN Web Docs - General embedding technologies](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/General_embedding_technologies)
