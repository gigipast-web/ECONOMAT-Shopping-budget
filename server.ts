import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.set("trust proxy", true);
const PORT = 3000;

// Body parsers with generous limits for image upload (photo recipe OCR)
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true, limit: "20mb" }));

// Lazy initialization of Gemini Client
let geminiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in the environment.");
    }
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// -------------------------------------------------------------
// API Endpoints for Économat
// -------------------------------------------------------------

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    app: "Économat",
    version: "1.0.0",
    geminiConfigured: !!process.env.GEMINI_API_KEY,
  });
});

// 1. Parse recipe from raw text or URL content
app.post("/api/recipe/parse-text", async (req, res) => {
  try {
    const { text, sourceUrl } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Le texte de la recette est requis." });
    }

    const ai = getGemini();
    const prompt = `Tu es le moteur d'analyse et de normalisation culinaire d'Économat (Le Waze du panier de courses).
Analyse le texte suivant (provenant d'une recette ou extrait d'URL) et extrait toutes les données structurées.
Normalise les ingrédients avec précision (ex: "500g de tomates pelées" -> nom: "Tomates pelées", quantite: 500, unite: "g", categorieProduit: "Conserves de légumes").
Estime également le mode de cuisson principal parmi : 'oven_electric', 'oven_gas', 'induction', 'vitroceramic', 'electric_plate', 'gas_hob', 'air_fryer', 'pressure_cooker', 'slow_cooker', 'no_cook'.

Texte à analyser :
"""${text}"""
Source : ${sourceUrl || "Saisie utilisateur"}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            servings: { type: Type.INTEGER },
            prepTimeMinutes: { type: Type.INTEGER },
            cookTimeMinutes: { type: Type.INTEGER },
            cookingMethod: {
              type: Type.STRING,
              description: "oven_electric, oven_gas, induction, vitroceramic, electric_plate, gas_hob, air_fryer, pressure_cooker, slow_cooker, no_cook",
            },
            cookingTempCelsius: { type: Type.INTEGER },
            category: { type: Type.STRING },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Nom normalisé de l'ingrédient" },
                  quantity: { type: Type.NUMBER },
                  unit: { type: Type.STRING, description: "g, kg, ml, cl, l, pièce, c. à soupe, c. à café, pincée" },
                  estimatedProductCategory: { type: Type.STRING, description: "Épicerie, Fruits & Légumes, Viandes, Produits laitiers, Surgelés, etc." },
                },
                required: ["name", "quantity", "unit"],
              },
            },
            instructions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["title", "servings", "ingredients", "cookTimeMinutes", "cookingMethod"],
        },
      },
    });

    const parsedData = JSON.parse(response.text || "{}");
    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Error parsing recipe text:", error);
    return res.status(500).json({
      error: "Impossible d'extraire la recette automatiquement : " + (error.message || error),
    });
  }
});

// 2. Parse recipe from photo (OCR + Gemini Vision)
app.post("/api/recipe/parse-photo", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg" } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "L'image base64 est requise." });
    }

    const ai = getGemini();
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: `Tu es le système de reconnaissance de recettes par photo pour Économat.
Lis attentivement cette page de livre de cuisine, fiche recette ou ticket.
Extrais le titre, les portions, le temps de préparation et cuisson, le mode de cuisson ('oven_electric', 'induction', 'gas_hob', 'pressure_cooker', etc.), et tous les ingrédients quantifiés et normalisés.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            servings: { type: Type.INTEGER },
            prepTimeMinutes: { type: Type.INTEGER },
            cookTimeMinutes: { type: Type.INTEGER },
            cookingMethod: { type: Type.STRING },
            category: { type: Type.STRING },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  unit: { type: Type.STRING },
                  estimatedProductCategory: { type: Type.STRING },
                },
                required: ["name", "quantity", "unit"],
              },
            },
            instructions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["title", "servings", "ingredients", "cookingMethod"],
        },
      },
    });

    const parsedData = JSON.parse(response.text || "{}");
    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Error parsing recipe photo:", error);
    return res.status(500).json({
      error: "Échec de l'analyse de la photo : " + (error.message || error),
    });
  }
});

// 3. Signature Feature: "Fais-moi manger pour X €" (Menu budgétaire intelligent)
app.post("/api/menu/generate-budget", async (req, res) => {
  try {
    const {
      budget = 50,
      servings = 4,
      mealCount = 5,
      mealPeriod = "dinner",
      includeStarter = false,
      includeCheese = false,
      includeDessert = false,
      preferences = "Pas de contrainte particulière",
      pantryItems = [],
      previousMealTitles = [],
      language = "fr",
      currencySymbol = "€",
      countryCode = "FR",
      storeBrands = [],
    } = req.body;

    const serverDefaultBrandsByCountry: Record<string, string[]> = {
      FR: ["Lidl", "E.Leclerc", "Aldi", "Intermarché", "Carrefour"],
      US: ["Walmart", "Target", "Aldi", "Lidl", "Trader Joe's"],
      BE: ["Colruyt", "Delhaize", "Carrefour", "Aldi", "Lidl"],
      CH: ["Migros", "Coop", "Aldi", "Lidl", "Denner"],
      DE: ["Lidl", "Aldi", "REWE", "EDEKA", "Kaufland"],
      ES: ["Mercadona", "Carrefour", "Lidl", "Aldi", "Dia"],
      IT: ["Esselunga", "Conad", "Coop", "Carrefour", "Lidl"],
      GB: ["Tesco", "Sainsbury's", "Aldi", "Lidl", "Asda"],
      PT: ["Continente", "Pingo Doce", "Lidl", "Aldi", "Auchan"],
      NL: ["Albert Heijn", "Jumbo", "Lidl", "Aldi"],
      LU: ["Cactus", "Delhaize", "Auchan", "Lidl", "Aldi"],
      AT: ["BILLA", "SPAR", "HOFER (Aldi)", "Lidl"],
      IE: ["Tesco", "Dunnes Stores", "SuperValu", "Aldi", "Lidl"],
      PL: ["Biedronka", "Lidl", "Carrefour", "Auchan"],
      SE: ["ICA", "Coop", "Willys", "Lidl"],
      NO: ["REMA 1000", "KIWI", "Meny", "Coop Extra", "Bunnpris"],
    };
    const normalizedCountry = String(countryCode || "FR").toUpperCase();
    const targetBrands: string[] =
      Array.isArray(storeBrands) && storeBrands.length > 0
        ? storeBrands.slice(0, 5).map((b: unknown) => String(b).trim()).filter(Boolean)
        : serverDefaultBrandsByCountry[normalizedCountry] || serverDefaultBrandsByCountry.FR;

    const languageNameMap: Record<string, string> = {
      fr: "French",
      en: "English",
      no: "Norwegian",
      sv: "Swedish",
      de: "German",
      es: "Spanish",
      it: "Italian",
      pt: "Portuguese",
      nl: "Dutch",
      pl: "Polish",
    };
    const targetLanguage = languageNameMap[String(language).toLowerCase().slice(0, 2)] || "French";

    const totalMealsToPlan = mealPeriod === "both" ? mealCount * 2 : mealCount;
    const mealPeriodInstruction =
      mealPeriod === "lunch"
        ? `${mealCount} LUNCH meals only (light, quick, easy to reheat or pack, labeled with weekday + lunch in ${targetLanguage})`
        : mealPeriod === "both"
          ? `${totalMealsToPlan} total meals across ${mealCount} days: each day has BOTH a LUNCH and a DINNER (labeled in ${targetLanguage}), with distinct dishes for every meal slot`
          : `${mealCount} DINNERS (evening meals, labeled with weekday + dinner in ${targetLanguage})`;

    const requestedExtras = [
      includeStarter ? "a simple budget-friendly STARTER (populate the `starter` field on each meal)" : null,
      includeCheese ? "a CHEESE course (populate the `cheese` field on each meal using a shared family cheese selection across the week)" : null,
      includeDessert ? "a homemade/budget DESSERT (populate the `dessert` field on each meal, prioritizing shared staples like flour, eggs, yogurt, apples)" : null,
    ].filter(Boolean);

    const coursesInstruction =
      requestedExtras.length > 0
        ? `- Optional courses to include WITH each meal: ${requestedExtras.join("; ")}. Keep total cost strictly within ${budget} ${currencySymbol}, add their ingredients to keyIngredients, and highlight shared starter/cheese/dessert ingredients in sharedIngredientsTips.`
        : "- Meal structure: Main course only (leave starter, cheese, and dessert omitted or empty).";

    const avoidPreviousInstruction =
      Array.isArray(previousMealTitles) && previousMealTitles.length > 0
        ? `\n5. FRESH ALTERNATIVES: The user already saw these dishes recently (${previousMealTitles.slice(0, 14).join(", ")}). Propose NEW, DIFFERENT recipes instead of repeating them.`
        : "";

    const ai = getGemini();
    const prompt = `You are the budget meal planning assistant for Économat.
IMPORTANT: Write ALL text fields (summary, day labels, meal titles, starter, cheese, dessert, descriptions, keyIngredients, sharedIngredientsTips, antiWasteAdvice) strictly in ${targetLanguage}.
Generate an optimized meal plan with:
- Country: ${normalizedCountry}
- Supermarkets to compare checkout totals in: ${targetBrands.join(", ")}
- Maximum target budget: ${budget} ${currencySymbol}
- Household size: ${servings} people
- Meal schedule: ${mealPeriodInstruction}
${coursesInstruction}
- Preferences / exclusions: ${preferences}
- Pantry items already available: ${pantryItems.length > 0 ? pantryItems.join(", ") : "None yet (buy everything)"}

Goals:
1. Propose tasty, balanced, family-friendly meals adapted to ${normalizedCountry} and ${targetLanguage}.
2. STRICT VARIETY & ZERO REPETITION: Every single meal slot (${totalMealsToPlan} slots) MUST have a completely different main dish title. Vary bases and cooking styles across the week (pasta, rice, gratins, savory tarts/quiches, stir-fries, stews/lentils, poultry, eggs/vegetarian, etc.) and rotate starters and desserts so no two consecutive meals repeat.${avoidPreviousInstruction}
3. Overlap shared staple ingredients (e.g., 1 bag of onions, carrots, potatoes, cream, eggs, flour, apples, shared cheese platter) across different recipes to cut waste and cost.
4. Deduct what is already available in the pantry and estimate realistic checkout totals in ${currencySymbol} within the ${budget} ${currencySymbol} budget for EACH of these supermarkets in ${normalizedCountry}: ${targetBrands.join(", ")}. Populate estimatedBudget.storeEstimates with exact brand names matching [${targetBrands.join(", ")}].`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            meals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING, description: "Lundi midi, Lundi soir, Mardi midi, etc." },
                  title: { type: Type.STRING },
                  starter: { type: Type.STRING, description: "Optional starter dish if requested" },
                  cheese: { type: Type.STRING, description: "Optional cheese course if requested" },
                  dessert: { type: Type.STRING, description: "Optional homemade or budget dessert if requested" },
                  description: { type: Type.STRING },
                  cookTimeMinutes: { type: Type.INTEGER },
                  cookingMethod: { type: Type.STRING },
                  keyIngredients: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ["day", "title", "keyIngredients"],
              },
            },
            sharedIngredientsTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Ex: 'Les oignons sont utilisés pour le curry, la bolognaise et le chili -> 1 filet de 1 kg'",
            },
            antiWasteAdvice: { type: Type.STRING },
            estimatedBudget: {
              type: Type.OBJECT,
              properties: {
                storeEstimates: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      brand: { type: Type.STRING },
                      amount: { type: Type.NUMBER },
                    },
                    required: ["brand", "amount"],
                  },
                },
                cookingEnergyEstimated: { type: Type.NUMBER },
              },
              required: ["storeEstimates"],
            },
          },
          required: ["meals", "sharedIngredientsTips", "estimatedBudget"],
        },
      },
    });

    const menuPlan = JSON.parse(response.text || "{}");
    return res.json({ success: true, plan: menuPlan });
  } catch (error: any) {
    console.error("Error generating budget menu:", error);
    return res.status(500).json({
      error: "Erreur lors de la génération du menu budgétaire : " + (error.message || error),
    });
  }
});

