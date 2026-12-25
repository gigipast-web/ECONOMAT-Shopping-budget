import type { AppLanguage } from './translations';
import type { SubscriptionPlan, SubscriptionTier } from '../types';

interface LocalizedPlanCopy {
  name: string;
  badge: string;
  tagline: string;
  description: string;
  features: string[];
}

export const LOCALIZED_CLUB_PLANS: Record<SubscriptionTier, Record<AppLanguage, LocalizedPlanCopy>> = {
  free: {
    fr: {
      name: 'Formule Découverte',
      badge: 'Gratuit',
      tagline: 'L’essentiel pour débuter ses économies',
      description: 'Accédez au comparateur de base pour 2 recettes et suivez vos dépenses de cuisine.',
      features: [
        'Comparateur multi-enseignes',
        'Jusqu’à 2 recettes simultanées dans le panier',
        'Calculateur du coût énergétique de cuisson',
        'Gestion de placard basique (jusqu’à 15 articles)',
        'Mises à jour des prix standards',
      ],
    },
    en: {
      name: 'Discovery Plan',
      badge: 'Free',
      tagline: 'The essentials to start saving',
      description: 'Access the basic comparator for 2 recipes and track your cooking costs.',
      features: [
        'Multi-store price comparator',
        'Up to 2 recipes at once in your basket',
        'Cooking energy cost calculator',
        'Basic pantry tracking (up to 15 items)',
        'Standard price updates',
      ],
    },
    no: {
      name: 'Grunnpakke',
      badge: 'Gratis',
      tagline: 'Det viktigste for å begynne å spare',
      description: 'Få tilgang til sammenligning av 2 oppskrifter og oversikt over kokekostnader.',
      features: [
        'Prissammenligning mellom kjeder',
        'Opptil 2 oppskrifter samtidig i kurven',
        'Energikalkulator for matlaging',
        'Enkel spiskammeroversikt (opptil 15 varer)',
        'Standard prisoppdateringer',
      ],
    },
    sv: {
      name: 'Basplan',
      badge: 'Gratis',
      tagline: 'Det viktigaste för att börja spara',
      description: 'Jämför upp till 2 recept och håll koll på dina tillagningskostnader.',
      features: [
        'Prisjämförelse mellan butiker',
        'Upp till 2 recept samtidigt i korgen',
        'Energikalkylator för matlagning',
        'Enkel skafferihantering (upp till 15 varor)',
        'Standarduppdatering av priser',
      ],
    },
    de: {
      name: 'Basis-Tarif',
      badge: 'Kostenlos',
      tagline: 'Alles Wichtige für den Sparstart',
      description: 'Vergleiche 2 Rezepte und behalte deine Kochkosten im Blick.',
      features: [
        'Multi-Markt-Preisvergleich',
        'Bis zu 2 Rezepte gleichzeitig im Warenkorb',
        'Energiekostenrechner fürs Kochen',
        'Einfache Vorratsverwaltung (bis 15 Artikel)',
        'Standard-Preisaktualisierungen',
      ],
    },
    es: {
      name: 'Plan Descubrimiento',
      badge: 'Gratis',
      tagline: 'Lo esencial para empezar a ahorrar',
      description: 'Accede al comparador básico para 2 recetas y controla tus gastos de cocina.',
      features: [
        'Comparador multi-supermercado',
        'Hasta 2 recetas simultáneas en la cesta',
        'Calculadora de coste energético de cocción',
        'Gestión básica de despensa (hasta 15 artículos)',
        'Actualizaciones de precios estándar',
      ],
    },
    it: {
      name: 'Piano Scoperta',
      badge: 'Gratuito',
      tagline: 'L’essenziale per iniziare a risparmiare',
      description: 'Accedi al comparatore base per 2 ricette e monitora le spese di cottura.',
      features: [
        'Comparatore multi-supermercato',
        'Fino a 2 ricette insieme nel carrello',
        'Calcolatore del costo energetico di cottura',
        'Gestione dispensa base (fino a 15 articoli)',
        'Aggiornamenti prezzi standard',
      ],
    },
    pt: {
      name: 'Plano Descoberta',
      badge: 'Grátis',
      tagline: 'O essencial para começar a poupar',
      description: 'Aceda ao comparador básico para 2 receitas e acompanhe os custos de cozinha.',
      features: [
        'Comparador multi-supermercado',
        'Até 2 receitas em simultâneo no cesto',
        'Calculadora de custo energético de cozedura',
        'Gestão básica de despensa (até 15 artigos)',
        'Atualizações de preços padrão',
      ],
    },
    nl: {
      name: 'Basisplan',
      badge: 'Gratis',
      tagline: 'De basis om te beginnen met besparen',
      description: 'Vergelijk tot 2 recepten en volg je kookkosten.',
      features: [
        'Prijsvergelijker tussen supermarkten',
        'Tot 2 recepten tegelijk in je mandje',
        'Energiekostencalculator voor koken',
        'Basis voorraadbeheer (tot 15 artikelen)',
        'Standaard prijsupdates',
      ],
    },
    pl: {
      name: 'Plan Startowy',
      badge: 'Bezpłatny',
      tagline: 'Podstawy, by zacząć oszczędzać',
      description: 'Korzystaj z porównywarki dla 2 przepisów i śledź koszty gotowania.',
      features: [
        'Porównywarka wielu sklepów',
        'Do 2 przepisów naraz w koszyku',
        'Kalkulator kosztów energii gotowania',
        'Podstawowa spiżarnia (do 15 produktów)',
        'Standardowe aktualizacje cen',
      ],
    },
  },
  club_premium: {
    fr: {
      name: 'Économat Club Premium',
      badge: 'Le plus populaire ⭐',
      tagline: 'Rentabilisé dès votre 1er plein de courses !',
      description: 'La solution complète pour traquer les prix au kilo, mutualiser ses ingrédients et générer des menus sans gaspiller.',
      features: [
        'Paniers multi-recettes illimités (comparer toute la semaine)',
        'Générateur de menus selon votre budget sans limite',
        'Optimisation intelligente des trajets entre magasins',
        'Détecteur de formats familiaux & promotions locales',
        'Export direct de vos listes de courses',
        'Module anti-gaspillage avec déduction automatique du placard',
        'Badge Membre Club & support prioritaire 7j/7',
      ],
    },
    en: {
      name: 'Économat Club Premium',
      badge: 'Most popular ⭐',
      tagline: 'Pays for itself on your very first shop!',
      description: 'The complete toolkit to track unit prices, share ingredients across meals, and plan zero-waste menus.',
      features: [
        'Unlimited multi-recipe baskets (compare your whole week)',
        'Unlimited budget meal plan generator',
        'Smart routing across nearby supermarkets',
        'Family-pack & local promotion detector',
        'Direct shopping list export & print',
        'Anti-waste tools with automatic pantry deduction',
        'Club Member badge & priority 7/7 support',
      ],
    },
    no: {
      name: 'Économat Club Premium',
      badge: 'Mest populær ⭐',
      tagline: 'Lønner seg fra første storhandel!',
      description: 'Den komplette løsningen for kilopris, smarte handlelister og menyer uten matsvinn.',
      features: [
        'Ubegrensede handlekurver med flere oppskrifter',
        'Ubegrenset budsjettplanlegger for menyer',
        'Smart ruteplanlegging mellom butikker',
        'Varsler om familiepakninger og lokale tilbud',
        'Direkte eksport og utskrift av handlelister',
        'Matsvinnverktøy med automatisk trekk fra lager',
        'Klubbmedlem-merke og prioritert støtte',
      ],
    },
    sv: {
      name: 'Économat Club Premium',
      badge: 'Mest populär ⭐',
      tagline: 'Betalar sig redan vid första storhandlingen!',
      description: 'Hela verktygslådan för jämförpris, smarta inköpslistor och menyer utan svinn.',
      features: [
        'Obegränsade korgar med flera recept',
        'Obegränsad budgetmenygenerator',
        'Smart vägplanering mellan butiker',
        'Upptäckt av storpack och lokala kampanjer',
        'Direkt export och utskrift av inköpslistor',
        'Svinnskydd med automatiskt avdrag från skafferiet',
        'Klubbmedlemsbadge & prioriterad support',
      ],
    },
    de: {
      name: 'Économat Club Premium',
      badge: 'Am beliebtesten ⭐',
      tagline: 'Zahlt sich schon beim ersten Einkauf aus!',
      description: 'Die Komplettlösung für Grundpreise, geteilte Zutaten und Menüs ohne Lebensmittelverschwendung.',
      features: [
        'Unbegrenzte Multi-Rezept-Warenkörbe',
        'Unbegrenzter Budget-Menüplaner',
        'Clevere Routenoptimierung zwischen Märkten',
        'Erkennung von Familienpackungen & lokalen Angeboten',
        'Direkter Export & Druck von Einkaufslisten',
        'Anti-Food-Waste mit automatischem Vorratsabzug',
        'Club-Abzeichen & vorrangiger Support',
      ],
    },
    es: {
      name: 'Économat Club Premium',
      badge: 'Más popular ⭐',
      tagline: '¡Amortizado desde tu primera compra!',
      description: 'La solución completa para controlar precios por kilo, compartir ingredientes y evitar el desperdicio.',
      features: [
        'Cestas multirreceta ilimitadas (toda la semana)',
        'Generador ilimitado de menús según presupuesto',
        'Optimización inteligente de rutas entre tiendas',
        'Detector de formatos familiares y ofertas locales',
        'Exportación e impresión directa de listas',
        'Módulo antidesperdicio con descuento automático de despensa',
        'Insignia de miembro y soporte prioritario',
      ],
    },
    it: {
      name: 'Économat Club Premium',
      badge: 'Il più scelto ⭐',
      tagline: 'Ripagato già dalla prima spesa!',
      description: 'La soluzione completa per monitorare prezzi al chilo, condividere ingredienti e ridurre gli sprechi.',
      features: [
        'Carrelli multi-ricetta illimitati (tutta la settimana)',
        'Generatore illimitato di menù su budget',
        'Ottimizzazione percorsi tra supermercati',
        'Rilevamento formati famiglia e offerte locali',
        'Esportazione e stampa diretta delle liste',
        'Antispreco con scarico automatico dalla dispensa',
        'Badge membro Club e supporto prioritario',
      ],
    },
    pt: {
      name: 'Économat Club Premium',
      badge: 'Mais popular ⭐',
      tagline: 'Rentabilizado logo nas primeiras compras!',
      description: 'A solução completa para acompanhar preços ao quilo, partilhar ingredientes e evitar desperdício.',
      features: [
        'Cestos multi-receita ilimitados (toda a semana)',
        'Gerador ilimitado de menus por orçamento',
        'Otimização inteligente de percursos entre lojas',
        'Deteção de embalagens familiares e promoções locais',
        'Exportação e impressão direta de listas',
        'Antidesperdício com dedução automática da despensa',
        'Emblema de membro e apoio prioritário',
      ],
    },
    nl: {
      name: 'Économat Club Premium',
      badge: 'Meest gekozen ⭐',
      tagline: 'Terugverdiend bij je eerste weekboodschappen!',
      description: 'De complete oplossing voor kiloprijzen, gedeelde ingrediënten en menu’s zonder verspilling.',
      features: [
        'Onbeperkte multi-recept mandjes',
        'Onbeperkte budget-menugenerator',
        'Slimme routeplanning tussen supermarkten',
        'Detectie van voordeelverpakkingen & lokale deals',
        'Direct exporteren & printen van boodschappenlijsten',
        'Anti-verspilling met automatische voorraadaftrek',
        'Clublid-badge & voorrang bij support',
      ],
    },
    pl: {
      name: 'Économat Club Premium',
      badge: 'Najpopularniejszy ⭐',
      tagline: 'Zwraca się już przy pierwszych zakupach!',
      description: 'Pełny zestaw narzędzi do porównywania cen za kg, łączenia składników i planowania bez marnowania.',
      features: [
        'Nielimitowane koszyki z wieloma przepisami',
        'Nielimitowany generator jadłospisów na budżet',
        'Inteligentna optymalizacja trasy między sklepami',
        'Wykrywanie dużych opakowań i lokalnych promocji',
        'Bezpośredni eksport i wydruk list zakupów',
        'Moduł zero waste z automatycznym odliczaniem zapasów',
        'Odznaka członka Klubu i priorytetowe wsparcie',
      ],
    },
  },
  club_family: {
    fr: {
      name: 'Club Famille & Batch Cooking',
      badge: 'Idéal foyers 3+ personnes',
      tagline: 'Idéal pour cuisiner en grande quantité et stocker malin',
      description: 'Pensé pour les familles et amateurs de batch cooking voulant diviser la charge mentale et le budget courses.',
      features: [
        'Tout le forfait Club Premium inclus',
        'Gestion multi-profils du foyer (jusqu’à 6 personnes)',
        'Outils Batch Cooking & suivi de congélation',
        'Synchronisation familiale du placard en temps réel',
        'Export imprimable des feuilles de route de courses',
        'Support prioritaire dédié budget & organisation',
      ],
    },
    en: {
      name: 'Family & Batch Cooking Club',
      badge: 'Best for 3+ households',
      tagline: 'Built for cooking in bulk and smart storage',
      description: 'Designed for families and batch-cooking fans who want to cut mental load and grocery bills.',
      features: [
        'Everything in Club Premium included',
        'Multi-profile household management (up to 6 people)',
        'Batch cooking planner & freezer tracking',
        'Real-time shared family pantry sync',
        'Printable route sheets for weekly shopping',
        'Dedicated priority budget & meal support',
      ],
    },
    no: {
      name: 'Familie & Batch Cooking-klubb',
      badge: 'Ideell for 3+ personer',
      tagline: 'Perfekt for storkoking og smart oppbevaring',
      description: 'Laget for familier og alle som vil senke både stress og matbudsjett.',
      features: [
        'Alt fra Club Premium inkludert',
        'Flere profiler i husstanden (opptil 6 personer)',
        'Batch cooking-planlegger og fryseoversikt',
        'Delt spiskammer i sanntid',
        'Utskrivbare handlelister og ruter',
        'Prioritert støtte for budsjett og planlegging',
      ],
    },
    sv: {
      name: 'Familj & Batch Cooking-klubb',
      badge: 'Bäst för 3+ personer',
      tagline: 'Perfekt för storkok och smart förvaring',
      description: 'Skapad för familjer som vill minska både vardagsstress och matkostnader.',
      features: [
        'Allt i Club Premium ingår',
        'Flera profiler i hushållet (upp till 6 personer)',
        'Batch cooking-verktyg och fryskoll',
        'Delat skafferi i realtid',
        'Utskrivbara körscheman för veckohandlingen',
        'Prioriterad support för budget & planering',
      ],
    },
    de: {
      name: 'Familie & Batch-Cooking Club',
      badge: 'Ideal ab 3 Personen',
      tagline: 'Optimal für Vorkochen und clevere Vorratshaltung',
      description: 'Für Familien, die Stress reduzieren und das Haushaltsbudget spürbar entlasten möchten.',
      features: [
        'Alles aus Club Premium inklusive',
        'Haushaltsprofile für bis zu 6 Personen',
        'Batch-Cooking-Planer & Gefrierübersicht',
        'Geteilter Familienvorrat in Echtzeit',
        'Druckbare Einkaufsrouten & Listen',
        'Bevorzugter Budget- & Planungssupport',
      ],
    },
    es: {
      name: 'Club Familia y Batch Cooking',
      badge: 'Ideal hogares 3+',
      tagline: 'Pensado para cocinar en cantidad y almacenar mejor',
      description: 'Diseñado para familias que quieren reducir el estrés semanal y ahorrar en la compra.',
      features: [
        'Todo lo incluido en Club Premium',
        'Varios perfiles del hogar (hasta 6 personas)',
        'Planificador de batch cooking y congelación',
        'Despensa familiar sincronizada en tiempo real',
        'Hojas imprimibles para organizar la compra',
        'Soporte prioritario de presupuesto',
      ],
    },
    it: {
      name: 'Club Famiglia & Batch Cooking',
      badge: 'Ideale per 3+ persone',
      tagline: 'Pensato per cucinare in quantità e conservare al meglio',
      description: 'Ideato per le famiglie che vogliono risparmiare tempo, stress e budget spesa.',
      features: [
        'Tutto ciò che include Club Premium',
        'Profili famiglia multipli (fino a 6 persone)',
        'Strumenti batch cooking e gestione freezer',
        'Dispensa familiare sincronizzata in tempo reale',
        'Schede stampabili per organizzare la spesa',
        'Supporto prioritario dedicato al budget',
      ],
    },
    pt: {
      name: 'Clube Família & Batch Cooking',
      badge: 'Ideal para 3+ pessoas',
      tagline: 'Ideal para cozinhar em quantidade e conservar bem',
      description: 'Feito para famílias que pretendem poupar tempo, esforço e orçamento nas compras.',
      features: [
        'Tudo o que o Club Premium inclui',
        'Múltiplos perfis familiares (até 6 pessoas)',
        'Planeamento batch cooking e congelação',
        'Despensa familiar sincronizada em tempo real',
        'Folhas imprimíveis de apoio às compras',
        'Apoio prioritário dedicado ao orçamento',
      ],
    },
    nl: {
      name: 'Familie & Batch Cooking Club',
      badge: 'Ideaal voor 3+ personen',
      tagline: 'Gemaakt voor groot koken en slim bewaren',
      description: 'Ontworpen voor gezinnen die minder stress en lagere boodschappenkosten willen.',
      features: [
        'Alles uit Club Premium inbegrepen',
        'Meerdere gezinsprofielen (tot 6 personen)',
        'Batch cooking-planner & vriezeroverzicht',
        'Gedeelde gezinsvoorraad in realtime',
        'Printbare routes voor de weekboodschappen',
        'Prioritaire budget- en planningsondersteuning',
      ],
    },
    pl: {
      name: 'Klub Rodzina & Batch Cooking',
      badge: 'Idealny dla 3+ osób',
      tagline: 'Stworzony do gotowania na zapas i mądrego przechowywania',
      description: 'Dla rodzin, które chcą zmniejszyć codzienny stres i rachunki za zakupy.',
      features: [
        'Wszystko z planu Club Premium',
        'Profile domowników (do 6 osób)',
        'Planer batch cooking i kontrola zamrażarki',
        'Wspólna spiżarnia w czasie rzeczywistym',
        'Listy i trasy zakupowe do druku',
        'Priorytetowe wsparcie budżetowe',
      ],
    },
  },
};

