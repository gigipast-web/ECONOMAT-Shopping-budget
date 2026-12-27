import { SubscriptionPlan } from '../types';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Formule Découverte',
    badge: 'Gratuit',
    monthlyPrice: 0,
    annualPrice: 0,
    tagline: 'L’essentiel pour débuter ses économies',
    description: 'Accédez au comparateur de base pour 2 recettes et suivez vos dépenses de cuisine.',
    features: [
      'Comparateur 5 enseignes (Lidl, E.Leclerc, Aldi, Intermarché, Carrefour)',
      'Jusqu’à 2 recettes simultanées dans le panier',
      'Calculateur du coût énergétique de cuisson',
      'Gestion de placard basique (jusqu’à 15 articles)',
      'Mises à jour des cotations Drive standards',
    ],
    maxSavedRecipes: 10,
    maxBasketComparisonRecipes: 2,
    unlimitedAiPlanner: false,
    driveCartExport: false,
    multiStoreWazeRouting: false,
    antiWasteAlerts: false,
    familyProfilesCount: 1,
  },
  {
    id: 'club_premium',
    name: 'Économat Club Premium',
    badge: 'Le plus populaire ⭐',
    highlighted: true,
    monthlyPrice: 4.99,
    annualPrice: 39,
    tagline: 'Rentabilisé dès votre 1er plein de courses !',
    description: 'La solution complète pour traquer les prix au kilo, mutualiser ses ingrédients et générer des menus sans gaspiller.',
    features: [
      'Paniers multi-recettes illimités (comparer toute la semaine)',
      'Générateur IA « Fais-moi manger pour mon budget » sans limite',
      'Algorithme Waze du panier (optimisation des détours kilométriques)',
      'Détecteur automatique de formats familiaux & promos Drive',
      'Export direct des paniers vers les Drives (Leclerc Drive, Carrefour...)',
      'Module anti-gaspillage intelligent avec déduction automatique du placard',
      'Badge Membre Club & support prioritaire 7j/7',
    ],
    maxSavedRecipes: 999,
    maxBasketComparisonRecipes: 99,
    unlimitedAiPlanner: true,
    driveCartExport: true,
    multiStoreWazeRouting: true,
    antiWasteAlerts: true,
    familyProfilesCount: 2,
  },
  {
    id: 'club_family',
    name: 'Club Famille & Batch Cooking',
    badge: 'Idéal foyers 3+ personnes',
    monthlyPrice: 7.99,
    annualPrice: 59,
    tagline: 'Idéal pour cuisiner en grande quantité et stocker malin',
    description: 'Pensé pour les familles et amateurs de batch cooking voulant diviser par deux la charge mentale et le budget courses.',
    features: [
      'Tout le forfait Club Premium inclus',
      'Gestion multi-profils du foyer (jusqu’à 6 personnes)',
      'Calculateur spécial Batch Cooking & fiches de congélation',
      'Synchronisation multi-appareils du placard familial en temps réel',
      'Export Excel / PDF des feuilles de route pour les courses',
      'Ligne directe WhatsApp avec notre expert nutrition & budget',
    ],
    maxSavedRecipes: 999,
    maxBasketComparisonRecipes: 99,
    unlimitedAiPlanner: true,
    driveCartExport: true,
    multiStoreWazeRouting: true,
    antiWasteAlerts: true,
    familyProfilesCount: 6,
  },
];

export const CLUB_TESTIMONIALS = [
  {
    name: 'Sophie & Marc',
    role: 'Famille de 4 personnes (Rennes)',
    savings: '82 € économisés par mois',
    quote: 'En comparant notre panier de la semaine entre Lidl et Leclerc grâce au Club, on a réduit notre ticket sans rien changer à ce qu’on mange.',
  },
  {
    name: 'Thomas V.',
    role: 'Étudiant & Cuisinier du dimanche (Lyon)',
    savings: '35 € économisés dès le premier mois',
    quote: 'L’abonnement à 3,25 €/mois est remboursé dès mon premier passage au drive en évitant les surcoûts d’emballages.',
  },
  {
    name: 'Amina B.',
    role: 'Adepte du Batch Cooking (Lille)',
    savings: '110 € d’économies / mois',
    quote: 'Le générateur anti-gaspillage qui réutilise le placard et optimise la cuisson au four est une pépite.',
  },
];

export const CLUB_FAQS = [
  {
    question: 'Puis-je tester l’abonnement gratuitement ?',
    answer: 'Oui ! Tous nos abonnements Club bénéficient d’une période d’essai de 14 jours satisfait ou remboursé. Si vous changez d’avis, un simple clic suffit pour annuler sans aucun frais.',
  },
  {
    question: 'Comment l’abonnement est-il rentabilisé ?',
    answer: 'En moyenne, un foyer français économise entre 45 € et 120 € par mois grâce à l’arbitrage au kilo, la mutualisation des ingrédients et la sélection automatique de l’enseigne la moins chère.',
  },
  {
    question: 'Puis-je résilier à tout moment ?',
    answer: 'Absolument. Nos abonnements sont 100% sans engagement. Vous pouvez désactiver le renouvellement automatique d’un simple clic depuis votre espace profil.',
  },
  {
    question: 'Les prix des 5 magasins sont-ils réels ?',
    answer: 'Oui, nous agrégeons quotidiennement les prix des Drives (Leclerc, Lidl, Aldi, Carrefour, Intermarché) et de la base collaborative Open Prices pour votre code postal.',
  },
];