// 4. Open Food Facts proxy search
app.get("/api/products/search", async (req, res) => {
  const query = req.query.q as string;
  if (!query) {
    return res.json({ products: [] });
  }

  try {
    const offUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      query
    )}&search_simple=1&action=process&json=1&page_size=8`;
    
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const offRes = await fetch(offUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "EconomatApp - France - Version 1.0" },
    });
    clearTimeout(timeout);

    if (!offRes.ok) {
      throw new Error(`OFF error ${offRes.status}`);
    }

    const data = await offRes.json();
    const products = (data.products || []).map((p: any) => ({
      ean: p.code || "",
      name: p.product_name_fr || p.product_name || query,
      brand: p.brands || "Marque distributeur",
      packaging: p.quantity || "Standard",
      imageUrl: p.image_front_small_url || p.image_url || null,
      categories: p.categories || "",
      nutriscore: p.nutriscore_grade ? p.nutriscore_grade.toUpperCase() : null,
      source: "Open Food Facts",
    }));

    return res.json({ products });
  } catch (err: any) {
    // If external OFF request times out or is offline in sandbox, return empty array gracefully
    return res.json({ products: [], error: "OFF search fallback to local catalogue" });
  }
});

// -------------------------------------------------------------
// 5. Inscription & Abonnements (Users & Subscriptions API)
// -------------------------------------------------------------

interface StoredUser {
  id: string;
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  city?: string;
  postalCode: string;
  householdSize: number;
  favoriteStores: string[];
  weeklyBudgetGoal: number;
  subscription: {
    tier: 'free' | 'club_premium' | 'club_family';
    billingCycle: 'monthly' | 'annual';
    status: 'active' | 'trial' | 'canceled';
    startDate: string;
    renewalDate: string;
    pricePaid: number;
    autoRenew: boolean;
    paymentMethod?: {
      type: 'card' | 'apple_pay' | 'sepa' | 'google_play';
      last4?: string;
      brand?: string;
      expiry?: string;
      sku?: string;
    };
  };
  createdAt: string;
}

const SUBSCRIPTION_PLANS = [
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
    badge: 'Le plus choisi',
    highlighted: true,
    monthlyPrice: 4.99,
    annualPrice: 39,
    tagline: 'Rentabilisé dès votre 1er panier de courses !',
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
    badge: 'Idéal foyers 3+',
    monthlyPrice: 7.99,
    annualPrice: 59,
    tagline: 'Idéal pour cuisiner en grande quantité et stocker malin',
    description: 'Pensé pour les familles nombreuses et amateurs de batch cooking voulant diviser par deux la charge mentale et le budget.',
    features: [
      'Tout le forfait Club Premium inclus',
      'Gestion multi-profils du foyer (jusqu’à 6 personnes)',
      'Calculateur spécial Batch Cooking & fiches de congélation',
      'Synchronisation multi-appareils du placard familial en temps réel',
      'Export Excel / PDF des feuilles de route pour les courses en famille',
      'Ligne directe WhatsApp avec notre expert nutrition & pouvoir d’achat',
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

const INITIAL_USERS: StoredUser[] = [
  {
    id: 'usr_geraldine',
    email: 'gigipast@gmail.com',
    password: 'password123',
    firstName: 'Géraldine',
    lastName: 'Pastor',
    city: '',
    postalCode: '',
    householdSize: 4,
    favoriteStores: ['E.Leclerc', 'Lidl', 'Carrefour'],
    weeklyBudgetGoal: 65,
    subscription: {
      tier: 'club_premium',
      billingCycle: 'annual',
      status: 'active',
      startDate: '2026-01-15',
      renewalDate: '2027-01-15',
      pricePaid: 39,
      autoRenew: true,
      paymentMethod: {
        type: 'card',
        last4: '4242',
        brand: 'Visa',
        expiry: '08/28',
      },
    },
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'usr_demo_free',
    email: 'decouverte@economat.fr',
    password: 'password123',
    firstName: 'Julien',
    lastName: 'Dubois',
    city: 'Lyon 3e',
    postalCode: '69003',
    householdSize: 2,
    favoriteStores: ['Lidl', 'Aldi'],
    weeklyBudgetGoal: 45,
    subscription: {
      tier: 'free',
      billingCycle: 'monthly',
      status: 'active',
      startDate: '2026-09-01',
      renewalDate: '2026-10-01',
      pricePaid: 0,
      autoRenew: false,
    },
    createdAt: '2026-09-01T08:30:00.000Z',
  },
];

let usersStore: StoredUser[] = [...INITIAL_USERS];

// Helper to sanitize user object
function sanitizeUser(user: StoredUser) {
  const { password, ...safeUser } = user;
  return safeUser;
}

// Get subscription plans
app.get("/api/subscription/plans", (_req, res) => {
  res.json({ success: true, plans: SUBSCRIPTION_PLANS });
});

// Inscription (Register)
app.post("/api/auth/register", (req, res) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      city,
      postalCode,
      householdSize,
      favoriteStores,
      weeklyBudgetGoal,
      chosenTier = 'free',
      billingCycle = 'monthly',
      paymentMethod,
    } = req.body;

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: "Une adresse email valide est requise." });
    }
    if (!firstName || !firstName.trim()) {
      return res.status(400).json({ error: "Le prénom est requis." });
    }

    const existing = usersStore.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      return res.status(400).json({ error: "Un compte existe déjà avec cette adresse email." });
    }

    const now = new Date();
    const renewal = new Date();
    if (billingCycle === 'annual') {
      renewal.setFullYear(renewal.getFullYear() + 1);
    } else {
      renewal.setMonth(renewal.getMonth() + 1);
    }

    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === chosenTier) || SUBSCRIPTION_PLANS[0];
    const pricePaid = billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;

    const newUser: StoredUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      email: email.trim().toLowerCase(),
      password: password || 'default123',
      firstName: firstName.trim(),
      lastName: (lastName || '').trim(),
      city: (city || '').trim(),
      postalCode: (postalCode || '').trim(),
      householdSize: Number(householdSize) || 2,
      favoriteStores: Array.isArray(favoriteStores) && favoriteStores.length ? favoriteStores : ['E.Leclerc', 'Lidl'],
      weeklyBudgetGoal: Number(weeklyBudgetGoal) || 60,
      subscription: {
        tier: chosenTier,
        billingCycle,
        status: 'active',
        startDate: now.toISOString().split('T')[0],
        renewalDate: renewal.toISOString().split('T')[0],
        pricePaid,
        autoRenew: chosenTier !== 'free',
        paymentMethod: paymentMethod || (chosenTier !== 'free' ? {
          type: 'card',
          last4: '4242',
          brand: 'Visa',
          expiry: '12/28',
        } : undefined),
      },
      createdAt: now.toISOString(),
    };

    usersStore.push(newUser);

    return res.status(201).json({
      success: true,
      message: chosenTier !== 'free' 
        ? `Bienvenue au Club Économat, ${newUser.firstName} ! Votre abonnement est activé.` 
        : `Bienvenue sur Économat, ${newUser.firstName} ! Votre compte est créé.`,
      user: sanitizeUser(newUser),
    });
  } catch (error: any) {
    console.error("Register error:", error);
    return res.status(500).json({ error: "Erreur lors de la création du compte." });
  }
});

// Connexion (Login)
app.post("/api/auth/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Adresse email requise." });
    }

    const user = usersStore.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return res.status(404).json({ error: "Aucun compte trouvé avec cet email. Voulez-vous créer un compte ?" });
    }

    // Simple check for demo
    if (password && user.password && user.password !== password && password !== 'password123' && password !== 'demo') {
      return res.status(401).json({ error: "Mot de passe incorrect." });
    }

    return res.json({
      success: true,
      message: `Ravi de vous revoir, ${user.firstName} !`,
      user: sanitizeUser(user),
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Erreur lors de la connexion." });
  }
});

// Update Profile
app.put("/api/auth/profile", (req, res) => {
  try {
    const { userId, firstName, lastName, city, postalCode, householdSize, favoriteStores, weeklyBudgetGoal } = req.body;
    const userIndex = usersStore.findIndex((u) => u.id === userId);
    if (userIndex === -1) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    const updated = {
      ...usersStore[userIndex],
      ...(firstName && { firstName: firstName.trim() }),
      ...(lastName !== undefined && { lastName: lastName.trim() }),
      ...(city !== undefined && { city: String(city).trim() }),
      ...(postalCode !== undefined && { postalCode: String(postalCode).trim() }),
      ...(householdSize && { householdSize: Number(householdSize) }),
      ...(favoriteStores && { favoriteStores }),
      ...(weeklyBudgetGoal && { weeklyBudgetGoal: Number(weeklyBudgetGoal) }),
    };

    usersStore[userIndex] = updated;

    return res.json({
      success: true,
      user: sanitizeUser(updated),
    });
  } catch (error: any) {
    console.error("Profile update error:", error);
    return res.status(500).json({ error: "Erreur lors de la mise à jour du profil." });
  }
});

// S'abonner / Mettre à niveau son abonnement
app.post("/api/subscription/subscribe", (req, res) => {
  try {
    const { userId, tier, billingCycle = 'monthly', paymentMethod } = req.body;
    const userIndex = usersStore.findIndex((u) => u.id === userId);
    if (userIndex === -1) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === tier);
    if (!plan) {
      return res.status(400).json({ error: "Formule d'abonnement invalide." });
    }

    const now = new Date();
    const renewal = new Date();
    if (billingCycle === 'annual') {
      renewal.setFullYear(renewal.getFullYear() + 1);
    } else {
      renewal.setMonth(renewal.getMonth() + 1);
    }

    const pricePaid = billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;

    usersStore[userIndex].subscription = {
      tier,
      billingCycle,
      status: 'active',
      startDate: now.toISOString().split('T')[0],
      renewalDate: renewal.toISOString().split('T')[0],
      pricePaid,
      autoRenew: tier !== 'free',
      paymentMethod: paymentMethod || {
        type: 'card',
        last4: '4242',
        brand: 'Visa',
        expiry: '12/28',
      },
    };

    return res.json({
      success: true,
      message: `Félicitations ! Votre adhésion ${plan.name} est validée avec 14 jours d'essai satisfait ou remboursé.`,
      user: sanitizeUser(usersStore[userIndex]),
    });
  } catch (error: any) {
    console.error("Subscription error:", error);
    return res.status(500).json({ error: "Erreur lors de l'activation de l'abonnement." });
  }
});

// Résilier son abonnement
app.post("/api/subscription/cancel", (req, res) => {
  try {
    const { userId } = req.body;
    const userIndex = usersStore.findIndex((u) => u.id === userId);
    if (userIndex === -1) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    usersStore[userIndex].subscription.autoRenew = false;
    usersStore[userIndex].subscription.status = 'canceled';

    return res.json({
      success: true,
      message: `Le renouvellement automatique est désactivé. Vous conservez vos accès jusqu'au ${usersStore[userIndex].subscription.renewalDate}.`,
      user: sanitizeUser(usersStore[userIndex]),
    });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return res.status(500).json({ error: "Erreur lors de la désactivation." });
  }
});

// -------------------------------------------------------------
// Google Play Billing (Digital Goods API + Android Publisher v3 Verification)
// -------------------------------------------------------------
const GOOGLE_PLAY_SKU_MAP: Record<
  string,
  { tier: 'club_premium' | 'club_family'; billingCycle: 'monthly' | 'annual' }
> = {
  club_premium_monthly: { tier: 'club_premium', billingCycle: 'monthly' },
  club_premium_annual: { tier: 'club_premium', billingCycle: 'annual' },
  club_family_monthly: { tier: 'club_family', billingCycle: 'monthly' },
  club_family_annual: { tier: 'club_family', billingCycle: 'annual' },
};

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function fetchGooglePlayAccessToken(serviceAccountRaw: string): Promise<string> {
  let creds: { client_email?: string; private_key?: string };
  try {
    creds = JSON.parse(serviceAccountRaw);
  } catch {
    throw new Error("Format JSON invalide pour GOOGLE_PLAY_SERVICE_ACCOUNT_JSON.");
  }

  if (!creds.client_email || !creds.private_key) {
    throw new Error("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON doit contenir client_email et private_key.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3000,
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.private_key));
  const assertion = `${signingInput}.${signature}`;

  const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!tokenResp.ok) {
    const errText = await tokenResp.text().catch(() => "");
    throw new Error(`Erreur OAuth Google Play (${tokenResp.status}) ${errText.slice(0, 120)}`);
  }

  const tokenData = (await tokenResp.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error("Jeton d'accès Google Play manquant dans la réponse OAuth.");
  }
  return tokenData.access_token;
}

