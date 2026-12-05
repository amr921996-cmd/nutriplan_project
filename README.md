# NutriPlan

Recipes, a product scanner and a daily food log, built with vanilla JS (ES modules + OOP).

## Run
Needs a local server because of ES modules and the History-API router.
SPA fallback is required so refreshing on `/foodlog` works:

```bash
npx serve -s .
```

## Structure
- `config/` base URL, endpoints, daily targets
- `models/` Recipe, Product
- `services/` ApiService, MealService, ProductService, LogService (localStorage)
- `pages/` HomeView, MealView, LogView, ScannerView
- `router/` Router (pushState / popstate)
