# HTML
## Audio, Video, and Embedded Media

### Overview
L'HTML5 a révolutionné l'intégration du multimédia en introduisant des éléments natifs pour l'audio et la vidéo, éliminant ainsi le besoin de plug-ins tiers propriétaires (tels qu'Adobe Flash) [1]. Ces éléments offrent des API JavaScript riches, un contrôle d'accessibilité natif et des performances optimisées par le décodage matériel du navigateur [1].

### Core Concepts & Terminology
*   **Élément `<video>`** : Permet d'intégrer un lecteur vidéo natif dans le document [1].
*   **Élément `<audio>`** : Permet d'intégrer un lecteur audio natif [2].
*   **Élément `<source>`** : Permet de définir plusieurs fichiers multimédias dans différents formats pour assurer la compatibilité entre les navigateurs [1].
*   **Élément `<track>`** : Permet d'associer des fichiers de sous-titres, de légendes ou de descriptions textuelles au format WebVTT [1].

### Important Elements & Attributes

| Élément / Attribut | Rôle Fonctionnel | Valeurs Clés | Recommandation d'Usage |
| :--- | :--- | :--- | :--- |
| `<video>` | Lecteur vidéo natif [1]. | `controls`, `autoplay`, `loop`, `muted`, `playsinline`, `poster` | Toujours inclure `controls` et `playsinline` pour mobile [1]. |
| `<audio>` | Lecteur audio natif [2]. | `controls`, `autoplay`, `loop`, `muted` | Éviter l'autoplay pour ne pas surprendre l'utilisateur [2]. |
| `<track>` | Ajoute des sous-titres ou légendes [1]. | `kind="subtitles"`, `srclang="fr"`, `label="Français"` | Indispensable pour l'accessibilité sourds et malentendants [1]. |
| `preload` | Indique comment précharger le média. | `none`, `metadata`, `auto` | Utiliser `metadata` ou `none` pour économiser la bande passante. |

### Syntax & Code Examples

#### 1. Intégration Vidéo Robuste en Production (Multi-formats et Accessibilité)

```html
<video width="640" height="360" controls poster="assets/media/video-poster.jpg" playsinline preload="metadata">
    <!-- Source vidéo principale au format moderne (très compressé) -->
    <source src="assets/media/presentation.webm" type="video/webm">
    <!-- Source vidéo de repli universelle -->
    <source src="assets/media/presentation.mp4" type="video/mp4">
    
    <!-- Fichiers de sous-titres WebVTT -->
    <track kind="subtitles" src="assets/media/subtitles-fr.vtt" srclang="fr" label="Français" default>
    <track kind="subtitles" src="assets/media/subtitles-en.vtt" srclang="en" label="English">
    
    <!-- Message de repli pour les navigateurs extrêmement obsolètes -->
    <p>Votre navigateur ne supporte pas la lecture de vidéos HTML5. Vous pouvez <a href="assets/media/presentation.mp4">télécharger la vidéo</a>.</p>
</video>
```

#### 2. Intégration Audio Standard

```html
<audio controls preload="none">
    <source src="assets/media/podcast.opus" type="audio/ogg; codecs=opus">
    <source src="assets/media/podcast.mp3" type="audio/mpeg">
    <p>Votre navigateur ne supporte pas la lecture audio native. Vous pouvez <a href="assets/media/podcast.mp3">télécharger le fichier audio</a>.</p>
</audio>
```

### Best Practices & Common Mistakes
*   **Ne pas abuser de l'autoplay** : L'attribut `autoplay` est bloqué par défaut par la majorité des navigateurs si le média n'est pas également configuré avec l'attribut `muted`. De plus, lancer du son automatiquement à l'ouverture d'une page est une mauvaise pratique ergonomique majeure.
*   **Oublier l'attribut `playsinline`** : Sur les navigateurs mobiles (notamment iOS Safari), les vidéos sans l'attribut `playsinline` s'ouvrent automatiquement en mode plein écran natif lors de la lecture, ce qui casse l'expérience utilisateur et l'intégration dans la mise en page.
*   **Optimiser le préchargement (`preload`)** : Par défaut, évitez d'utiliser `preload="auto"` sur plusieurs vidéos au sein d'une même page, car le navigateur téléchargera des mégaoctets de données inutiles avant même que l'utilisateur ne clique sur lecture. Utilisez `preload="metadata"` pour ne charger que la durée et les dimensions de la vidéo.

### Accessibility Considerations
L'intégration de médias doit impérativement respecter les directives d'accessibilité du **W3C (WCAG)** :
*   Les vidéos contenant des dialogues doivent posséder des sous-titres via l'élément `<track>` [1].
*   Les vidéos purement visuelles ou contenant des informations complexes non verbalisées doivent proposer une piste d'audiodescription ou une transcription textuelle alternative complète sous le lecteur.

### References
*   [1] [MDN Web Docs - HTML video and audio guide](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_video_and_audio)
*   [2] [MDN Web Docs - Audio element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/audio)