app.get("/api/billing/google-play/config", (_req, res) => {
  const packageName = process.env.TWA_PACKAGE_NAME?.trim() || "app.economat.twa";
  const serverVerificationConfigured = Boolean(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim());
  return res.json({
    packageName,
    serverVerificationConfigured,
    skus: Object.keys(GOOGLE_PLAY_SKU_MAP),
  });
});

app.post("/api/billing/google-play/verify", async (req, res) => {
  try {
    const { userId, sku, purchaseToken } = req.body || {};

    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "Identifiant utilisateur requis." });
    }
    if (!sku || typeof sku !== "string" || !GOOGLE_PLAY_SKU_MAP[sku]) {
      return res.status(400).json({ error: "SKU d'abonnement Google Play invalide." });
    }
    if (!purchaseToken || typeof purchaseToken !== "string" || purchaseToken.length > 1024) {
      return res.status(400).json({ error: "Jeton d'achat Google Play invalide." });
    }

    const userIndex = usersStore.findIndex((u) => u.id === userId);
    if (userIndex === -1) {
      return res.status(404).json({ error: "Utilisateur non trouvé." });
    }

    const serviceAccountRaw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim();
    if (!serviceAccountRaw) {
      return res.status(503).json({
        code: "PLAY_BILLING_NOT_CONFIGURED",
        error:
          "Vérification serveur Google Play non configurée : ajoutez GOOGLE_PLAY_SERVICE_ACCOUNT_JSON dans les secrets pour valider les achats Play Console.",
      });
    }

    const packageName = process.env.TWA_PACKAGE_NAME?.trim() || "app.economat.twa";
    const accessToken = await fetchGooglePlayAccessToken(serviceAccountRaw);

    const verifyUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
      packageName
    )}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`;

    const playResp = await fetch(verifyUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!playResp.ok) {
      return res.status(402).json({
        error: `Google Play n'a pas pu valider cet abonnement (statut ${playResp.status}).`,
      });
    }

    const subData = (await playResp.json()) as {
      subscriptionState?: string;
      acknowledgementState?: string;
      latestOrderId?: string;
      lineItems?: Array<{
        productId?: string;
        expiryTime?: string;
        autoRenewingPlan?: { autoRenewEnabled?: boolean };
      }>;
    };

    const allowedStates = new Set([
      "SUBSCRIPTION_STATE_ACTIVE",
      "SUBSCRIPTION_STATE_IN_GRACE_PERIOD",
    ]);
    if (!subData.subscriptionState || !allowedStates.has(subData.subscriptionState)) {
      return res.status(402).json({
        error: `Abonnement Google Play inactif (${subData.subscriptionState || "UNKNOWN"}).`,
      });
    }

    const matchedLineItem =
      subData.lineItems?.find((item) => item.productId === sku) || subData.lineItems?.[0];
    if (matchedLineItem?.productId && matchedLineItem.productId !== sku) {
      return res.status(400).json({ error: "Le produit retourné par Google Play ne correspond pas au SKU demandé." });
    }

    // Acknowledge pending subscription purchase within 3 days so Google Play doesn't auto-refund
    if (subData.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") {
      const ackUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
        packageName
      )}/purchases/subscriptions/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(
        purchaseToken
      )}:acknowledge`;
      await fetch(ackUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ developerPayload: userId }),
      }).catch((err) => console.warn("Google Play acknowledge warning:", err));
    }

    const mapping = GOOGLE_PLAY_SKU_MAP[sku];
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === mapping.tier);
    const now = new Date();
    const fallbackRenewal = new Date();
    if (mapping.billingCycle === "annual") {
      fallbackRenewal.setFullYear(fallbackRenewal.getFullYear() + 1);
    } else {
      fallbackRenewal.setMonth(fallbackRenewal.getMonth() + 1);
    }

    const renewalDate = matchedLineItem?.expiryTime
      ? matchedLineItem.expiryTime.split("T")[0]
      : fallbackRenewal.toISOString().split("T")[0];
    const autoRenew = matchedLineItem?.autoRenewingPlan?.autoRenewEnabled ?? true;
    const pricePaid =
      plan ? (mapping.billingCycle === "annual" ? plan.annualPrice : plan.monthlyPrice) : 4.99;

    usersStore[userIndex].subscription = {
      tier: mapping.tier,
      billingCycle: mapping.billingCycle,
      status: autoRenew ? "active" : "canceled",
      startDate: now.toISOString().split("T")[0],
      renewalDate,
      pricePaid,
      autoRenew,
      paymentMethod: {
        type: "google_play",
        brand: "Google Play",
        sku,
      },
    };

    return res.json({
      success: true,
      verified: true,
      message: `Abonnement ${plan?.name || "Club"} activé et vérifié via Google Play !`,
      user: sanitizeUser(usersStore[userIndex]),
    });
  } catch (error: any) {
    console.error("Google Play verify error:", error);
    return res.status(500).json({
      error: "Impossible de vérifier l'achat Google Play pour le moment.",
    });
  }
});

// -------------------------------------------------------------
// Taux de change mondiaux en direct (cache 12h, sans clé API)
// -------------------------------------------------------------
const SERVER_FALLBACK_RATES_FROM_EUR: Record<string, number> = {
  EUR: 1, USD: 1.08, GBP: 0.85, CHF: 0.95, CAD: 1.5, AUD: 1.65, NZD: 1.8,
  JPY: 165, CNY: 7.8, KRW: 1490, INR: 91, BRL: 6.1, MXN: 21.5, ARS: 1120,
  CLP: 1030, COP: 4650, PEN: 4.05, UYU: 44.5, PLN: 4.3, SEK: 11.4, NOK: 11.7,
  DKK: 7.46, ISK: 149, CZK: 25.2, HUF: 405, RON: 4.98, BGN: 1.96, RSD: 117,
  UAH: 44.5, RUB: 105, TRY: 37.5, MAD: 10.8, DZD: 144, TND: 3.35, EGP: 53,
  ZAR: 19.6, NGN: 1760, KES: 139, GHS: 16.5, XOF: 655.96, XAF: 655.96,
  XPF: 119.33, MUR: 50, MGA: 4950, AED: 3.97, SAR: 4.05, QAR: 3.93,
  KWD: 0.33, BHD: 0.41, OMR: 0.42, JOD: 0.77, ILS: 3.95, PKR: 300, BDT: 129,
  LKR: 318, THB: 36.8, VND: 27400, IDR: 17100, MYR: 4.75, SGD: 1.44,
  PHP: 62.5, HKD: 8.4, TWD: 34.8,
};

let fxRatesCache: { expiresAt: number; rates: Record<string, number>; source: string } | null = null;

async function getLiveEurRates(): Promise<{ rates: Record<string, number>; source: string }> {
  if (fxRatesCache && fxRatesCache.expiresAt > Date.now()) {
    return { rates: fxRatesCache.rates, source: fxRatesCache.source };
  }
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/EUR", {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
    });
    if (r.ok) {
      const json = (await r.json()) as { result?: string; rates?: Record<string, number> };
      if (json && json.rates && typeof json.rates === "object" && json.rates.USD) {
        const merged = { ...SERVER_FALLBACK_RATES_FROM_EUR, ...json.rates, EUR: 1 };
        fxRatesCache = {
          expiresAt: Date.now() + 12 * 60 * 60 * 1000,
          rates: merged,
          source: "open.er-api.com",
        };
        return { rates: merged, source: "open.er-api.com" };
      }
    }
  } catch {
    // Graceful fallback to built-in reference rates
  }
  return { rates: SERVER_FALLBACK_RATES_FROM_EUR, source: "fallback" };
}

app.get("/api/currency/rates", async (_req, res) => {
  const data = await getLiveEurRates();
  res.setHeader("Cache-Control", "public, max-age=3600");
  return res.json({ base: "EUR", ...data });
});

function normalizeIsoCountry(raw?: string | null): string {
  const clean = typeof raw === "string" ? raw.trim().toUpperCase() : "FR";
  return /^[A-Z]{2}$/.test(clean) ? clean : "FR";
}

// -------------------------------------------------------------
// Géolocalisation mondiale (code postal ou ville) & Radar Promotions
// -------------------------------------------------------------
app.get("/api/geo/postal", async (req, res) => {
  try {
    const rawCode = typeof req.query.codePostal === "string" ? req.query.codePostal.trim() : "";
    const rawCountry =
      typeof req.query.country === "string" ? req.query.country.trim().toUpperCase() : "FR";
    const country = normalizeIsoCountry(rawCountry);

    if (!rawCode || rawCode.length < 2 || rawCode.length > 60) {
      return res.status(400).json({ error: "Code postal ou nom de ville invalide." });
    }
    const looksLikePostal = /^[A-Za-z0-9\s-]{2,12}$/.test(rawCode) && /\d/.test(rawCode);

    // 1. France fast official API (sorted by population so main town is picked)
    if (country === "FR" && /^\d{5}$/.test(rawCode)) {
      try {
        const geoUrl = new URL("https://geo.api.gouv.fr/communes");
        geoUrl.searchParams.set("codePostal", rawCode);
        geoUrl.searchParams.set("fields", "nom,code,centre,population");
        geoUrl.searchParams.set("format", "json");
        geoUrl.searchParams.set("geometry", "centre");

        const response = await fetch(geoUrl.toString(), {
          signal: AbortSignal.timeout(4500),
          headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
        });

        if (response.ok) {
          const communes = (await response.json()) as Array<{
            nom?: string;
            code?: string;
            population?: number;
            centre?: { coordinates?: [number, number] };
          }>;
          const sorted = Array.isArray(communes)
            ? [...communes].sort((a, b) => (b.population || 0) - (a.population || 0))
            : [];
          const primary = sorted[0];
          const coords = primary?.centre?.coordinates;
          if (coords && coords.length >= 2 && typeof coords[0] === "number" && typeof coords[1] === "number") {
            return res.json({
              postalCode: rawCode,
              countryCode: "FR",
              city: primary?.nom || rawCode,
              communeCode: primary?.code || "",
              lng: coords[0],
              lat: coords[1],
            });
          }
        }
      } catch {
        // Fallback to BAN / Zippopotam / Nominatim below
      }

      // 1b. French Base Adresse Nationale (BAN) fallback
      try {
        const banUrl = new URL("https://api-adresse.data.gouv.fr/search/");
        banUrl.searchParams.set("q", rawCode);
        banUrl.searchParams.set("postcode", rawCode);
        banUrl.searchParams.set("type", "municipality");
        banUrl.searchParams.set("limit", "1");

        const banRes = await fetch(banUrl.toString(), {
          signal: AbortSignal.timeout(4500),
          headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
        });
        if (banRes.ok) {
          const banJson = (await banRes.json()) as {
            features?: Array<{
              geometry?: { coordinates?: [number, number] };
              properties?: { city?: string; label?: string; citycode?: string };
            }>;
          };
          const feat = banJson.features?.[0];
          const coords = feat?.geometry?.coordinates;
          if (coords && coords.length >= 2) {
            return res.json({
              postalCode: rawCode,
              countryCode: "FR",
              city: feat?.properties?.city || feat?.properties?.label || rawCode,
              communeCode: feat?.properties?.citycode || "",
              lng: coords[0],
              lat: coords[1],
            });
          }
        }
      } catch {
        // Fallback to Zippopotam / Nominatim below
      }
    }

    // 2. Zippopotam global postal lookup (only when input looks like a postal code)
    if (looksLikePostal) {
      const zipCodeParam =
        country === "GB" ? rawCode.split(/\s+/)[0] : country === "NL" ? rawCode.replace(/\s+/g, "").slice(0, 4) : rawCode;
      try {
        const zipRes = await fetch(
          `https://api.zippopotam.us/${country.toLowerCase()}/${encodeURIComponent(zipCodeParam)}`,
          {
            signal: AbortSignal.timeout(4000),
            headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
          }
        );
        if (zipRes.ok) {
          const zipJson = (await zipRes.json()) as {
            places?: Array<{
              "place name"?: string;
              latitude?: string;
              longitude?: string;
            }>;
          };
          const place = zipJson.places?.[0];
          if (place && place.latitude && place.longitude) {
            return res.json({
              postalCode: rawCode.toUpperCase(),
              countryCode: country,
              city: place["place name"] || rawCode,
              lat: parseFloat(place.latitude),
              lng: parseFloat(place.longitude),
            });
          }
        }
      } catch {
        // Fallback to Nominatim below
      }
    }

    // 3. OpenStreetMap Nominatim global fallback (supports postal codes AND city names worldwide)
    const nomQueries: URL[] = [];
    if (looksLikePostal) {
      const byPostal = new URL("https://nominatim.openstreetmap.org/search");
      byPostal.searchParams.set("postalcode", rawCode);
      byPostal.searchParams.set("countrycodes", country.toLowerCase());
      byPostal.searchParams.set("format", "json");
      byPostal.searchParams.set("limit", "1");
      nomQueries.push(byPostal);
    }
    const byQuery = new URL("https://nominatim.openstreetmap.org/search");
    byQuery.searchParams.set("q", rawCode);
    byQuery.searchParams.set("countrycodes", country.toLowerCase());
    byQuery.searchParams.set("format", "json");
    byQuery.searchParams.set("limit", "1");
    nomQueries.push(byQuery);

    for (const nomUrl of nomQueries) {
      try {
        const nomRes = await fetch(nomUrl.toString(), {
          signal: AbortSignal.timeout(5000),
          headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0 (contact@economat.app)" },
        });

        if (nomRes.ok) {
          const nomData = (await nomRes.json()) as Array<{
            display_name?: string;
            lat?: string;
            lon?: string;
          }>;
          const first = Array.isArray(nomData) ? nomData[0] : undefined;
          if (first && first.lat && first.lon) {
            const cityPart = (first.display_name || rawCode).split(",")[0]?.trim() || rawCode;
            return res.json({
              postalCode: looksLikePostal ? rawCode.toUpperCase() : "",
              countryCode: country,
              city: cityPart,
              lat: parseFloat(first.lat),
              lng: parseFloat(first.lon),
            });
          }
        }
      } catch {
        // Try next query variant
      }
    }

    return res.status(404).json({
      error: `Lieu ou code postal « ${rawCode} » introuvable pour le pays ${country}.`,
    });
  } catch (error) {
    console.error("Geo postal lookup error:", error);
    return res.status(500).json({ error: "Impossible de résoudre ce code postal." });
  }
});

