# HTML
## Form Validation

### Overview
La validation de formulaires consiste à s'assurer que les données saisies par l'utilisateur respectent les critères requis avant d'être transmises au serveur ou traitées par l'application [1]. L'HTML5 propose un mécanisme de validation natif appelé **Constraint Validation**, qui s'exécute entièrement côté client sans nécessiter de JavaScript complexe, tout en offrant une API pour des scénarios avancés [1] [2].

### Core Concepts & Terminology
*   **Validation Native (Constraint Validation)** : Processus automatique par lequel le navigateur évalue les données saisies par rapport aux attributs de contraintes définis dans l'HTML [1].
*   **API de Validation de Contrainte (Constraint Validation API)** : Ensemble de propriétés et de méthodes JavaScript permettant de personnaliser les messages d'erreur et de valider des logiques complexes [2].
*   **Message d'Erreur Personnalisé (`setCustomValidity`)** : Méthode permettant de définir une chaîne d'erreur personnalisée qui bloque la soumission du formulaire [2].

### Important Validation Attributes

| Attribut | Types d'Input Compatibles | Rôle Fonctionnel | Type de Violation Associé |
| :--- | :--- | :--- | :--- |
| `required` | Presque tous (sauf `hidden`, `range`, `button`) | Rend la saisie obligatoire pour soumettre le formulaire [1]. | `valueMissing` [2]. |
| `pattern` | `text`, `search`, `url`, `tel`, `email`, `password` | Exige que la saisie corresponde à une expression régulière JavaScript [1]. | `patternMismatch` [2]. |
| `min` / `max` | `number`, `range`, `date`, `time`, `datetime-local` | Définit les limites numériques ou temporelles minimales/maximales [1]. | `rangeUnderflow` / `rangeOverflow` [2]. |
| `minlength` / `maxlength` | `text`, `search`, `url`, `tel`, `email`, `password` | Limite le nombre de caractères autorisés [1]. | `tooShort` / `tooLong` [2]. |
| `step` | `number`, `range`, `date`, `time` | Définit l'incrément valide entre les valeurs [1]. | `stepMismatch` [2]. |

### Syntax & Code Examples

#### 1. Validation Native Déclarative (HTML Uniquement)

```html
<form action="/submit" method="POST">
    <div class="form-group">
        <label for="username">Nom d'utilisateur (3 à 15 caractères, lettres uniquement) :</label>
        <input type="text" id="username" name="username" required minlength="3" maxlength="15" pattern="^[a-zA-Z]+$" placeholder="Ex: Dupont">
    </div>
    
    <div class="form-group">
        <label for="age">Âge requis (18 ans minimum) :</label>
        <input type="number" id="age" name="age" required min="18" max="120">
    </div>

    <button type="submit">S'enregistrer</button>
</form>
```

#### 2. Validation Complexe Personnalisée via l'API JavaScript

```html
<form id="registration-form">
    <div class="form-group">
        <label for="password">Mot de passe :</label>
        <input type="password" id="password" required minlength="8">
    </div>
    <div class="form-group">
        <label for="password-confirm">Confirmer le mot de passe :</label>
        <input type="password" id="password-confirm" required>
    </div>
    <button type="submit">Valider</button>
</form>

<script>
const form = document.getElementById('registration-form');
const password = document.getElementById('password');
const confirmPassword = document.getElementById('password-confirm');

function validatePassword() {
    if (password.value !== confirmPassword.value) {
        // Bloque la soumission du formulaire et définit le message d'erreur
        confirmPassword.setCustomValidity('Les mots de passe ne correspondent pas.');
    } else {
        // Une chaîne vide indique que le champ est valide
        confirmPassword.setCustomValidity('');
    }
}

// Écoute les modifications sur les deux champs
password.addEventListener('change', validatePassword);
confirmPassword.addEventListener('input', validatePassword);

form.addEventListener('submit', function(event) {
    if (!form.checkValidity()) {
        event.preventDefault(); // Empêche la soumission si invalide
    }
});
</script>
```

### Best Practices & Common Mistakes
*   **Ne jamais se fier uniquement à la validation côté client** : C'est la règle d'or absolue de la sécurité web. La validation HTML5/JS est une aide à l'ergonomie utilisateur, mais elle peut être facilement contournée (désactivation de JavaScript, modification de l'HTML via les outils de développement, requêtes HTTP forgées à la main) [1]. **Validez toujours rigoureusement les données côté serveur.**
*   **Ne pas utiliser l'attribut `novalidate` sans raison** : Si vous construisez votre propre système de validation en JavaScript, vous pouvez ajouter l'attribut `novalidate` sur l'élément `<form>` pour empêcher le navigateur d'afficher ses bulles d'erreur par défaut, mais veillez à conserver l'accès à l'API de validation sémantique via JavaScript [2].
*   **Styliser correctement les états valides/invalides** : Utilisez les pseudo-classes CSS `:valid` et `:invalid` avec précaution. Par défaut, elles s'appliquent dès le chargement de la page, ce qui peut afficher des champs en rouge avant même que l'utilisateur n'ait commencé à saisir ses données. Appliquez plutôt ces styles après une tentative de soumission (en ajoutant une classe `.was-validated` au formulaire).

### References
*   [1] [MDN Web Docs - Client-side form validation](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation)
*   [2] [MDN Web Docs - Constraint Validation API](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation)
