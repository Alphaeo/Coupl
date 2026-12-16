# Offres partenaires : mode d'emploi

Les offres s'affichent dans **Menu → Services → Offres**, et une au plus dans **Budget → Dépenses récurrentes**
quand elle correspond à une dépense récurrente du couple. Prérequis : avoir exécuté `supabase/008_offers.sql`.

## 1. Trouver des offres

Inscris-toi comme éditeur (« publisher ») sur une ou deux plateformes d'affiliation, puis postule aux programmes des annonceurs :

| Plateforme | Bon pour |
|---|---|
| Awin | énergie, télécoms, banques, voyages, grandes enseignes |
| Effiliation | assurance, énergie, services |
| Kwanko | télécoms, finance, abonnements |
| TimeOne | assurance, banque, crédit (souvent rémunéré au formulaire) |

Les annonceurs valident ton « support » : prépare la fiche Play Store ou une page de présentation de Coupl.
Une fois accepté, la plateforme te donne pour chaque offre un **lien suivi** (https://…), c'est lui qui compte la commission.

## 2. Ajouter une offre

Supabase → Table Editor → `offers` → Insert row :

| Colonne | Exemple | Rôle |
|---|---|---|
| `partner` | `Ekwateur` | nom affiché |
| `title` | `Électricité verte moins chère` | titre |
| `description` | `Comparez en 2 minutes, sans frais de résiliation.` | 1-2 phrases |
| `gain` | `jusqu'à 200 €/an` | en vert sur la carte (facultatif) |
| `url` | lien suivi de la plateforme | doit commencer par `https://` |
| `lang` | `fr` | vide = toutes les langues |
| `target_kind` | `energy` | type de dépense récurrente visé (voir ci-dessous) |
| `target_category` | `courses` | OU mot contenu dans le nom d'une catégorie de budget |
| `min_cents` | `8000` | pertinente à partir de 80 €/mois (0 = dès qu'il y en a) |
| `sort` | `10` | plus grand = plus haut |
| `ends_on` | `2027-03-31` | l'offre disparaît après (facultatif) |
| `active` | `true` | décocher pour la retirer |

Types possibles pour `target_kind` : `housing`, `energy`, `internet`, `phone`, `insurance`, `video`, `music`, `cloud`,
`sport`, `transport`, `credit`. Une offre sans `target_kind` ni `target_category` est montrée à tout le monde, après les offres ciblées.

Ou en SQL :

```sql
insert into offers (partner, title, description, gain, url, lang, target_kind, min_cents, sort)
values ('Nom du partenaire', 'Titre', 'Description courte.', 'jusqu''à 200 €/an',
        'https://lien-suivi-de-la-plateforme', 'fr', 'energy', 8000, 10);
```

## 3. Suivre les clics

```sql
select o.partner, o.title, count(c.id) as clics, count(distinct c.couple_id) as couples
from offers o left join offer_clicks c on c.offer_id = o.id group by o.id order by clics desc;
```

Les commissions (souscriptions validées) se suivent sur la plateforme d'affiliation.

## Règles à respecter

- Chaque offre affiche « Lien partenaire · Coupl peut être rémunéré » : ne pas le retirer (obligation de transparence).
- Pas d'offre de **crédit ou d'assurance présentée comme un conseil** : redirection simple vers le partenaire seulement
  (le conseil en crédit/assurance demande une immatriculation ORIAS).
- Ne publier que des offres réelles et à jour (renseigner `ends_on`).