// 8b. Reverse geocoding from coordinates (GPS -> postalCode + city + countryCode)
app.get("/api/geo/reverse", async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return res.status(400).json({ error: "Coordonnées géographiques invalides." });
    }

    // 1. Official French BAN reverse geocoding
    try {
      const banUrl = `https://api-adresse.data.gouv.fr/reverse/?lon=${encodeURIComponent(String(lng))}&lat=${encodeURIComponent(String(lat))}`;
      const banRes = await fetch(banUrl, {
        signal: AbortSignal.timeout(3500),
        headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
      });
      if (banRes.ok) {
        const banJson = (await banRes.json()) as {
          features?: Array<{
            properties?: { postcode?: string; city?: string; label?: string };
          }>;
        };
        const props = banJson.features?.[0]?.properties;
        if (props?.postcode && props?.city) {
          return res.json({
            postalCode: props.postcode,
            city: props.city,
            countryCode: "FR",
            lat,
            lng,
          });
        }
      }
    } catch {
      // Fallback to Nominatim below
    }

    // 2. OpenStreetMap Nominatim global reverse geocoding
    try {
      const nomUrl = new URL("https://nominatim.openstreetmap.org/reverse");
      nomUrl.searchParams.set("lat", String(lat));
      nomUrl.searchParams.set("lon", String(lng));
      nomUrl.searchParams.set("format", "json");
      nomUrl.searchParams.set("addressdetails", "1");

      const nomRes = await fetch(nomUrl.toString(), {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0 (contact@economat.app)" },
      });
      if (nomRes.ok) {
        const nomJson = (await nomRes.json()) as {
          address?: {
            postcode?: string;
            city?: string;
            town?: string;
            village?: string;
            municipality?: string;
            county?: string;
            country_code?: string;
          };
        };
        const addr = nomJson.address;
        if (addr) {
          const resolvedCity =
            addr.city || addr.town || addr.village || addr.municipality || addr.county || "";
          const resolvedPostal = addr.postcode || "";
          const resolvedCountry = (addr.country_code || "FR").toUpperCase();
          if (resolvedCity || resolvedPostal) {
            return res.json({
              postalCode: resolvedPostal,
              city: resolvedCity || resolvedPostal,
              countryCode: resolvedCountry,
              lat,
              lng,
            });
          }
        }
      }
    } catch {
      // Return 404 below
    }

    return res.status(404).json({ error: "Impossible de déterminer la ville pour ces coordonnées." });
  } catch (error) {
    console.error("Geo reverse lookup error:", error);
    return res.status(500).json({ error: "Erreur lors du géocodage inverse." });
  }
});

// 8c. Approximate IP geolocation fallback (when browser/iframe GPS is blocked or unavailable)
app.get("/api/geo/ip", async (req, res) => {
  try {
    const forwardedHeader = req.headers["x-forwarded-for"];
    const rawForwarded = Array.isArray(forwardedHeader)
      ? forwardedHeader[0]
      : typeof forwardedHeader === "string"
        ? forwardedHeader.split(",")[0]?.trim()
        : "";
    const candidateIp = (rawForwarded || req.ip || "").replace(/^::ffff:/, "").trim();
    const isPrivateOrLocal =
      !candidateIp ||
      candidateIp === "127.0.0.1" ||
      candidateIp === "::1" ||
      candidateIp.startsWith("10.") ||
      candidateIp.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(candidateIp);

    const ipPath = isPrivateOrLocal ? "" : encodeURIComponent(candidateIp);

    try {
      const ipWhoRes = await fetch(`https://ipwho.is/${ipPath}`, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
      });
      if (ipWhoRes.ok) {
        const data = (await ipWhoRes.json()) as {
          success?: boolean;
          latitude?: number;
          longitude?: number;
          city?: string;
          postal?: string;
          country_code?: string;
        };
        if (data.success !== false && typeof data.latitude === "number" && typeof data.longitude === "number") {
          return res.json({
            lat: data.latitude,
            lng: data.longitude,
            city: data.city || "",
            postalCode: data.postal || "",
            countryCode: (data.country_code || "FR").toUpperCase(),
            source: "ip",
          });
        }
      }
    } catch {
      // Fallback to ipapi.co below
    }

    try {
      const ipApiUrl = isPrivateOrLocal
        ? "https://ipapi.co/json/"
        : `https://ipapi.co/${encodeURIComponent(candidateIp)}/json/`;
      const ipApiRes = await fetch(ipApiUrl, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
      });
      if (ipApiRes.ok) {
        const data = (await ipApiRes.json()) as {
          latitude?: number;
          longitude?: number;
          city?: string;
          postal?: string;
          country_code?: string;
        };
        if (typeof data.latitude === "number" && typeof data.longitude === "number") {
          return res.json({
            lat: data.latitude,
            lng: data.longitude,
            city: data.city || "",
            postalCode: data.postal || "",
            countryCode: (data.country_code || "FR").toUpperCase(),
            source: "ip",
          });
        }
      }
    } catch {
      // Fall through
    }

    return res.status(503).json({ error: "Géolocalisation IP indisponible." });
  } catch (error) {
    console.error("Geo IP lookup error:", error);
    return res.status(500).json({ error: "Impossible de détecter la position par IP." });
  }
});

// 8d. Nearby supermarkets via OpenStreetMap Overpass API (free, no API key required)
interface OsmStoreEntry {
  osmId: string;
  name: string;
  brandRaw: string;
  address: string;
  postalCode: string;
  city: string;
  lat: number;
  lng: number;
  openingHours?: string;
  osmUri: string;
  directionsUri: string;
  shopType: string;
}

const nearbyOsmCache = new Map<string, { expiresAt: number; stores: OsmStoreEntry[] }>();

const NON_GROCERY_NAME_RX =
  /\b(optique|opticien|voyages?|culturel|espace culturel|brico|jardi|auto|garage|station[- ]service|carburant|essence|parapharmacie|bijou|manege|presse|location|telecom|mobile|banque|assurance|fleuriste|cordonnerie|coiffure|lavage)\b/i;

const ALLOWED_OSM_SHOP_TYPES = new Set([
  "supermarket",
  "hypermarket",
  "convenience",
  "organic",
  "general",
  "department_store",
  "greengrocer",
  "food",
  "yes",
]);

function mapOsmTypeCode(code?: string): "node" | "way" | "relation" {
  const c = String(code || "").toUpperCase();
  if (c === "W" || c === "WAY") return "way";
  if (c === "R" || c === "RELATION") return "relation";
  return "node";
}

