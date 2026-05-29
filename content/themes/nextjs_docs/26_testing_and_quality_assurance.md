# Next.js
## Testing and Quality Assurance

### Overview
Garantir la qualité et la robustesse d'une application Next.js hybride nécessite une stratégie de test multi-facettes [1]. En combinant des tests unitaires rapides pour la logique métier pure, des tests d'intégration pour valider le rendu des composants (serveur et client), et des tests de bout en bout (E2E) pour simuler des scénarios d'utilisation réels dans un navigateur, Next.js s'intègre parfaitement avec les meilleurs outils de test de l'industrie [1].

### Core Concepts
Une stratégie de test complète pour Next.js s'appuie sur trois piliers [1] :
* **Tests Unitaires (Unit Tests)** : Utilisés pour tester des fonctions isolées, des utilitaires ou des hooks personnalisés sans rendu visuel. Les outils de référence sont **Jest** ou **Vitest** [1].
* **Tests de Composants (Integration Tests)** : Permettent de valider le rendu visuel et le comportement des composants React. L'outil standard est **React Testing Library** [1]. Notez que tester des Server Components asynchrones nécessite des configurations spécifiques dans vos environnements de test pour gérer les promesses.
* **Tests de Bout en Bout (E2E - End-to-End)** : Simulent des parcours utilisateurs complets en lançant l'application réelle dans un navigateur automatisé. C'est la méthode la plus robuste pour valider l'intégration complète de vos Server Components, Client Components, formulaires et bases de données. Les outils recommandés sont **Playwright** ou **Cypress** [1].

| Type de Test | Outils Recommandés | Cible Principale | Vitesse d'Exécution | Niveau de Confiance |
| :--- | :--- | :--- | :--- | :--- |
| **Unitaire** | Vitest / Jest [1] | Fonctions pures, utilitaires, hooks. | Ultra-rapide | Moyen |
| **Composant** | React Testing Library [1] | Rendu des composants, événements client. | Rapide | Élevé (pour l'UI) |
| **E2E** | Playwright / Cypress [1] | Parcours complets, intégration DB, formulaires. | Lente | Maximal (Production) |

### Terminology
* **E2E (End-to-End) Testing** : Méthodologie consistant à tester l'application dans son ensemble, du frontend jusqu'à la base de données, en simulant des actions utilisateur réelles dans un navigateur.
* **Mocking (Simulation)** : Technique consistant à remplacer une dépendance réelle (comme un appel de base de données ou une API externe) par une version factice contrôlée pour isoler le code testé.
* **Vitest** : Un framework de test unitaire moderne et ultra-rapide basé sur Vite, de plus en plus privilégié par rapport à Jest dans l'écosystème Next.js.

### Common Workflows & Real-World Examples

#### Exemple de Test E2E avec Playwright
Playwright est l'outil recommandé pour tester les applications Next.js modernes car il supporte nativement le parallélisme et la capture visuelle [1].

D'abord, installez Playwright dans votre projet :
```bash
npm init playwright@latest
```

Créez ensuite un fichier de test pour valider la navigation et la soumission d'un formulaire :
```typescript
// tests/navigation.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Navigation et Authentification', () => {
  test('devrait naviguer vers la page de connexion et se connecter', async ({ page }) => {
    // 1. Visiter la page d'accueil de l'application locale
    await page.goto('http://localhost:3000/')

    // 2. Vérifier la présence du titre principal
    await expect(page.locator('h1')).toContainText('Bienvenue')

    // 3. Cliquer sur le lien de connexion
    await page.click('text=Se connecter')

    // 4. Vérifier que l'URL a changé vers /login
    await expect(page).toHaveURL('http://localhost:3000/login')

    // 5. Remplir le formulaire de connexion
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[type="password"]', 'motdepasse123')

    // 6. Soumettre le formulaire
    await page.click('button[type="submit"]')

    // 7. Vérifier la redirection vers le dashboard sécurisé
    await expect(page).toHaveURL('http://localhost:3000/dashboard')
    await expect(page.locator('h2')).toContainText('Votre Espace')
  })
})
```

### References
* [1] [Next.js Official Documentation - Testing](https://nextjs.org/docs/app/building-your-application/testing)