export interface LocalizedTestimonial {
  name: string;
  role: string;
  savings: string;
  quote: string;
}

export const LOCALIZED_CLUB_TESTIMONIALS: Record<AppLanguage, LocalizedTestimonial[]> = {
  fr: [
    { name: 'Sophie & Marc', role: 'Famille de 4 personnes (Rennes)', savings: '82 € économisés / mois', quote: 'En comparant notre panier de la semaine grâce au Club, on a réduit notre ticket sans rien changer à ce qu’on mange.' },
    { name: 'Thomas V.', role: 'Étudiant & Cuisinier (Lyon)', savings: '35 € économisés le 1er mois', quote: 'L’abonnement annuel est remboursé dès mon premier passage en magasin en évitant les formats trop chers.' },
    { name: 'Amina B.', role: 'Adepte du Batch Cooking (Lille)', savings: '110 € d’économies / mois', quote: 'Le générateur anti-gaspillage qui réutilise le placard et estime le coût de cuisson est une pépite.' },
  ],
  en: [
    { name: 'Sophie & Marc', role: 'Family of 4', savings: '€82 saved / month', quote: 'Comparing our weekly basket with the Club lowered our bill without changing what we love to eat.' },
    { name: 'Thomas V.', role: 'Student & home cook', savings: '€35 saved month 1', quote: 'The annual plan paid for itself on my very first shop by avoiding overpriced small packs.' },
    { name: 'Amina B.', role: 'Batch cooking fan', savings: '€110 saved / month', quote: 'The anti-waste planner that reuses pantry stock and tracks cooking energy is brilliant.' },
  ],
  no: [
    { name: 'Sophie & Marc', role: 'Familie på 4', savings: '82 € spart / mnd', quote: 'Ved å sammenligne ukeshandelen i Klubben fikk vi lavere kvittering uten å endre menyen.' },
    { name: 'Thomas V.', role: 'Student', savings: '35 € spart første mnd', quote: 'Årsabonnementet lønte seg på første handletur fordi jeg slapp dyre småpakker.' },
    { name: 'Amina B.', role: 'Batch cooking-entusiast', savings: '110 € spart / mnd', quote: 'Matsvinnverktøyet som bruker opp det vi har i skapet og beregner strømforbruk er gull verdt.' },
  ],
  sv: [
    { name: 'Sophie & Marc', role: 'Familj på 4', savings: '82 € sparat / mån', quote: 'Genom att jämföra veckokorgen sänkte vi matkostnaden utan att ändra vad vi äter.' },
    { name: 'Thomas V.', role: 'Student', savings: '35 € sparat första mån', quote: 'Årsplanen betalade sig direkt genom att undvika dyra småförpackningar.' },
    { name: 'Amina B.', role: 'Batch cooking-fan', savings: '110 € sparat / mån', quote: 'Svinnskyddet som utnyttjar skafferiet och räknar ut energikostnaden är fantastiskt.' },
  ],
  de: [
    { name: 'Sophie & Marc', role: '4-köpfige Familie', savings: '82 € gespart / Monat', quote: 'Durch den Wochenkorb-Vergleich zahlen wir weniger, ohne unsere Lieblingsgerichte zu ändern.' },
    { name: 'Thomas V.', role: 'Student & Hobbykoch', savings: '35 € im 1. Monat gespart', quote: 'Das Jahresabo war schon beim ersten Einkauf wieder drin, weil teure Kleinpackungen auffallen.' },
    { name: 'Amina B.', role: 'Batch-Cooking-Fan', savings: '110 € gespart / Monat', quote: 'Der Anti-Food-Waste-Planer mit Vorratsabzug und Kochkostenrechner ist ein echtes Highlight.' },
  ],
  es: [
    { name: 'Sophie & Marc', role: 'Familia de 4', savings: '82 € ahorrados / mes', quote: 'Comparando nuestra cesta semanal bajamos el ticket sin cambiar lo que comemos.' },
    { name: 'Thomas V.', role: 'Estudiante', savings: '35 € el primer mes', quote: 'La cuota anual se amortizó en mi primera compra al evitar envases caros.' },
    { name: 'Amina B.', role: 'Fan del batch cooking', savings: '110 € ahorrados / mes', quote: 'El módulo antidesperdicio que reutiliza la despensa y calcula la energía es genial.' },
  ],
  it: [
    { name: 'Sophie & Marc', role: 'Famiglia di 4', savings: '82 € risparmiati / mese', quote: 'Confrontando il carrello settimanale abbiamo abbassato lo scontrino senza cambiare menù.' },
    { name: 'Thomas V.', role: 'Studente', savings: '35 € il primo mese', quote: 'L’abbonamento annuale si è ripagato alla prima spesa evitando le confezioni piccole più care.' },
    { name: 'Amina B.', role: 'Appassionata di batch cooking', savings: '110 € risparmiati / mese', quote: 'L’antispreco che riutilizza la dispensa e stima il costo di cottura è utilissimo.' },
  ],
  pt: [
    { name: 'Sophie & Marc', role: 'Família de 4', savings: '82 € poupados / mês', quote: 'Ao comparar o cesto semanal reduzimos a fatura sem mudar aquilo que comemos.' },
    { name: 'Thomas V.', role: 'Estudante', savings: '35 € no 1.º mês', quote: 'O plano anual compensou logo nas primeiras compras ao evitar embalagens mais caras.' },
    { name: 'Amina B.', role: 'Fã de batch cooking', savings: '110 € poupados / mês', quote: 'O módulo antidesperdício que aproveita a despensa e estima o custo de cozedura é ótimo.' },
  ],
  nl: [
    { name: 'Sophie & Marc', role: 'Gezin van 4', savings: '82 € bespaard / maand', quote: 'Door onze weekboodschappen te vergelijken betalen we minder voor dezelfde maaltijden.' },
    { name: 'Thomas V.', role: 'Student', savings: '35 € in maand 1', quote: 'Het jaarabonnement had ik na één bezoek terugverdiend door dure kleinverpakkingen te mijden.' },
    { name: 'Amina B.', role: 'Batch cooking-fan', savings: '110 € bespaard / maand', quote: 'De anti-verspillingsplanner met voorraadaftrek en kookkosten is echt top.' },
  ],
  pl: [
    { name: 'Sophie & Marc', role: 'Rodzina 4-osobowa', savings: '82 € oszczędności / mies.', quote: 'Porównując tygodniowy koszyk płacimy mniej, nie zmieniając ulubionych posiłków.' },
    { name: 'Thomas V.', role: 'Student', savings: '35 € w 1. miesiącu', quote: 'Plan roczny zwrócił się już przy pierwszych zakupach dzięki unikaniu drogich małych opakowań.' },
    { name: 'Amina B.', role: 'Fanka batch cookingu', savings: '110 € oszczędności / mies.', quote: 'Moduł zero waste wykorzystujący zapasy i liczący koszty energii jest świetny.' },
  ],
};