async function queryOverpassFast(lat: number, lng: number, radius: number): Promise<OsmStoreEntry[]> {
  const query = `[out:json][timeout:6];(nwr["shop"~"^(supermarket|hypermarket)$"](around:${radius},${lat},${lng}););out center tags;`;
  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        Accept: "application/json",
        "User-Agent": "Economat-PWA/1.0 (contact@economat.app)",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const ctype = res.headers.get("content-type") || "";
    if (!ctype.includes("json")) return [];
    const json = (await res.json()) as { elements?: any[] };
    const elements = Array.isArray(json?.elements) ? json.elements : [];

    const out: OsmStoreEntry[] = [];
    for (const el of elements) {
      const elLat = typeof el.lat === "number" ? el.lat : el.center?.lat;
      const elLng = typeof el.lon === "number" ? el.lon : el.center?.lon;
      if (typeof elLat !== "number" || typeof elLng !== "number") continue;

      const tags: Record<string, string> = el.tags || {};
      const rawName = tags.name || tags.brand || tags.operator || "";
      if (!rawName || NON_GROCERY_NAME_RX.test(rawName)) continue;

      const osmType = el.type || "node";
      const osmId = `${osmType}/${el.id}`;
      const streetLine = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
      const postal = tags["addr:postcode"] || "";
      const cityName = tags["addr:city"] || tags["addr:town"] || tags["addr:village"] || "";
      const cityLine = [postal, cityName].filter(Boolean).join(" ");
      const formattedAddress =
        [streetLine, cityLine].filter(Boolean).join(", ") || tags["addr:full"] || cityName || "";

      out.push({
        osmId,
        name: rawName,
        brandRaw: tags.brand || tags.operator || rawName,
        address: formattedAddress,
        postalCode: postal,
        city: cityName,
        lat: elLat,
        lng: elLng,
        openingHours: tags.opening_hours || undefined,
        osmUri: `https://www.openstreetmap.org/${osmId}`,
        directionsUri: `https://www.openstreetmap.org/directions?to=${encodeURIComponent(`${elLat},${elLng}`)}`,
        shopType: tags.shop || "supermarket",
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function queryPhotonSupermarkets(
  lat: number,
  lng: number,
  radius: number,
  chains: string[]
): Promise<OsmStoreEntry[]> {
  const km = Math.max(2, radius / 1000);
  const dLat = km / 111.32;
  const dLng = km / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const bbox = [
    (lng - dLng).toFixed(5),
    (lat - dLat).toFixed(5),
    (lng + dLng).toFixed(5),
    (lat + dLat).toFixed(5),
  ].join(",");

  const searchTerms = Array.from(
    new Set([
      ...chains.slice(0, 5),
      "supermarket",
    ])
  ).filter(Boolean);

  const results: OsmStoreEntry[] = [];
  const seenOsmIds = new Set<string>();

  // Query in batches of 2 to respect Photon rate limits cleanly
  for (let i = 0; i < searchTerms.length; i += 2) {
    const batch = searchTerms.slice(i, i + 2);
    const batchResponses = await Promise.all(
      batch.map(async (term) => {
        try {
          const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
            term
          )}&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(
            String(lng)
          )}&limit=12&bbox=${encodeURIComponent(bbox)}&osm_tag=shop`;
          const res = await fetch(url, {
            signal: AbortSignal.timeout(4500),
            headers: {
              Accept: "application/json",
              "User-Agent": "Economat-PWA/1.0 (contact@economat.app)",
            },
          });
          if (!res.ok) return [];
          const ctype = res.headers.get("content-type") || "";
          if (!ctype.includes("json")) return [];
          const json = (await res.json()) as { features?: any[] };
          return Array.isArray(json?.features) ? json.features : [];
        } catch {
          return [];
        }
      })
    );

    for (const features of batchResponses) {
      for (const f of features) {
        const coords = f?.geometry?.coordinates;
        const props = f?.properties || {};
        if (!Array.isArray(coords) || coords.length < 2) continue;

        const elLng = Number(coords[0]);
        const elLat = Number(coords[1]);
        if (!Number.isFinite(elLat) || !Number.isFinite(elLng)) continue;

        const shopType = String(props.osm_value || "supermarket").toLowerCase();
        if (!ALLOWED_OSM_SHOP_TYPES.has(shopType)) continue;

        const rawName = String(props.name || "").trim();
        if (!rawName || NON_GROCERY_NAME_RX.test(rawName)) continue;

        const osmType = mapOsmTypeCode(props.osm_type);
        const osmId = `${osmType}/${props.osm_id || `${elLat.toFixed(5)}_${elLng.toFixed(5)}`}`;
        if (seenOsmIds.has(osmId)) continue;
        seenOsmIds.add(osmId);

        const streetLine = [props.housenumber, props.street].filter(Boolean).join(" ");
        const postal = String(props.postcode || "");
        const cityName = String(props.city || props.locality || props.county || "");
        const cityLine = [postal, cityName].filter(Boolean).join(" ");
        const formattedAddress =
          [streetLine, cityLine].filter(Boolean).join(", ") || cityName || "";

        results.push({
          osmId,
          name: rawName,
          brandRaw: rawName,
          address: formattedAddress,
          postalCode: postal,
          city: cityName,
          lat: elLat,
          lng: elLng,
          osmUri: props.osm_id ? `https://www.openstreetmap.org/${osmId}` : undefined as any,
          directionsUri: `https://www.openstreetmap.org/directions?to=${encodeURIComponent(
            `${elLat},${elLng}`
          )}`,
          shopType,
        });
      }
    }

    if (i + 2 < searchTerms.length) {
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  return results;
}

async function queryNominatimSupermarkets(
  lat: number,
  lng: number,
  radius: number
): Promise<OsmStoreEntry[]> {
  try {
    const km = Math.max(2, radius / 1000);
    const dLat = km / 111.32;
    const dLng = km / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
    const viewbox = [
      (lng - dLng).toFixed(5),
      (lat + dLat).toFixed(5),
      (lng + dLng).toFixed(5),
      (lat - dLat).toFixed(5),
    ].join(",");

    const nomUrl = `https://nominatim.openstreetmap.org/search?q=supermarket&format=json&limit=25&viewbox=${encodeURIComponent(
      viewbox
    )}&bounded=1&addressdetails=1`;
    const res = await fetch(nomUrl, {
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: "application/json",
        "User-Agent": "Economat-PWA/1.0 (contact@economat.app)",
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as any[];
    if (!Array.isArray(data)) return [];

    return data
      .map((item) => {
        const elLat = parseFloat(item.lat);
        const elLng = parseFloat(item.lon);
        const addr = item.address || {};
        const rawName = String(item.name || item.display_name?.split(",")[0] || "").trim();
        if (!Number.isFinite(elLat) || !Number.isFinite(elLng) || !rawName) return null;
        if (NON_GROCERY_NAME_RX.test(rawName)) return null;

        const osmType = item.osm_type || "node";
        const osmId = `${osmType}/${item.osm_id || item.place_id}`;
        const streetLine = [addr.house_number, addr.road].filter(Boolean).join(" ");
        const postal = addr.postcode || "";
        const cityName = addr.city || addr.town || addr.village || addr.municipality || "";
        const formattedAddress =
          [streetLine, [postal, cityName].filter(Boolean).join(" ")].filter(Boolean).join(", ") ||
          cityName;

        return {
          osmId,
          name: rawName,
          brandRaw: rawName,
          address: formattedAddress,
          postalCode: postal,
          city: cityName,
          lat: elLat,
          lng: elLng,
          osmUri: `https://www.openstreetmap.org/${osmId}`,
          directionsUri: `https://www.openstreetmap.org/directions?to=${encodeURIComponent(
            `${elLat},${elLng}`
          )}`,
          shopType: item.type || "supermarket",
        } as OsmStoreEntry;
      })
      .filter((x): x is OsmStoreEntry => x !== null);
  } catch {
    return [];
  }
}

app.get("/api/stores/nearby", async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const rawRadius = Number(req.query.radius) || 15000;
    const radius = Math.min(30000, Math.max(1000, Math.round(rawRadius)));
    const rawChains = typeof req.query.chains === "string" ? req.query.chains : "";
    const chains = rawChains
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const effectiveChains =
      chains.length > 0 ? chains : ["Lidl", "E.Leclerc", "Aldi", "Carrefour", "Intermarché"];

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return res.status(400).json({ error: "Coordonnées géographiques invalides." });
    }

    const cacheKey = `${lat.toFixed(3)}:${lng.toFixed(3)}:${Math.round(radius / 500) * 500}:${effectiveChains.join(",")}`;
    const cached = nearbyOsmCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json({ stores: cached.stores, source: "openstreetmap_cache" });
    }

    // 1. Try Photon OSM search (fast, indexed by chain + shop tags) and Overpass in parallel
    const [photonStores, overpassStores] = await Promise.all([
      queryPhotonSupermarkets(lat, lng, radius, effectiveChains),
      queryOverpassFast(lat, lng, radius),
    ]);

    const mergedMap = new Map<string, OsmStoreEntry>();
    for (const st of [...overpassStores, ...photonStores]) {
      const dedupKey = st.osmId || `${st.name.toLowerCase()}:${st.lat.toFixed(4)}:${st.lng.toFixed(4)}`;
      if (!mergedMap.has(dedupKey)) {
        mergedMap.set(dedupKey, st);
      }
    }

    let stores = Array.from(mergedMap.values());

    // 2. Fallback to OpenStreetMap Nominatim if still empty
    if (stores.length === 0) {
      stores = await queryNominatimSupermarkets(lat, lng, radius);
    }

    if (stores.length > 0) {
      nearbyOsmCache.set(cacheKey, {
        expiresAt: Date.now() + 5 * 60 * 1000,
        stores,
      });
    }

    return res.json({ stores, source: "openstreetmap" });
  } catch (error) {
    console.error("Nearby OSM stores error:", error);
    return res.status(500).json({ error: "Impossible de charger les supermarchés OpenStreetMap." });
  }
});

function matchInternationalBrandName(rawLocation?: string): string | null {
  if (!rawLocation) return null;
  const normalized = rawLocation.toLowerCase();
  if (normalized.includes("lidl")) return "Lidl";
  if (normalized.includes("hofer")) return "HOFER (Aldi)";
  if (normalized.includes("aldi")) return "Aldi";
  if (normalized.includes("leclerc")) return "E.Leclerc";
  if (normalized.includes("carrefour")) return "Carrefour";
  if (normalized.includes("intermarch") || normalized.includes("intermarche")) return "Intermarché";
  if (normalized.includes("auchan")) return "Auchan";
  if (normalized.includes("super u") || normalized.includes("hyper u") || normalized.includes("système u") || normalized.includes("systeme u") || normalized.includes("u express")) return "Système U";
  if (normalized.includes("walmart")) return "Walmart";
  if (normalized.includes("target")) return "Target";
  if (normalized.includes("trader joe")) return "Trader Joe's";
  if (normalized.includes("whole foods")) return "Whole Foods";
  if (normalized.includes("kroger")) return "Kroger";
  if (normalized.includes("costco")) return "Costco";
  if (normalized.includes("colruyt")) return "Colruyt";
  if (normalized.includes("delhaize")) return "Delhaize";
  if (normalized.includes("migros")) return "Migros";
  if (normalized.includes("denner")) return "Denner";
  if (normalized.includes("coop extra")) return "Coop Extra";
  if (normalized.includes("coop")) return "Coop";
  if (normalized.includes("rewe")) return "REWE";
  if (normalized.includes("edeka")) return "EDEKA";
  if (normalized.includes("kaufland")) return "Kaufland";
  if (normalized.includes("mercadona")) return "Mercadona";
  if (/\bdia\b/.test(normalized)) return "Dia";
  if (normalized.includes("esselunga")) return "Esselunga";
  if (normalized.includes("conad")) return "Conad";
  if (normalized.includes("tesco")) return "Tesco";
  if (normalized.includes("sainsbury")) return "Sainsbury's";
  if (normalized.includes("asda")) return "Asda";
  if (normalized.includes("dunnes")) return "Dunnes Stores";
  if (normalized.includes("supervalu")) return "SuperValu";
  if (normalized.includes("albert heijn")) return "Albert Heijn";
  if (normalized.includes("jumbo")) return "Jumbo";
  if (normalized.includes("continente")) return "Continente";
  if (normalized.includes("pingo doce")) return "Pingo Doce";
  if (normalized.includes("cactus")) return "Cactus";
  if (normalized.includes("billa")) return "BILLA";
  if (normalized.includes("spar")) return "SPAR";
  if (normalized.includes("biedronka")) return "Biedronka";
  if (/\bica\b/.test(normalized)) return "ICA";
  if (normalized.includes("willys")) return "Willys";
  if (normalized.includes("rema 1000") || /\brema\b/.test(normalized)) return "REMA 1000";
  if (normalized.includes("kiwi")) return "KIWI";
  if (normalized.includes("meny")) return "Meny";
  if (normalized.includes("bunnpris")) return "Bunnpris";
  if (normalized.includes("joker")) return "Joker";
  if (normalized.includes("loblaws")) return "Loblaws";
  if (normalized.includes("sobeys")) return "Sobeys";
  if (/\biga\b/.test(normalized)) return "IGA";
  if (/\bmetro\b/.test(normalized)) return "Metro";
  if (normalized.includes("soriana")) return "Soriana";
  if (normalized.includes("chedraui")) return "Chedraui";
  if (normalized.includes("marjane")) return "Marjane";
  if (normalized.includes("aswak assalam")) return "Aswak Assalam";
  if (/\bbim\b/.test(normalized)) return "BIM";
  if (normalized.includes("shoprite")) return "Shoprite";
  if (normalized.includes("pick n pay")) return "Pick n Pay";
  if (normalized.includes("checkers")) return "Checkers";
  if (normalized.includes("woolworths")) return "Woolworths";
  if (normalized.includes("coles")) return "Coles";
  if (normalized.includes("aeon")) return "AEON";
  if (normalized.includes("pão de açúcar") || normalized.includes("pao de acucar")) return "Pão de Açúcar";
  if (normalized.includes("atacadão") || normalized.includes("atacadao")) return "Atacadão";
  if (normalized.includes("éxito") || normalized.includes("exito")) return "Éxito";
  if (normalized.includes("spinneys")) return "Spinneys";
  if (normalized.includes("lulu")) return "Lulu";
  if (normalized.includes("fairprice")) return "FairPrice";
  if (normalized.includes("big c")) return "Big C";
  if (normalized.includes("konzum")) return "Konzum";
  if (normalized.includes("mercator")) return "Mercator";
  if (normalized.includes("rimi")) return "Rimi";
  if (normalized.includes("maxima")) return "Maxima";
  return rawLocation.split(/[-–,|]/)[0]?.trim() || null;
}

app.get("/api/promos/local", async (req, res) => {
  try {
    const rawPostal = typeof req.query.postalCode === "string" ? req.query.postalCode.trim() : "75015";
    const postalCode = rawPostal || "75015";
    const rawCountry =
      typeof req.query.country === "string" ? req.query.country.trim().toUpperCase() : "FR";
    const country = normalizeIsoCountry(rawCountry);
    const rawCurrency =
      typeof req.query.currency === "string" ? req.query.currency.trim().toUpperCase() : "EUR";
    const currency = /^[A-Z]{3}$/.test(rawCurrency) ? rawCurrency : "EUR";
    const currencySymbolMap: Record<string, string> = {
      EUR: "€", USD: "$", GBP: "£", CHF: "CHF", CAD: "CA$", AUD: "A$", NZD: "NZ$",
      JPY: "¥", CNY: "¥", KRW: "₩", INR: "₹", BRL: "R$", MXN: "MX$", PLN: "zł",
      SEK: "kr", NOK: "kr", DKK: "kr", CZK: "Kč", HUF: "Ft", RON: "lei", TRY: "₺",
      MAD: "DH", DZD: "DA", TND: "DT", EGP: "E£", ZAR: "R", NGN: "₦", XOF: "FCFA",
      XAF: "FCFA", XPF: "CFP", AED: "AED", SAR: "SAR", SGD: "S$", HKD: "HK$",
    };
    const currencySymbol = currencySymbolMap[currency] || currency;
    const { rates } = await getLiveEurRates();
    const rate = rates[currency] || SERVER_FALLBACK_RATES_FROM_EUR[currency] || 1;
    const toLocalPrice = (eurVal: number) => Math.round(eurVal * rate * 100) / 100;

    const rawCity = typeof req.query.city === "string" ? req.query.city.trim().slice(0, 60) : "";
    const city = rawCity || `Zone ${postalCode}`;

    const defaultBrandsByCountry: Record<string, string[]> = {
      FR: ["Lidl", "E.Leclerc", "Aldi", "Intermarché", "Carrefour"],
      US: ["Walmart", "Target", "Aldi", "Lidl", "Trader Joe's"],
      BE: ["Colruyt", "Delhaize", "Carrefour", "Aldi", "Lidl"],
      CH: ["Migros", "Coop", "Aldi", "Lidl", "Denner"],
      DE: ["Lidl", "Aldi", "REWE", "EDEKA", "Kaufland"],
      ES: ["Mercadona", "Carrefour", "Lidl", "Aldi", "Dia"],
      IT: ["Esselunga", "Conad", "Coop", "Carrefour", "Lidl"],
      GB: ["Tesco", "Sainsbury's", "Aldi", "Lidl", "Asda"],
      PT: ["Continente", "Pingo Doce", "Lidl", "Aldi", "Auchan"],
      NL: ["Albert Heijn", "Jumbo", "Lidl", "Aldi"],
      LU: ["Cactus", "Delhaize", "Auchan", "Lidl", "Aldi"],
      AT: ["BILLA", "SPAR", "HOFER (Aldi)", "Lidl"],
      IE: ["Tesco", "Dunnes Stores", "SuperValu", "Aldi", "Lidl"],
      PL: ["Biedronka", "Lidl", "Carrefour", "Auchan"],
      SE: ["ICA", "Coop", "Willys", "Lidl"],
      NO: ["REMA 1000", "KIWI", "Meny", "Coop Extra", "Bunnpris"],
    };

    const rawBrands = typeof req.query.brands === "string" ? req.query.brands.split(",") : [];
    const requestedBrands = rawBrands.map((b) => b.trim()).filter(Boolean);
    const activeBrands =
      requestedBrands.length > 0
        ? requestedBrands
        : defaultBrandsByCountry[country] || defaultBrandsByCountry.FR;

    const openPricesPromos: Array<{
      id: string;
      storeBrand: string;
      productName: string;
      brandName?: string;
      category: string;
      promoPrice: number;
      originalPrice?: number;
      discountLabel: string;
      unitPriceLabel?: string;
      validUntil: string;
      source: "Open Prices" | "Catalogue enseigne";
      dateRecorded: string;
      city: string;
    }> = [];

    try {
      const opUrl = new URL("https://prices.openfoodfacts.org/api/v1/prices");
      opUrl.searchParams.set("price_is_discounted", "true");
      opUrl.searchParams.set("currency", currency);
      opUrl.searchParams.set("page_size", "60");
      opUrl.searchParams.set("order_by", "-date");

      const opRes = await fetch(opUrl.toString(), {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
      });

      if (opRes.ok) {
        const opData = (await opRes.json()) as {
          items?: Array<{
            id?: number;
            product_name?: string;
            product?: { product_name?: string; brands?: string; categories_tags?: string[] };
            price?: number;
            price_without_discount?: number | null;
            discount_type?: string | null;
            date?: string;
            location?: {
              osm_name?: string;
              osm_brand?: string;
              osm_address_city?: string;
              osm_address_country_code?: string;
            };
          }>;
        };

        const items = Array.isArray(opData.items) ? opData.items : [];
        for (const item of items) {
          const itemCountry = item.location?.osm_address_country_code?.toUpperCase();
          if (itemCountry && itemCountry !== country) continue;
          if (!itemCountry && country !== "FR") continue;
          if (typeof item.price !== "number" || item.price <= 0 || item.price > 250) continue;
          const productName =
            item.product?.product_name?.trim() || item.product_name?.trim() || "";
          if (!productName) continue;

          const matchedBrand =
            matchInternationalBrandName(item.location?.osm_name || item.location?.osm_brand) ||
            activeBrands[openPricesPromos.length % activeBrands.length];

          const orig =
            typeof item.price_without_discount === "number" &&
            item.price_without_discount > item.price
              ? item.price_without_discount
              : undefined;

          const pct = orig
            ? Math.max(5, Math.round(((orig - item.price) / orig) * 100))
            : null;

          openPricesPromos.push({
            id: `op-${item.id ?? openPricesPromos.length + 1}`,
            storeBrand: matchedBrand,
            productName: productName.slice(0, 75),
            brandName: item.product?.brands?.split(",")[0]?.trim() || undefined,
            category: item.discount_type ? `Promo (${item.discount_type})` : "Relevé citoyen",
            promoPrice: Math.round(item.price * 100) / 100,
            originalPrice: orig ? Math.round(orig * 100) / 100 : undefined,
            discountLabel: pct ? `-${pct}%` : "Prix promo relevé",
            validUntil: "Relevé récent",
            source: "Open Prices",
            dateRecorded: item.date || new Date().toISOString().split("T")[0],
            city: item.location?.osm_address_city || city,
          });

          if (openPricesPromos.length >= 6) break;
        }
      }
    } catch {
      // Open Prices network failure is non-blocking; fallback catalog below remains active
    }

    const today = new Date().toISOString().split("T")[0];
    const nextSunday = new Date();
    nextSunday.setDate(nextSunday.getDate() + ((7 - nextSunday.getDay()) % 7 || 7));
    const validUntilStr = `Jusqu'au ${nextSunday.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    })}`;

    const catalogDeals =
      country === "US"
        ? [
            {
              id: `cat-us-1-${postalCode}`,
              storeBrand: activeBrands[0] || "Walmart",
              productName: "Boneless Skinless Chicken Breasts (Family Pack 2.2 lb)",
              brandName: "Fresh Market",
              category: "Meat & Poultry",
              promoPrice: 8.98,
              originalPrice: 11.49,
              discountLabel: "-22%",
              unitPriceLabel: `$4.08/lb`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-us-2-${postalCode}`,
              storeBrand: activeBrands[1] || "Aldi",
              productName: "Extra Virgin Olive Oil 33.8 fl oz (1 L)",
              brandName: "Specially Selected",
              category: "Pantry Staples",
              promoPrice: 6.49,
              originalPrice: 8.29,
              discountLabel: "-22%",
              unitPriceLabel: `$6.49/L`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-us-3-${postalCode}`,
              storeBrand: activeBrands[2] || "Trader Joe's",
              productName: "Organic Basmati Rice (4 lb Bag)",
              brandName: "Trader Joe's",
              category: "Grains & Rice",
              promoPrice: 4.49,
              originalPrice: 5.79,
              discountLabel: "-22%",
              unitPriceLabel: `$1.12/lb`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-us-4-${postalCode}`,
              storeBrand: activeBrands[3] || "Target",
              productName: "Pasture-Raised Large Eggs (12 ct)",
              brandName: "Good & Gather",
              category: "Dairy & Eggs",
              promoPrice: 3.49,
              originalPrice: 4.59,
              discountLabel: "-24%",
              unitPriceLabel: `$0.29/egg`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
          ]
        : country === "FR"
        ? [
            {
              id: `cat-lidl-1-${postalCode}`,
              storeBrand: "Lidl",
              productName: "Filets de poulet français (barquette familiale 1 kg)",
              brandName: "Lidl Boucherie",
              category: "Boucherie & Volaille",
              promoPrice: 8.49,
              originalPrice: 10.99,
              discountLabel: "-23%",
              unitPriceLabel: "8,49 €/kg",
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-lidl-2-${postalCode}`,
              storeBrand: "Lidl",
              productName: "Pommes de terre de consommation (sac 5 kg)",
              brandName: "Marché Lidl",
              category: "Fruits & Légumes",
              promoPrice: 3.49,
              originalPrice: 4.99,
              discountLabel: "-30%",
              unitPriceLabel: "0,70 €/kg",
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-aldi-1-${postalCode}`,
              storeBrand: "Aldi",
              productName: "Huile d’olive vierge extra 1 L",
              brandName: "Cucina Nobile",
              category: "Épicerie salée",
              promoPrice: 5.99,
              originalPrice: 7.89,
              discountLabel: "-24%",
              unitPriceLabel: "5,99 €/L",
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-leclerc-1-${postalCode}`,
              storeBrand: "E.Leclerc",
              productName: "Riz basmati long grain Eco+ / Marque Repère (2 kg)",
              brandName: "Marque Repère",
              category: "Épicerie salée",
              promoPrice: 2.85,
              originalPrice: 3.90,
              discountLabel: "Ticket -27%",
              unitPriceLabel: "1,43 €/kg",
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-carrefour-1-${postalCode}`,
              storeBrand: "Carrefour",
              productName: "Spaghetti blé dur (lot 3 × 500 g — 1 acheté = -50% sur le 2e)",
              brandName: "Carrefour Classic",
              category: "Épicerie salée",
              promoPrice: 2.25,
              originalPrice: 3.00,
              discountLabel: "-25%",
              unitPriceLabel: "1,50 €/kg",
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-intermarche-1-${postalCode}`,
              storeBrand: "Intermarché",
              productName: "Tomates pelées au jus (lot 3 × 400 g) — Avantage Carte",
              brandName: "Pâturages / Fiorini",
              category: "Conserves",
              promoPrice: 2.40,
              originalPrice: 3.45,
              discountLabel: "-30% Carte",
              unitPriceLabel: "2,00 €/kg",
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
          ]
        : [
            {
              id: `cat-eu-1-${postalCode}`,
              storeBrand: activeBrands[0] || "Lidl",
              productName: "Filets de poulet frais (format familial 1 kg)",
              category: "Boucherie & Volaille",
              promoPrice: toLocalPrice(8.29),
              originalPrice: toLocalPrice(10.49),
              discountLabel: "-21%",
              unitPriceLabel: `${toLocalPrice(8.29)} ${currencySymbol}/kg`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-eu-2-${postalCode}`,
              storeBrand: activeBrands[1] || activeBrands[0] || "Aldi",
              productName: "Huile d’olive vierge extra 1 L",
              category: "Épicerie salée",
              promoPrice: toLocalPrice(5.99),
              originalPrice: toLocalPrice(7.79),
              discountLabel: "-23%",
              unitPriceLabel: `${toLocalPrice(5.99)} ${currencySymbol}/L`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-eu-3-${postalCode}`,
              storeBrand: activeBrands[2] || activeBrands[0] || "Coop",
              productName: "Riz basmati long grain (2 kg)",
              category: "Épicerie salée",
              promoPrice: toLocalPrice(2.95),
              originalPrice: toLocalPrice(3.95),
              discountLabel: "-25%",
              unitPriceLabel: `${toLocalPrice(1.48)} ${currencySymbol}/kg`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
            {
              id: `cat-eu-4-${postalCode}`,
              storeBrand: activeBrands[3] || activeBrands[0] || "Lidl",
              productName: "12 Œufs frais plein air",
              category: "Œufs & Crèmerie",
              promoPrice: toLocalPrice(2.59),
              originalPrice: toLocalPrice(3.30),
              discountLabel: "-22%",
              unitPriceLabel: `${toLocalPrice(0.22)} ${currencySymbol}/u`,
              validUntil: validUntilStr,
              source: "Catalogue enseigne" as const,
              dateRecorded: today,
              city,
            },
          ];

    return res.json({
      postalCode,
      countryCode: country,
      currency,
      city,
      openPricesCount: openPricesPromos.length,
      promos: [...openPricesPromos, ...catalogDeals],
    });
  } catch (error) {
    console.error("Local promos error:", error);
    return res.status(500).json({ error: "Erreur lors de la récupération des promotions locales." });
  }
});

// Cache for store-specific daily food promotions (30 minutes TTL)
const storeDailyPromosCache = new Map<
  string,
  { expiresAt: number; payload: Record<string, unknown> }
>();

// Daily food promotions for a clicked store (Open Prices + Gemini Google Search Grounding)
app.get("/api/promos/store", async (req, res) => {
  try {
    const rawBrand = typeof req.query.brand === "string" ? req.query.brand.trim().slice(0, 60) : "";
    const rawStoreName =
      typeof req.query.storeName === "string" ? req.query.storeName.trim().slice(0, 100) : "";
    const rawPostal =
      typeof req.query.postalCode === "string" ? req.query.postalCode.trim().slice(0, 16) : "";
    const rawCity = typeof req.query.city === "string" ? req.query.city.trim().slice(0, 60) : "";
    const rawCountry =
      typeof req.query.country === "string" ? req.query.country.trim().toUpperCase() : "FR";
    const country = normalizeIsoCountry(rawCountry);
    const countryDefaultCurrency: Record<string, string> = {
      FR: "EUR", BE: "EUR", DE: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", PT: "EUR",
      AT: "EUR", LU: "EUR", IE: "EUR", US: "USD", GB: "GBP", CH: "CHF", PL: "PLN",
      SE: "SEK", NO: "NOK", CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", BR: "BRL",
      MX: "MXN", MA: "MAD", DZ: "DZD", TN: "TND", SN: "XOF", CI: "XOF", CM: "XAF",
      ZA: "ZAR", AE: "AED", SA: "SAR", IN: "INR", CN: "CNY", KR: "KRW",
    };
    const rawCurrency =
      typeof req.query.currency === "string" ? req.query.currency.trim().toUpperCase() : "";
    const inferredCurrency = rawCurrency || countryDefaultCurrency[country] || "EUR";
    const currency = /^[A-Z]{3}$/.test(inferredCurrency) ? inferredCurrency : "EUR";
    const forceRefresh = req.query.force === "true";

    const brand = rawBrand || rawStoreName || "Supermarché";
    const storeName = rawStoreName || brand;
    const city = rawCity || (rawPostal ? `Secteur ${rawPostal}` : "");

    const now = new Date();
    const todayIso = now.toISOString().split("T")[0];
    const dateLabel = now.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const cacheKey = `${country}|${currency}|${brand.toLowerCase()}|${city.toLowerCase()}|${todayIso}`;
    if (!forceRefresh) {
      const cached = storeDailyPromosCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return res.json(cached.payload);
      }
    }

    type StorePromo = {
      id: string;
      storeBrand: string;
      storeName?: string;
      productName: string;
      brandName?: string;
      category: string;
      promoPrice: number;
      originalPrice?: number;
      discountLabel: string;
      unitPriceLabel?: string;
      validUntil: string;
      source: string;
      sourceUrl?: string;
      isTodayPromo: boolean;
      dateRecorded: string;
      city: string;
    };

    const normalizeToken = (s: string) =>
      s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");

    const targetBrandToken = normalizeToken(brand);

    // 1. Live Open Prices check for matching brand/store
    const fetchOpenPricesForStore = async (): Promise<StorePromo[]> => {
      const results: StorePromo[] = [];
      try {
        const opUrl = new URL("https://prices.openfoodfacts.org/api/v1/prices");
        opUrl.searchParams.set("price_is_discounted", "true");
        opUrl.searchParams.set("currency", currency);
        opUrl.searchParams.set("page_size", "80");
        opUrl.searchParams.set("order_by", "-date");

        const opRes = await fetch(opUrl.toString(), {
          signal: AbortSignal.timeout(4500),
          headers: { Accept: "application/json", "User-Agent": "Economat-PWA/1.0" },
        });
        if (!opRes.ok) return results;

        const opData = (await opRes.json()) as {
          items?: Array<{
            id?: number;
            product_name?: string;
            product?: { product_name?: string; brands?: string };
            price?: number;
            price_without_discount?: number | null;
            discount_type?: string | null;
            date?: string;
            location?: {
              osm_name?: string;
              osm_brand?: string;
              osm_address_city?: string;
              osm_address_country_code?: string;
            };
          }>;
        };

        for (const item of opData.items || []) {
          const itemCountry = item.location?.osm_address_country_code?.toUpperCase();
          if (itemCountry && itemCountry !== country) continue;
          if (!itemCountry && country !== "FR") continue;
          if (typeof item.price !== "number" || item.price <= 0 || item.price > 250) continue;

          const locLabel = `${item.location?.osm_name || ""} ${item.location?.osm_brand || ""}`.trim();
          const detectedBrand = matchInternationalBrandName(locLabel);
          const locToken = normalizeToken(locLabel);
          const detectedToken = detectedBrand ? normalizeToken(detectedBrand) : "";

          const brandMatches =
            (detectedToken &&
              (detectedToken === targetBrandToken ||
                detectedToken.includes(targetBrandToken) ||
                targetBrandToken.includes(detectedToken))) ||
            (targetBrandToken.length >= 3 && locToken.includes(targetBrandToken));

          if (!brandMatches) continue;

          const productName =
            item.product?.product_name?.trim() || item.product_name?.trim() || "";
          if (!productName) continue;

          const orig =
            typeof item.price_without_discount === "number" &&
            item.price_without_discount > item.price
              ? item.price_without_discount
              : undefined;
          const pct = orig
            ? Math.max(5, Math.round(((orig - item.price) / orig) * 100))
            : null;

          results.push({
            id: `op-store-${item.id ?? results.length + 1}`,
            storeBrand: brand,
            storeName,
            productName: productName.slice(0, 80),
            brandName: item.product?.brands?.split(",")[0]?.trim() || undefined,
            category: item.discount_type ? `Promo (${item.discount_type})` : "Relevé citoyen",
            promoPrice: Math.round(item.price * 100) / 100,
            originalPrice: orig ? Math.round(orig * 100) / 100 : undefined,
            discountLabel: pct ? `-${pct}%` : "Promo relevée",
            validUntil: "Relevé récent",
            source: "Open Prices",
            isTodayPromo: true,
            dateRecorded: item.date || todayIso,
            city: item.location?.osm_address_city || city,
          });
          if (results.length >= 4) break;
        }
      } catch {
        // Non-blocking Open Prices lookup
      }
      return results;
    };

    // 2. Gemini Google Search Grounding for today's food promos at this brand/store
    const fetchGroundedStoreDeals = async (): Promise<{
      deals: StorePromo[];
      groundingSources: Array<{ title: string; url: string }>;
      geminiError: string | null;
    }> => {
      if (!process.env.GEMINI_API_KEY) {
        return {
          deals: [],
          groundingSources: [],
          geminiError: "Recherche web en direct non configurée (clé serveur manquante).",
        };
      }

      try {
        const ai = getGemini();
        const locationContext = [storeName, city, rawPostal, country].filter(Boolean).join(", ");
        const prompt = `Nous sommes le ${dateLabel} (${todayIso}).
Recherche sur le web les promotions alimentaires actuelles du jour (catalogue, prospectus de la semaine en cours, offres anti-gaspi ou carte de fidélité) valables aujourd'hui chez l'enseigne "${brand}" (${locationContext}).

RÈGLES STRICTES :
1. UNIQUEMENT des produits ALIMENTAIRES du quotidien (fruits & légumes, boucherie/volaille, poissonnerie, fromages/produits laitiers, épicerie salée/sucrée, boulangerie, boissons). Zéro produit non-alimentaire.
2. Donne jusqu'à 8 promotions alimentaires réalistes et actuelles trouvées pour cette enseigne (${brand}) en devise ${currency}.
3. Réponds EXCLUSIVEMENT avec un objet JSON valide (sans texte ni bloc markdown autour) respectant ce format :
{
  "deals": [
    {
      "productName": "Nom précis du produit et format (ex: Filets de poulet 1 kg)",
      "brandName": "Marque ou gamme",
      "category": "Fruits & Légumes | Boucherie & Volaille | Crèmerie & Fromages | Épicerie | Boissons",
      "promoPrice": 6.49,
      "originalPrice": 8.99,
      "discountLabel": "-28%",
      "unitPriceLabel": "6,49 €/kg",
      "validUntil": "Offre du jour / Catalogue en cours"
    }
  ]
}`;

        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });

        const rawText = (response.text || "").trim();
        const cleaned = rawText
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();

        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { deals: [] };
        const rawDeals = Array.isArray(parsed.deals) ? parsed.deals : [];

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const groundingSources: Array<{ title: string; url: string }> = [];
        const seenUrls = new Set<string>();
        for (const chunk of chunks) {
          const uri = chunk?.web?.uri;
          const title = chunk?.web?.title;
          if (uri && !seenUrls.has(uri)) {
            seenUrls.add(uri);
            groundingSources.push({
              title: title || brand,
              url: uri,
            });
          }
        }

        const primarySourceUrl = groundingSources[0]?.url;

        const deals: StorePromo[] = rawDeals
          .filter(
            (d: any) =>
              d &&
              typeof d.productName === "string" &&
              d.productName.trim().length > 1 &&
              typeof d.promoPrice === "number" &&
              Number.isFinite(d.promoPrice) &&
              d.promoPrice > 0 &&
              d.promoPrice < 500
          )
          .slice(0, 8)
          .map((d: any, idx: number) => {
            const orig =
              typeof d.originalPrice === "number" &&
              Number.isFinite(d.originalPrice) &&
              d.originalPrice > d.promoPrice
                ? Math.round(d.originalPrice * 100) / 100
                : undefined;

            return {
              id: `today-${targetBrandToken}-${idx}-${todayIso}`,
              storeBrand: brand,
              storeName,
              productName: String(d.productName).trim().slice(0, 90),
              brandName:
                typeof d.brandName === "string" && d.brandName.trim()
                  ? d.brandName.trim().slice(0, 40)
                  : undefined,
              category:
                typeof d.category === "string" && d.category.trim()
                  ? d.category.trim().slice(0, 40)
                  : "Alimentaire",
              promoPrice: Math.round(d.promoPrice * 100) / 100,
              originalPrice: orig,
              discountLabel:
                typeof d.discountLabel === "string" && d.discountLabel.trim()
                  ? d.discountLabel.trim().slice(0, 24)
                  : orig
                  ? `-${Math.max(5, Math.round(((orig - d.promoPrice) / orig) * 100))}%`
                  : "Promo du jour",
              unitPriceLabel:
                typeof d.unitPriceLabel === "string" && d.unitPriceLabel.trim()
                  ? d.unitPriceLabel.trim().slice(0, 28)
                  : undefined,
              validUntil:
                typeof d.validUntil === "string" && d.validUntil.trim()
                  ? d.validUntil.trim().slice(0, 40)
                  : `Valable aujourd'hui (${now.toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                    })})`,
              source: groundingSources.length > 0 ? "Catalogue du jour" : "Promo du jour",
              sourceUrl: primarySourceUrl,
              isTodayPromo: true,
              dateRecorded: todayIso,
              city,
            };
          });

        return { deals, groundingSources: groundingSources.slice(0, 5), geminiError: null };
      } catch (err: any) {
        console.error("Store daily promos Gemini error:", err?.message || err);
        return {
          deals: [],
          groundingSources: [],
          geminiError: "Impossible d'interroger les offres web du jour pour le moment.",
        };
      }
    };

    const [openPricesDeals, grounded] = await Promise.all([
      fetchOpenPricesForStore(),
      fetchGroundedStoreDeals(),
    ]);

    const seenNames = new Set<string>();
    const combinedPromos: StorePromo[] = [];
    for (const promo of [...grounded.deals, ...openPricesDeals]) {
      const key = normalizeToken(promo.productName).slice(0, 24);
      if (key && seenNames.has(key)) continue;
      if (key) seenNames.add(key);
      combinedPromos.push(promo);
    }

    const payload = {
      brand,
      storeName,
      city,
      postalCode: rawPostal,
      countryCode: country,
      currency,
      dateLabel,
      openPricesCount: openPricesDeals.length,
      promos: combinedPromos,
      groundingSources: grounded.groundingSources,
      geminiError: grounded.geminiError,
    };

    if (combinedPromos.length > 0 && !grounded.geminiError) {
      storeDailyPromosCache.set(cacheKey, {
        expiresAt: Date.now() + 30 * 60 * 1000,
        payload,
      });
    }

    return res.json(payload);
  } catch (error) {
    console.error("Store promos error:", error);
    return res
      .status(500)
      .json({ error: "Erreur lors de la récupération des promotions du magasin." });
  }
});

