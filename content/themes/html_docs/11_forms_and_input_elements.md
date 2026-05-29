# HTML
## Forms and Input Elements

### Overview
Les formulaires constituent le principal canal d'interaction bidirectionnelle entre l'utilisateur et une application web [1]. L'HTML propose un ensemble extrêmement riche de contrôles de saisie via l'élément `<input>` et ses nombreux types, permettant de capturer des données textuelles, numériques, temporelles ou des fichiers de manière structurée et sécurisée [1].

### Core Concepts & Terminology
*   **Le Formulaire (`<form>`)** : Le conteneur global qui définit comment et où envoyer les données saisies [1].
*   **Le Contrôle de Saisie (`<input>`)** : L'élément polyvalent dont le comportement dépend entièrement de la valeur de son attribut `type` [1].
*   **L'Étiquette (`<label>`)** : Un élément indispensable qui associe un texte descriptif à un contrôle de formulaire, améliorant l'ergonomie et l'accessibilité [1].
*   **Le Groupe de Champs (`<fieldset>`)** : Permet de regrouper logiquement plusieurs contrôles liés, accompagné d'une légende (`<legend>`) [1].

### Important Input Types

| Valeur de `type` | Rôle Fonctionnel | Clavier Virtuel (Mobile) | Validation Native |
| :--- | :--- | :--- | :--- |
| `text` | Saisie de texte libre sur une seule ligne [1]. | Standard [1]. | Aucune [1]. |
| `email` | Saisie d'une adresse e-mail valide [1]. | Avec touche `@` et `.com` [1]. | Vérifie la syntaxe `user@domain` [1]. |
| `tel` | Saisie d'un numéro de téléphone [1]. | Pavé numérique téléphonique [1]. | Aucune par défaut (utiliser `pattern`) [1]. |
| `number` | Saisie d'une valeur numérique [1]. | Pavé numérique simple [1]. | Vérifie les limites `min` et `max` [1]. |
| `date` | Sélection d'une date (jour/mois/année) [1]. | Calendrier natif de l'OS [1]. | Vérifie le format de date [1]. |
| `checkbox` | Case à cocher pour sélection multiple [1]. | Aucun | Aucune |
| `radio` | Bouton radio pour sélection unique dans un groupe [1]. | Aucun | Exige qu'une option soit cochée si `required` |
| `file` | Sélection et téléversement de fichiers locaux [1]. | Sélecteur de fichiers de l'OS [1]. | Filtre par types via `accept` [1]. |

### Syntax & Code Examples

```html
<!-- Exemple de formulaire complet, structuré et accessible pour la production -->
<form action="/api/v1/register" method="POST" enctype="multipart/form-data">
    <fieldset>
        <legend>Informations Personnelles</legend>
        
        <div class="form-group">
            <!-- Association explicite via l'attribut 'for' correspondant à l'id de l'input -->
            <label for="user-name">Nom complet :</label>
            <input type="text" id="user-name" name="name" autocomplete="name" required minlength="2" placeholder="Jean Dupont">
        </div>

        <div class="form-group">
            <label for="user-email">Adresse e-mail :</label>
            <input type="email" id="user-email" name="email" autocomplete="email" required placeholder="jean.dupont@example.com">
        </div>

        <div class="form-group">
            <label for="user-birthdate">Date de naissance :</label>
            <input type="date" id="user-birthdate" name="birthdate" min="1900-01-01" max="2026-05-29">
        </div>
    </fieldset>

    <fieldset>
        <legend>Préférences de Contact</legend>
        
        <div class="form-group">
            <p>Comment souhaitez-vous être contacté ?</p>
            <label>
                <input type="radio" name="contact-pref" value="email" checked> E-mail
            </label>
            <label>
                <input type="radio" name="contact-pref" value="phone"> Téléphone
            </label>
        </div>

        <div class="form-group">
            <label>
                <input type="checkbox" name="newsletter" value="1"> S'abonner à la newsletter mensuelle
            </label>
        </div>
    </fieldset>

    <div class="form-actions">
        <button type="submit">Créer mon compte</button>
    </div>
</form>
```

### Best Practices & Common Mistakes
*   **Toujours associer un `<label>` à chaque `<input>`** : L'association se fait de manière explicite à l'aide de l'attribut `for` du label pointant vers l'attribut `id` de l'input [1]. Ne vous contentez pas d'écrire du texte nu à côté de l'input.
*   **Ne pas abuser du `placeholder`** : Le texte d'aide temporaire (*placeholder*) ne doit jamais remplacer un `<label>`. Il disparaît dès que l'utilisateur commence à saisir du texte, ce qui nuit gravement à l'ergonomie (perte de contexte) et à l'accessibilité (contraste souvent trop faible).
*   **Configurer le bon attribut `autocomplete`** : Indiquer au navigateur le type de données attendu (ex. `autocomplete="email"`, `autocomplete="current-password"`) permet de faciliter grandement la saisie automatique par l'utilisateur ou par son gestionnaire de mots de passe.

### Accessibility Considerations
*   **Cibles tactiles** : Associer un `<label>` à un `<input>` (notamment les cases à cocher ou boutons radio) agrandit considérablement la zone cliquable, ce qui est indispensable pour les utilisateurs sur écrans tactiles ou ayant des difficultés motrices.
*   **Lecteurs d'écran** : Lorsqu'un champ reçoit le focus, le lecteur d'écran lit le contenu du `<label>` associé. Sans label explicite, le logiciel se contente d'annoncer "Champ de saisie vide", rendant le formulaire impossible à remplir de manière autonome.

### References
*   [1] [MDN Web Docs - HTML input element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input)
*   [2] [MDN Web Docs - Web forms guide](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms)