export interface LocalizedFaq {
  question: string;
  answer: string;
}

export const LOCALIZED_CLUB_FAQS: Record<AppLanguage, LocalizedFaq[]> = {
  fr: [
    { question: 'Puis-je tester l’abonnement gratuitement ?', answer: 'Oui ! Tous les abonnements Club incluent 14 jours d’essai. Vous pouvez annuler en un clic sans aucun frais.' },
    { question: 'Comment l’abonnement est-il rentabilisé ?', answer: 'En comparant le prix au kilo, en mutualisant vos ingrédients sur la semaine et en choisissant l’enseigne la moins chère.' },
    { question: 'Puis-je résilier à tout moment ?', answer: 'Absolument, nos offres sont sans engagement. Le renouvellement automatique s’arrête en un clic depuis votre profil.' },
    { question: 'Les prix des magasins sont-ils réels ?', answer: 'Nous combinons les relevés collaboratifs Open Prices et les références locales pour estimer votre panier autour de votre zone.' },
  ],
  en: [
    { question: 'Can I try the subscription for free?', answer: 'Yes! Every Club plan includes a 14-day trial. You can cancel anytime in one click with no extra fee.' },
    { question: 'How does the plan pay for itself?', answer: 'By comparing unit prices, reusing ingredients across the week, and automatically highlighting the cheapest store.' },
    { question: 'Can I cancel at any time?', answer: 'Absolutely — no commitment. Turn off auto-renewal in one click right from your profile.' },
    { question: 'Are store prices real?', answer: 'We combine community-sourced Open Prices data and local benchmarks to estimate baskets around your location.' },
  ],
  no: [
    { question: 'Kan jeg teste abonnementet gratis?', answer: 'Ja! Alle Klubb-planer inkluderer 14 dagers prøveperiode og kan sies opp med ett klikk.' },
    { question: 'Hvordan lønner abonnementet seg?', answer: 'Ved å sammenligne kilopris, gjenbruke ingredienser og velge billigste butikk for handlekurven.' },
    { question: 'Kan jeg avslutte når som helst?', answer: 'Ja, uten bindingstid. Slå av automatisk fornyelse fra profilen din.' },
    { question: 'Er butikkprisene ekte?', answer: 'Vi kombinerer Open Prices og lokale prisreferanser for å beregne kurven i ditt område.' },
  ],
  sv: [
    { question: 'Kan jag testa prenumerationen gratis?', answer: 'Ja! Alla Klubb-planer har 14 dagars provperiod och kan sägas upp med ett klick.' },
    { question: 'Hur lönar sig planen?', answer: 'Genom jämförpriser, smart ingrediensplanering och automatiskt val av billigaste butik.' },
    { question: 'Kan jag avsluta när som helst?', answer: 'Självklart, ingen bindningstid. Stäng av förnyelsen direkt i din profil.' },
    { question: 'Är butikspriserna verkliga?', answer: 'Vi kombinerar Open Prices och lokala referenser för att uppskatta korgen i ditt område.' },
  ],
  de: [
    { question: 'Kann ich das Abo kostenlos testen?', answer: 'Ja! Jeder Club-Tarif enthält eine 14-tägige Testphase und ist mit einem Klick kündbar.' },
    { question: 'Wie rechnet sich der Beitrag?', answer: 'Durch Grundpreisvergleich, clevere Zutatenplanung und automatische Wahl des günstigsten Markts.' },
    { question: 'Kann ich jederzeit kündigen?', answer: 'Ja, ohne Mindestlaufzeit. Du kannst die Verlängerung jederzeit im Profil beenden.' },
    { question: 'Sind die Marktpreise echt?', answer: 'Wir kombinieren Open Prices und lokale Richtwerte für eine realistische Warenkorbschätzung.' },
  ],
  es: [
    { question: '¿Puedo probar la suscripción gratis?', answer: '¡Sí! Todos los planes Club incluyen 14 días de prueba y puedes cancelar en un clic sin coste.' },
    { question: '¿Cómo se amortiza la cuota?', answer: 'Comparando precios por kilo, compartiendo ingredientes y eligiendo el supermercado más barato.' },
    { question: '¿Puedo cancelar en cualquier momento?', answer: 'Claro, sin permanencia. Desactiva la renovación desde tu perfil en un clic.' },
    { question: '¿Los precios son reales?', answer: 'Combinamos datos colaborativos de Open Prices y referencias locales para estimar tu cesta.' },
  ],
  it: [
    { question: 'Posso provare l’abbonamento gratis?', answer: 'Sì! Tutti i piani Club offrono 14 giorni di prova e puoi disdire in un clic senza costi.' },
    { question: 'Come si ripaga l’abbonamento?', answer: 'Confrontando i prezzi al chilo, condividendo gli ingredienti e scegliendo il negozio più conveniente.' },
    { question: 'Posso disdire in qualsiasi momento?', answer: 'Certamente, nessun vincolo. Disattiva il rinnovo automatico dal profilo.' },
    { question: 'I prezzi dei negozi sono reali?', answer: 'Combiniamo Open Prices e riferimenti locali per stimare il carrello nella tua zona.' },
  ],
  pt: [
    { question: 'Posso testar a subscrição gratuitamente?', answer: 'Sim! Todos os planos Clube incluem 14 dias de teste e cancelamento num clique sem custos.' },
    { question: 'Como compensa a mensalidade?', answer: 'Comparando preços ao quilo, reutilizando ingredientes e escolhendo a loja mais barata.' },
    { question: 'Posso cancelar a qualquer momento?', answer: 'Sem dúvida, sem fidelização. Desative a renovação no seu perfil.' },
    { question: 'Os preços das lojas são reais?', answer: 'Combinamos Open Prices e referências locais para estimar o cesto na sua zona.' },
  ],
  nl: [
    { question: 'Kan ik het abonnement gratis testen?', answer: 'Ja! Elk Club-abonnement heeft 14 dagen proefperiode en is met één klik opzegbaar.' },
    { question: 'Hoe verdien ik het terug?', answer: 'Door kiloprijzen te vergelijken, ingrediënten slim te delen en de goedkoopste winkel te kiezen.' },
    { question: 'Kan ik altijd opzeggen?', answer: 'Zeker, zonder verplichting. Zet automatisch verlengen uit in je profiel.' },
    { question: 'Zijn de winkelprijzen echt?', answer: 'We combineren Open Prices en lokale referenties om je mandje in jouw regio te schatten.' },
  ],
  pl: [
    { question: 'Czy mogę przetestować plan za darmo?', answer: 'Tak! Każdy plan Klubu obejmuje 14 dni okresu próbnego z możliwością anulowania jednym kliknięciem.' },
    { question: 'Jak zwraca się subskrypcja?', answer: 'Dzięki porównywaniu cen za kg, łączeniu składników i wyborowi najtańszego sklepu.' },
    { question: 'Czy mogę zrezygnować w dowolnej chwili?', answer: 'Oczywiście, bez zobowiązań. Wyłącz odnawianie w swoim profilu.' },
    { question: 'Czy ceny w sklepach są prawdziwe?', answer: 'Łączymy dane społecznościowe Open Prices i lokalne ceny referencyjne dla Twojej okolicy.' },
  ],
};

export function getLocalizedClubPlan(plan: SubscriptionPlan, lang: AppLanguage): SubscriptionPlan {
  const copy = LOCALIZED_CLUB_PLANS[plan.id]?.[lang] || LOCALIZED_CLUB_PLANS[plan.id]?.en;
  if (!copy) return plan;
  return {
    ...plan,
    name: copy.name,
    badge: copy.badge,
    tagline: copy.tagline,
    description: copy.description,
    features: copy.features,
  };
}