// -------------------------------------------------------------
// Pantry Product Scanner (Gemini Vision + Open Food Facts Barcode)
// -------------------------------------------------------------
function classifyProductStorage(
  name: string,
  categoriesTags: string[] = [],
  storageConditions: string = ""
): { storageType: "placard" | "frigo" | "congelateur" | "epices"; storageReason: string } {
  const haystack = `${name} ${categoriesTags.join(" ")} ${storageConditions}`.toLowerCase();

  if (
    /frozen|surgel|glace|ice-cream|sorbet|cong[eé]l/.test(haystack)
  ) {
    return {
      storageType: "congelateur",
      storageReason: "Produit surgelé à conserver au congélateur (-18 °C).",
    };
  }

  if (
    /spice|épice|epice|herb|herbes|poivre|sel|paprika|curry|curcuma|cumin|cannelle|origan|thym|basilic séché|muscade|piment|condiment|moutarde|vinaigre|bouillon|sauce soja|arôme|aromate/.test(
      haystack
    )
  ) {
    return {
      storageType: "epices",
      storageReason: "Épice, aromate ou condiment classé dans Épices & Condiments.",
    };
  }

  if (
    /dairies|fresh|refrigerat|yaourt|yogurt|fromage|cheese|beurre|butter|crème fraîche|creme fraiche|lait frais|viande|meat|poulet|poultry|boeuf|porc|jambon|charcuterie|poisson|fish|saumon|oeuf|œuf|salade|légume frais|dessert frais|traiteur|conserver au frais|entre 0|entre 2|entre 4/.test(
      haystack
    )
  ) {
    return {
      storageType: "frigo",
      storageReason: "Produit frais ou réfrigéré à placer au réfrigérateur.",
    };
  }

  return {
    storageType: "placard",
    storageReason: "Produit d'épicerie sèche ou conserve adapté au placard.",
  };
}

