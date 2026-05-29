# HTML
## Text Content and Semantic Text

### Overview
Le texte est le composant d'information principal de la majorité des sites web. L'HTML moderne met l'accent sur la sémantique du texte, c'est-à-dire l'utilisation d'éléments qui décrivent précisément la nature et le rôle de l'information textuelle plutôt que son apparence visuelle [1].

### Core Concepts & Terminology
*   **Sémantique Textuelle** : Pratique consistant à choisir des balises HTML en fonction du sens du texte qu'elles contiennent, et non de la façon dont elles s'affichent par défaut dans le navigateur [1].
*   **Éléments de Bloc (Block-level)** : Éléments qui commencent sur une nouvelle ligne et occupent toute la largeur disponible (ex. `<p>`, `<blockquote>`, `<pre>`) [2].
*   **Éléments en Ligne (Inline)** : Éléments qui s'insèrent dans le flux du texte sans provoquer de retour à la ligne (ex. `<strong>`, `<em>`, `<code>`, `<cite>`) [2].

### Important Elements & Attributes

| Élément | Type | Rôle Sémantique | Rendu par Défaut |
| :--- | :--- | :--- | :--- |
| `<p>` | Bloc | Représente un paragraphe de texte [2]. | Marge verticale (haut/bas) [2]. |
| `<blockquote>` | Bloc | Indique une citation longue provenant d'une autre source [2]. | Retrait à gauche et à droite [2]. |
| `<pre>` | Bloc | Représente du texte préformaté (conserve les espaces et sauts de ligne) [2]. | Police monospace [2]. |
| `<strong>` | En ligne | Indique une importance forte, une urgence ou un avertissement [3]. | Texte en gras [3]. |
| `<em>` | En ligne | Marque une emphase tonale ou un accent particulier sur un mot [4]. | Texte en italique [4]. |
| `<code>` | En ligne | Représente un fragment de code informatique [2]. | Police monospace [2]. |
| `<cite>` | En ligne | Référence le titre d'une œuvre créative (livre, film, chanson, etc.) [2]. | Texte en italique [2]. |
| `<mark>` | En ligne | Met en valeur un texte pertinent dans un contexte particulier (surlignage) [5]. | Fond jaune [5]. |

### Syntax & Code Examples

```html
<!-- Exemple de structuration sémantique de texte -->
<p>
    Lors de la conférence, l'orateur a insisté sur le fait que la sécurité sur le web est 
    <strong>absolument cruciale</strong>. Il a notamment cité la recommandation suivante :
</p>

<blockquote cite="https://www.owasp.org/">
    <p>Ne faites jamais confiance aux entrées des utilisateurs. Validez toujours côté serveur.</p>
</blockquote>

<p>
    Pour appliquer ce principe en JavaScript, vous pouvez utiliser la méthode 
    <code>input.filter()</code> pour nettoyer les chaînes de caractères.
</p>
```

### Best Practices & Common Mistakes
*   **Ne pas utiliser `<br>` pour créer de l'espace** : L'élément `<br>` sert uniquement à insérer un saut de ligne significatif (comme dans un poème ou une adresse postale). Pour espacer des paragraphes ou des éléments, utilisez des marges CSS (`margin-bottom`).
*   **Éviter `<b>` et `<i>` au profit de `<strong>` et `<em>`** : Bien que les navigateurs affichent visuellement la même chose, `<b>` et `<i>` n'apportent aucune valeur sémantique aux lecteurs d'écran. Ils ne doivent être utilisés que pour des raisons stylistiques pures, sans importance sous-jacente [3] [5].
*   **Utiliser l'attribut `cite` sur `<blockquote>`** : Cet attribut permet de lier la citation à son URL d'origine de manière machine-readable [2].

### Accessibility & SEO Considerations
*   **Accessibilité** : Les lecteurs d'écran modifient l'intonation de la voix de synthèse lorsqu'ils rencontrent des balises sémantiques comme `<strong>` ou `<em>`. L'utilisation d'éléments appropriés garantit une expérience utilisateur équivalente pour les personnes malvoyantes.
*   **SEO** : Les moteurs de recherche analysent la sémantique du texte pour indexer le contenu. Les mots-clés placés dans des balises `<strong>` reçoivent un poids sémantique légèrement supérieur, car ils indiquent au robot ce qui est réellement important dans le paragraphe.

### References
*   [1] [MDN Web Docs - Semantics Glossary](https://developer.mozilla.org/en-US/docs/Glossary/Semantics)
*   [2] [MDN Web Docs - HTML elements reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements)
*   [3] [MDN Web Docs - Strong element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/strong)
*   [4] [MDN Web Docs - Emphasis element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/em)
*   [5] [MDN Web Docs - Idiomatic text element (i)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/i)