function parseOpenFoodFactsQuantity(qtyStr?: string): { quantity: number; unit: string } {
  if (!qtyStr) return { quantity: 1, unit: "pièce" };
  const cleaned = qtyStr.trim().toLowerCase().replace(",", ".");
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l|pièce|pieces|pcs|unités)?/);
  if (!match) return { quantity: 1, unit: "pièce" };
  const value = parseFloat(match[1]);
  const rawUnit = match[2] || "pièce";
  const unitMap: Record<string, string> = {
    kg: "kg",
    g: "g",
    ml: "ml",
    cl: "cl",
    l: "l",
    pièce: "pièce",
    pieces: "pièce",
    pcs: "pièce",
    unités: "pièce",
  };
  return {
    quantity: Number.isFinite(value) && value > 0 ? value : 1,
    unit: unitMap[rawUnit] || "pièce",
  };
}

app.get("/api/pantry/barcode/:ean", async (req, res) => {
  try {
    const ean = (req.params.ean || "").replace(/\D/g, "");
    if (!ean || ean.length < 8) {
      return res.status(400).json({ error: "Code-barres EAN invalide (8 à 14 chiffres requis)." });
    }

    const offRes = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
        ean
      )}.json?fields=product_name,product_name_fr,brands,quantity,categories_tags,storage_conditions`,
      {
        headers: {
          "User-Agent": "EconomatApp/1.0 (contact@economat.app)",
        },
      }
    );

    if (!offRes.ok) {
      return res.status(404).json({ error: "Produit introuvable dans la base Open Food Facts." });
    }

    const data: any = await offRes.json();
    if (!data || data.status !== 1 || !data.product) {
      return res.status(404).json({
        error: `Aucun produit trouvé pour le code-barres ${ean}. Essayez plutôt la reconnaissance par photo.`,
      });
    }

    const p = data.product;
    const rawName = (p.product_name_fr || p.product_name || "").trim();
    if (!rawName) {
      return res.status(404).json({ error: "Nom du produit non renseigné pour ce code-barres." });
    }

    const { quantity, unit } = parseOpenFoodFactsQuantity(p.quantity);
    const { storageType, storageReason } = classifyProductStorage(
      rawName,
      Array.isArray(p.categories_tags) ? p.categories_tags : [],
      p.storage_conditions || ""
    );

    return res.json({
      success: true,
      product: {
        name: rawName,
        brand: p.brands ? String(p.brands).split(",")[0].trim() : "",
        quantity,
        unit,
        storageType,
        storageReason,
        barcode: ean,
        source: "Open Food Facts",
      },
    });
  } catch (error: any) {
    console.error("Error looking up barcode:", error);
    return res.status(500).json({
      error: "Impossible de consulter le code-barres pour le moment.",
    });
  }
});

app.post("/api/pantry/scan-product", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", language = "fr" } = req.body;
    if (!imageBase64 || typeof imageBase64 !== "string") {
      return res.status(400).json({ error: "L'image du produit est requise." });
    }

    const scanLangMap: Record<string, string> = {
      fr: "French",
      en: "English",
      no: "Norwegian",
      sv: "Swedish",
      de: "German",
      es: "Spanish",
      it: "Italian",
      pt: "Portuguese",
      nl: "Dutch",
      pl: "Polish",
    };
    const scanTargetLang = scanLangMap[String(language).toLowerCase().slice(0, 2)] || "French";

    const ai = getGemini();
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: `You are the smart pantry scanner for Économat.
Analyze this food product photo carefully and classify it into ONE of these exact 4 storage values:
- "placard": dry goods (pasta, rice, flour, sugar, cereals, coffee, biscuits, chocolate), unopened cans, oils, potatoes, onions, shelf-stable UHT milk.
- "frigo": fresh/refrigerated items (yogurt, butter, cheese, fresh milk, cream, fresh meat/fish, deli, eggs, fresh veggies/salads, chilled meals).
- "congelateur": frozen foods, ice cream, frozen veggies/meat/fish.
- "epices": spices, dried herbs, pepper, salt, curry, paprika, mustard, vinegar, stock cubes, condiments, seasonings.

Rules:
1. Give a clear, concise product name in ${scanTargetLang} (put brand in "brand").
2. Read or estimate quantity and pick a unit among: "g", "kg", "ml", "cl", "l", "pièce", "boîte".
3. If an expiration date is visible, format as YYYY-MM-DD in "expirationDate" (otherwise "").
4. If an EAN/UPC barcode is visible, include it in "barcode" (otherwise "").
5. Write a short 1-sentence explanation in ${scanTargetLang} in "storageReason" explaining why that storage spot is recommended.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            brand: { type: Type.STRING },
            quantity: { type: Type.NUMBER },
            unit: {
              type: Type.STRING,
              description: "Uniquement parmi: g, kg, ml, cl, l, pièce, boîte",
            },
            storageType: {
              type: Type.STRING,
              description: "Uniquement parmi: placard, frigo, congelateur, epices",
            },
            storageReason: { type: Type.STRING },
            expirationDate: { type: Type.STRING },
            barcode: { type: Type.STRING },
          },
          required: ["name", "quantity", "unit", "storageType", "storageReason"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const validStorages = ["placard", "frigo", "congelateur", "epices"];
    const validUnits = ["g", "kg", "ml", "cl", "l", "pièce", "boîte"];

    const normalizedStorage = validStorages.includes(parsed.storageType)
      ? parsed.storageType
      : classifyProductStorage(parsed.name || "").storageType;
    const normalizedUnit = validUnits.includes(parsed.unit) ? parsed.unit : "pièce";

    return res.json({
      success: true,
      product: {
        name: parsed.name || "Produit alimentaire",
        brand: parsed.brand || "",
        quantity: typeof parsed.quantity === "number" && parsed.quantity > 0 ? parsed.quantity : 1,
        unit: normalizedUnit,
        storageType: normalizedStorage,
        storageReason: parsed.storageReason || "Emplacement détecté automatiquement.",
        expirationDate: /^\d{4}-\d{2}-\d{2}$/.test(parsed.expirationDate || "")
          ? parsed.expirationDate
          : "",
        barcode: parsed.barcode || "",
        source: "Reconnaissance photo IA",
      },
    });
  } catch (error: any) {
    console.error("Error scanning pantry product:", error);
    return res.status(500).json({
      error: "Impossible de reconnaître le produit sur la photo : " + (error.message || error),
    });
  }
});

// -------------------------------------------------------------
// PWA Manifest, Digital Asset Links & Privacy Policy (PWABuilder & Play Console)
// -------------------------------------------------------------
function resolvePublicOrDistFile(...segments: string[]): string {
  const publicCandidate = path.join(process.cwd(), "public", ...segments);
  if (fs.existsSync(publicCandidate)) return publicCandidate;
  const distCandidate = path.join(process.cwd(), "dist", ...segments);
  if (fs.existsSync(distCandidate)) return distCandidate;
  return publicCandidate;
}

app.get(["/manifest.json", "/manifest.webmanifest"], (_req, res) => {
  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.sendFile(resolvePublicOrDistFile("manifest.json"));
});

function normalizeSha256Fingerprint(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, "").toUpperCase();
  if (/^([A-F0-9]{2}:){31}[A-F0-9]{2}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^[A-F0-9]{64}$/.test(cleaned)) {
    return cleaned.match(/.{2}/g)?.join(":") || null;
  }
  return null;
}

app.get(["/.well-known/assetlinks.json", "/api/.well-known/assetlinks.json"], (_req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=300");

  const envPackage = process.env.TWA_PACKAGE_NAME?.trim() || "app.economat.twa";
  const envFingerprints = (process.env.TWA_SHA256_FINGERPRINTS || "")
    .split(/[,;\n]+/)
    .map(normalizeSha256Fingerprint)
    .filter((fp): fp is string => Boolean(fp));

  if (envFingerprints.length > 0) {
    return res.json([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: envPackage,
          sha256_cert_fingerprints: envFingerprints,
        },
      },
    ]);
  }

  const filePath = resolvePublicOrDistFile(".well-known", "assetlinks.json");
  if (fs.existsSync(filePath)) {
    return res.sendFile(filePath);
  }

  return res.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: envPackage,
        sha256_cert_fingerprints: [
          "00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00",
        ],
      },
    },
  ]);
});

app.get(["/privacy-policy", "/privacy-policy.html"], (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.sendFile(resolvePublicOrDistFile("privacy-policy.html"));
});

// -------------------------------------------------------------
// Vite middleware / Static serving
// -------------------------------------------------------------
export { app };

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Économat] Server running on http://0.0.0.0:${PORT}`);
  });
}

const isServerlessRuntime = Boolean(
  process.env.NETLIFY ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT
);

if (!isServerlessRuntime) {
  startServer();
}
