import { Recipe } from '../types';
import { AppLanguage } from './translations';

interface RecipeText {
  title: string;
  description: string;
}

type NonFrenchLanguage = Exclude<AppLanguage, 'fr'>;

export const LANGUAGE_INTL_LOCALE: Record<AppLanguage, string> = {
  fr: 'fr-FR',
  en: 'en-GB',
  no: 'nb-NO',
  sv: 'sv-SE',
  de: 'de-DE',
  es: 'es-ES',
  it: 'it-IT',
  pt: 'pt-PT',
  nl: 'nl-NL',
  pl: 'pl-PL',
};

const CATEGORY_LABELS: Record<NonFrenchLanguage, Record<string, string>> = {
  en: {
    Familial: 'Family',
    'Plat complet': 'One-pot meal',
    Économique: 'Budget',
    Rapide: 'Quick',
    Végétarien: 'Vegetarian',
    Équilibré: 'Balanced',
    starter: 'Starter',
    cheese: 'Cheese',
    dessert: 'Dessert',
  },
  no: {
    Familial: 'Familie',
    'Plat complet': 'Alt-i-ett',
    Économique: 'Budsjett',
    Rapide: 'Rask',
    Végétarien: 'Vegetar',
    Équilibré: 'Balansert',
    starter: 'Forrett',
    cheese: 'Ost',
    dessert: 'Dessert',
  },
  sv: {
    Familial: 'Familj',
    'Plat complet': 'Helrätt',
    Économique: 'Budget',
    Rapide: 'Snabb',
    Végétarien: 'Vegetarisk',
    Équilibré: 'Balanserad',
    starter: 'Förrätt',
    cheese: 'Ost',
    dessert: 'Efterrätt',
  },
  de: {
    Familial: 'Familie',
    'Plat complet': 'Vollwertig',
    Économique: 'Günstig',
    Rapide: 'Schnell',
    Végétarien: 'Vegetarisch',
    Équilibré: 'Ausgewogen',
    starter: 'Vorspeise',
    cheese: 'Käse',
    dessert: 'Dessert',
  },
  es: {
    Familial: 'Familiar',
    'Plat complet': 'Plato único',
    Économique: 'Económico',
    Rapide: 'Rápido',
    Végétarien: 'Vegetariano',
    Équilibré: 'Equilibrado',
    starter: 'Entrante',
    cheese: 'Queso',
    dessert: 'Postre',
  },
  it: {
    Familial: 'Famiglia',
    'Plat complet': 'Piatto unico',
    Économique: 'Economico',
    Rapide: 'Veloce',
    Végétarien: 'Vegetariano',
    Équilibré: 'Equilibrato',
    starter: 'Antipasto',
    cheese: 'Formaggi',
    dessert: 'Dolce',
  },
  pt: {
    Familial: 'Familiar',
    'Plat complet': 'Prato único',
    Économique: 'Económico',
    Rapide: 'Rápido',
    Végétarien: 'Vegetariano',
    Équilibré: 'Equilibrado',
    starter: 'Entrada',
    cheese: 'Queijo',
    dessert: 'Sobremesa',
  },
  nl: {
    Familial: 'Gezin',
    'Plat complet': 'Volledige maaltijd',
    Économique: 'Budget',
    Rapide: 'Snel',
    Végétarien: 'Vegetarisch',
    Équilibré: 'Gebalanceerd',
    starter: 'Voorgerecht',
    cheese: 'Kaas',
    dessert: 'Dessert',
  },
  pl: {
    Familial: 'Rodzinne',
    'Plat complet': 'Pełny posiłek',
    Économique: 'Ekonomiczne',
    Rapide: 'Szybkie',
    Végétarien: 'Wegetariańskie',
    Équilibré: 'Zbilansowane',
    starter: 'Przystawka',
    cheese: 'Sery',
    dessert: 'Deser',
  },
};

const RECIPE_TEXTS: Record<NonFrenchLanguage, Record<string, RecipeText>> = {
  en: {
    rec_poulet_roti: {
      title: 'Sunday Roast Chicken & Tender Vegetables',
      description: 'Golden, juicy family classic roasted with potatoes, carrots, and thyme.',
    },
    rec_spaghetti_bolo: {
      title: 'Slow-Simmered Spaghetti Bolognese',
      description: 'Rich savory bolognese sauce simmered with ground beef, tomatoes, and herbs.',
    },
    rec_gratin_dauphinois: {
      title: 'Creamy Traditional Potato Gratin',
      description: 'Tender sliced potatoes baked in rich cream with a subtle touch of nutmeg.',
    },
    rec_poulet_curry: {
      title: 'Mild Chicken Curry & Fragrant Rice',
      description: 'Tender chicken pieces simmered in creamy coconut-curry sauce with zucchini.',
    },
    rec_chili_express: {
      title: 'Express Chili con Carne with Red Beans',
      description: 'Hearty, crowd-pleasing budget chili packed with protein and fiber.',
    },
    rec_omelette_legumes: {
      title: 'Country Vegetable Omelet & Green Salad',
      description: 'Quick ultra-budget dinner with free-range eggs, sautéed zucchini, and crisp greens.',
    },
    rec_veloute_carottes: {
      title: 'Creamy Carrot & Potato Soup',
      description: 'Warm, comforting budget starter ready in just 20 minutes.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Crisp Green Salad & Grated Carrots',
      description: 'Fresh no-cook starter making the most of fridge carrots and greens.',
    },
    rec_plateau_fromages: {
      title: 'After-Dinner Cheese Board (Comté & Camembert)',
      description: 'Simple, convivial cheese selection to share at the end of a meal.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Moist Yogurt & Caramelized Apple Cake',
      description: 'Classic budget family dessert made from everyday pantry staples.',
    },
    rec_crepes_familiales: {
      title: 'Light Family Crêpes',
      description: 'Budget-friendly sweet treat for the whole family at pennies per serving.',
    },
    rec_quiche_lorraine: {
      title: 'Golden Quiche Lorraine & Green Salad',
      description: 'Crisp savory tart with smoked bacon, eggs, and cream served with salad.',
    },
    rec_pates_carbonara: {
      title: 'Creamy Bacon Carbonara Spaghetti',
      description: 'Generous family pasta dish ready in 15 minutes with eggs, cream, and bacon.',
    },
    rec_saucisses_lentilles: {
      title: 'Simmered Sausages with Lentils & Carrots',
      description: 'Nourishing, budget-friendly French stew packed with fiber for weeknights.',
    },
    rec_colin_poireaux_riz: {
      title: 'White Fish Fillet on Creamy Leeks & Rice',
      description: 'Light, balanced flaky white fish served over butter-braised leeks.',
    },
    rec_risotto_champignons: {
      title: 'Creamy Mushroom & Cheese Risotto',
      description: 'Comforting vegetarian risotto cooked with button mushrooms and cream.',
    },
    rec_pates_thon_tomate: {
      title: 'Quick Tuna & Tomato Sauce Spaghetti',
      description: '15-minute pantry pasta with crushed tomatoes, tuna, and herbs.',
    },
    rec_hachis_parmentier: {
      title: 'Baked Shepherd’s Pie (Hachis Parmentier)',
      description: 'Creamy mashed potatoes layered over savory beef and baked until golden.',
    },
    rec_tarte_thon_tomate: {
      title: 'Crisp Tuna, Tomato & Cheese Tart',
      description: 'Easy lunch or light dinner tart paired with fresh green salad.',
    },
    rec_poulet_champignons_creme: {
      title: 'Creamy Chicken & Mushroom Pasta',
      description: 'Tender chicken strips coated in a rich mushroom cream sauce over spaghetti.',
    },
    rec_courgettes_farcies: {
      title: 'Beef & Tomato Stuffed Zucchini with Rice',
      description: 'Budget oven-baked classic that reheats wonderfully for next-day lunch.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Skillet Potatoes, Smoked Bacon & Eggs',
      description: 'Crispy no-oven rustic dinner cooked in a single pan in 25 minutes.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Lentil, Carrot & Soft-Boiled Egg Bowl',
      description: 'Balanced plant-protein lunch bowl with crisp greens and olive oil dressing.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Traditional Leek & Potato Soup',
      description: 'Warm, economical family starter for chilly evenings.',
    },
    rec_salade_thon_tomate: {
      title: 'Fresh Tuna, Tomato & Boiled Egg Salad',
      description: 'Protein-rich no-cook starter ready in 8 minutes.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Tender Leeks with Herb Vinaigrette',
      description: 'Simple, low-cost bistro starter served warm or chilled.',
    },
    rec_fromage_salade_noix: {
      title: 'Aged Comté Cheese & Crisp Greens',
      description: 'Light, balanced cheese course to finish dinner.',
    },
    rec_camembert_pommes: {
      title: 'Creamy Camembert & Fresh Apple Slices',
      description: 'Sweet-and-savory budget pairing to vary your cheese course.',
    },
    rec_tarte_pommes_maison: {
      title: 'Caramelized Thin Apple Tart',
      description: 'Quick family dessert on shortcrust pastry with tender apples and butter.',
    },
    rec_mousse_chocolat: {
      title: '3-Ingredient Dark Chocolate Mousse',
      description: 'Rich no-bake dessert made with dark chocolate, eggs, and a touch of sugar.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Warm Homemade Apple Compote',
      description: 'Light, zero-waste dessert using up your family bag of apples.',
    },
    rec_fondant_chocolat: {
      title: 'Soft Family Chocolate Cake',
      description: 'Rich, moist chocolate cake baked in 30 minutes from pantry staples.',
    },
  },
  no: {
    rec_poulet_roti: {
      title: 'Søndagens helstekte kylling og møre grønnsaker',
      description: 'Saftig familieklassiker stekt med poteter, gulrøtter og timian.',
    },
    rec_spaghetti_bolo: {
      title: 'Langtidskokt spaghetti bolognese',
      description: 'Fyldig kjøttsaus med tomater, løk og urter.',
    },
    rec_gratin_dauphinois: {
      title: 'Kremet klassisk potetgrateng',
      description: 'Tynne potetskiver bakt i fløte med et hint av muskat.',
    },
    rec_poulet_curry: {
      title: 'Mild kyllingcurry med duftende ris',
      description: 'Møre kyllingbiter i kremet karrisaus med squash og ris.',
    },
    rec_chili_express: {
      title: 'Rask chili con carne med kidneybønner',
      description: 'Mettenede og budsjettvennlig gryte full av protein og fiber.',
    },
    rec_omelette_legumes: {
      title: 'Bondeomelett med grønnsaker og salat',
      description: 'Rask og svært rimelig middag med egg, squash og grønn salat.',
    },
    rec_veloute_carottes: {
      title: 'Kremet gulrot- og potetsuppe',
      description: 'Varm og rimelig forrett klar på 20 minutter.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Sprø grønn salat med revet gulrot',
      description: 'Frisk forrett uten steking som bruker grønnsaker fra kjøleskapet.',
    },
    rec_plateau_fromages: {
      title: 'Ostefat etter middag (Comté og Camembert)',
      description: 'Enkel og hyggelig ostetallerken til å dele.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Saftig yoghurtkake med epler',
      description: 'Rimelig familiekake laget av basisvarer fra spiskammeret.',
    },
    rec_crepes_familiales: {
      title: 'Lette familiepannekaker',
      description: 'Søt og rimelig dessert for hele familien.',
    },
    rec_quiche_lorraine: {
      title: 'Gylden quiche lorraine med salat',
      description: 'Sprø paibunn fylt med bacon, egg og fløte servert med grønn salat.',
    },
    rec_pates_carbonara: {
      title: 'Kremet spaghetti carbonara med bacon',
      description: 'Klassisk familiepasta klar på 15 minutter.',
    },
    rec_saucisses_lentilles: {
      title: 'Pølsegryte med grønne linser og gulrøtter',
      description: 'Varmende og rimelig hverdagsgryte rik på fiber.',
    },
    rec_colin_poireaux_riz: {
      title: 'Hvit fiskefilet på kremet purre med ris',
      description: 'Lett og balansert middag med saftig fisk og smørdampet purre.',
    },
    rec_risotto_champignons: {
      title: 'Kremet sopprisotto med ost',
      description: 'Vegetarisk og rimelig risotto med sjampinjong og fløte.',
    },
    rec_pates_thon_tomate: {
      title: 'Rask spaghetti med tunfisk og tomatsaus',
      description: '15-minutters pasta laget fra tørrvareskapet.',
    },
    rec_hachis_parmentier: {
      title: 'Bakt potetmosgrateng med kjøttdeig',
      description: 'Kremet potetmos over krydret kjøttdeig, gratinert i ovnen.',
    },
    rec_tarte_thon_tomate: {
      title: 'Sprø pai med tunfisk, tomat og ost',
      description: 'Enkel lunsj- eller kveldspai servert med frisk salat.',
    },
    rec_poulet_champignons_creme: {
      title: 'Kremet kylling og sjampinjong med pasta',
      description: 'Møre kyllingstrimler i fyldig soppsaus med spaghetti.',
    },
    rec_courgettes_farcies: {
      title: 'Fylt squash med kjøttdeig, tomat og ris',
      description: 'Rimelig ovnsrett som smaker like godt til lunsj dagen etter.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Stekte poteter i panne med bacon og egg',
      description: 'Sprø og rustikk middag uten ovn på 25 minutter.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Linsebolle med gulrot og bløtkokt egg',
      description: 'Næringsrik vegetarisk lunsjbolle med grønn salat.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Klassisk purre- og potetsuppe',
      description: 'Varm og rimelig suppe til hele familien.',
    },
    rec_salade_thon_tomate: {
      title: 'Frisk tunfisksalat med kokt egg',
      description: 'Proteinrik forrett uten tilberedning på 8 minutter.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Mør purre med urtevinaigrette',
      description: 'Enkel og rimelig bistroforrett.',
    },
    rec_fromage_salade_noix: {
      title: 'Lagret ost og sprø grønn salat',
      description: 'Lett og enkel osteservering etter maten.',
    },
    rec_camembert_pommes: {
      title: 'Kremet Camembert med eplebåter',
      description: 'Søt og salt kombinasjon til ostefatet.',
    },
    rec_tarte_pommes_maison: {
      title: 'Tynn karamellisert epleterte',
      description: 'Rask familiedessert med møre epler og smør.',
    },
    rec_mousse_chocolat: {
      title: 'Hjemmelaget mørk sjokolademousse',
      description: 'Fyldig dessert uten steking med kun 3 ingredienser.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Hjemmelaget eplekompott',
      description: 'Lett og rimelig dessert som bruker opp eplene.',
    },
    rec_fondant_chocolat: {
      title: 'Myk familiesjokoladekake',
      description: 'Enkel og saftig sjokoladekake klar på 30 minutter.',
    },
  },
  sv: {
    rec_poulet_roti: {
      title: 'Söndagens ugnsstekta kyckling med rotfrukter',
      description: 'Saftig familjeklassiker stekt med potatis, morötter och timjan.',
    },
    rec_spaghetti_bolo: {
      title: 'Långkokt spaghetti bolognese',
      description: 'Smakrik köttfärssås med krossade tomater, lök och örter.',
    },
    rec_gratin_dauphinois: {
      title: 'Krämig klassisk potatisgratäng',
      description: 'Tunna potatisskivor bakade i grädde med en gnutta muskot.',
    },
    rec_poulet_curry: {
      title: 'Mild kycklingcurry med ris',
      description: 'Mör kyckling i krämig currysås med zucchini och basmatiris.',
    },
    rec_chili_express: {
      title: 'Snabb chili con carne med kidneybönor',
      description: 'Mättande och prisvärd vardagsgryta rik på protein och fibrer.',
    },
    rec_omelette_legumes: {
      title: 'Bondomelett med grönsaker och sallad',
      description: 'Snabb och mycket prisvärd middag med ägg och zucchini.',
    },
    rec_veloute_carottes: {
      title: 'Len morots- och potatissoppa',
      description: 'Varm och ekonomisk förrätt klar på 20 minuter.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Krispig grönsallad med rivna morötter',
      description: 'Fräsch förrätt utan tillagning med rivna morötter.',
    },
    rec_plateau_fromages: {
      title: 'Ostbricka efter maten (Comté & Camembert)',
      description: 'Enkel och trevlig ostbricka att dela.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Saftig yoghurtkaka med äpplen',
      description: 'Prisvärd familjekaka av enkla skafferivaror.',
    },
    rec_crepes_familiales: {
      title: 'Tunna familjepannkakor',
      description: 'Klassisk och billig efterrätt för hela familjen.',
    },
    rec_quiche_lorraine: {
      title: 'Gyllene quiche lorraine med sallad',
      description: 'Frasig paj med bacon, ägg och grädde serverad med grönsallad.',
    },
    rec_pates_carbonara: {
      title: 'Krämig spaghetti carbonara med bacon',
      description: 'Populär familjepasta klar på 15 minuter.',
    },
    rec_saucisses_lentilles: {
      title: 'Korvgryta med gröna linser & morötter',
      description: 'Mustig och billig vardagsgryta full av fibrer.',
    },
    rec_colin_poireaux_riz: {
      title: 'Vit fiskfilé på smörstekt purjolök & ris',
      description: 'Lätt och balanserad rätt med fisk och krämig purjolök.',
    },
    rec_risotto_champignons: {
      title: 'Krämig svamprisotto med ost',
      description: 'Vegetarisk och prisvärd risotto med champinjoner och grädde.',
    },
    rec_pates_thon_tomate: {
      title: 'Snabb spaghetti med tonfisk & tomatsås',
      description: '15-minuterspasta direkt från skafferiet.',
    },
    rec_hachis_parmentier: {
      title: 'Gratinerad köttfärs- och potatismoslåda',
      description: 'Krämigt potatismos över brynt köttfärs och lök.',
    },
    rec_tarte_thon_tomate: {
      title: 'Frasig paj med tonfisk, tomat & ost',
      description: 'Praktisk lunch eller lätt middag med grönsallad.',
    },
    rec_poulet_champignons_creme: {
      title: 'Krämig kyckling & champinjonpasta',
      description: 'Kycklingstrimlor i len svampsås med spaghetti.',
    },
    rec_courgettes_farcies: {
      title: 'Köttfärsfylld zucchini med ris',
      description: 'Ekonomisk ugnsrätt som blir god lunchlåda dagen efter.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Stekt potatispanna med bacon & ägg',
      description: 'Krispig allt-i-ett-panna utan ugn klar på 25 minuter.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Matig linssallad med morot & löskokt ägg',
      description: 'Proteinrik vegetarisk lunchskål.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Klassisk purjolöks- och potatissoppa',
      description: 'Varm och billig soppa för hela familjen.',
    },
    rec_salade_thon_tomate: {
      title: 'Fräsch tonfisksallad med kokt ägg',
      description: 'Proteinrik förrätt utan kokning klar på 8 minuter.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Mör purjolök med örtvinägrett',
      description: 'Enkel och billig bistroförrätt.',
    },
    rec_fromage_salade_noix: {
      title: 'Lagrad ost med krispig sallad',
      description: 'Lätt ostservering efter middagen.',
    },
    rec_camembert_pommes: {
      title: 'Krämig Camembert med äppelklyftor',
      description: 'Söt och salt kombination till osttallriken.',
    },
    rec_tarte_pommes_maison: {
      title: 'Tunn karamelliserad äppelpaj',
      description: 'Snabb efterrätt med mjuka äppelskivor och smör.',
    },
    rec_mousse_chocolat: {
      title: 'Mörk chokladmousse (3 ingredienser)',
      description: 'Lyxig efterrätt utan ugn på mörk choklad och ägg.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Hemlagad äppelkompott',
      description: 'Lätt och svinnsmart dessert på svenska äpplen.',
    },
    rec_fondant_chocolat: {
      title: 'Kladdig familjechokladkaka',
      description: 'Enkel och mjuk chokladkaka bakad på 30 minuter.',
    },
  },
  de: {
    rec_poulet_roti: {
      title: 'Sonntags-Brathähnchen mit Röstgemüse',
      description: 'Saftiger Familienklassiker mit Kartoffeln, Karotten und Thymian.',
    },
    rec_spaghetti_bolo: {
      title: 'Geschmorte Spaghetti Bolognese',
      description: 'Würzige Hackfleischsauce langsam geschmort mit Tomaten und Kräutern.',
    },
    rec_gratin_dauphinois: {
      title: 'Cremiges Kartoffelgratin nach Hausfrauenart',
      description: 'Zarte Kartoffelscheiben in Sahne mit einer Prise Muskat gebacken.',
    },
    rec_poulet_curry: {
      title: 'Mildes Hähnchen-Curry mit Duftreis',
      description: 'Zarte Hähnchenbrust in cremiger Currysauce mit Zucchini und Reis.',
    },
    rec_chili_express: {
      title: 'Express Chili con Carne mit Kidneybohnen',
      description: 'Herzhaftes, günstiges Familiengericht voller Proteine und Ballaststoffe.',
    },
    rec_omelette_legumes: {
      title: 'Bauern-Omelett mit frischem Gemüse & Salat',
      description: 'Ultraschnelles Budget-Abendessen mit Eiern, Zucchini und grünem Salat.',
    },
    rec_veloute_carottes: {
      title: 'Cremige Karotten-Kartoffel-Suppe',
      description: 'Wärmende, günstige Vorspeise in nur 20 Minuten fertig.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Knackiger Blattsalat mit geraspelten Karotten',
      description: 'Frische Vorspeise ohne Kochen aus Vorräten im Kühlschrank.',
    },
    rec_plateau_fromages: {
      title: 'Käseplatte zum Abschluss (Comté & Camembert)',
      description: 'Unkomplizierte Käseauswahl zum gemeinsamen Teilen nach dem Essen.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Saftiger Joghurt-Apfel-Kuchen',
      description: 'Günstiger Familienkuchen aus einfachen Vorratszutaten.',
    },
    rec_crepes_familiales: {
      title: 'Lockere Familien-Crêpes',
      description: 'Günstiges Dessert für Groß und Klein für wenige Cent pro Portion.',
    },
    rec_quiche_lorraine: {
      title: 'Goldbraune Quiche Lorraine mit Salat',
      description: 'Knuspriger Mürbeteig mit Speck, Eiern und Sahne dazu frischer Salat.',
    },
    rec_pates_carbonara: {
      title: 'Cremige Speck-Spaghetti nach Carbonara-Art',
      description: 'Beliebtes Pastagericht für die Familie in 15 Minuten fertig.',
    },
    rec_saucisses_lentilles: {
      title: 'Würstchen mit grünen Linsen & Karotten',
      description: 'Deftiger, günstiger Eintopf voller Ballaststoffe für den Feierabend.',
    },
    rec_colin_poireaux_riz: {
      title: 'Seelachsfilet auf Rahmporree mit Reis',
      description: 'Leichtes, ausgewogenes Fischgericht mit zartem Butterlauch.',
    },
    rec_risotto_champignons: {
      title: 'Cremiges Champignon-Käse-Risotto',
      description: 'Vegetarisches Wohlfühlessen mit Reis, Champignons und Sahne.',
    },
    rec_pates_thon_tomate: {
      title: 'Schnelle Spaghetti mit Thunfisch & Tomatensauce',
      description: '15-Minuten-Pasta aus der Vorratskammer mit Kräutern.',
    },
    rec_hachis_parmentier: {
      title: 'Überbackener Kartoffel-Hackfleisch-Auflauf',
      description: 'Cremiges Kartoffelpüree auf würzigem Rinderhack im Ofen gratiniert.',
    },
    rec_tarte_thon_tomate: {
      title: 'Knusprige Thunfisch-Tomaten-Käse-Tarte',
      description: 'Praktisch fürs Mittagessen oder leichtes Abendessen mit Salat.',
    },
    rec_poulet_champignons_creme: {
      title: 'Hähnchen-Champignon-Pfanne mit Spaghetti',
      description: 'Zarte Hähnchenstreifen in cremiger Waldpilzsauce zu Nudeln.',
    },
    rec_courgettes_farcies: {
      title: 'Gefüllte Zucchini mit Hackfleisch, Tomaten & Reis',
      description: 'Günstiges Ofengericht, schmeckt auch am nächsten Mittag aufgewärmt.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Bauern-Bratkartoffeln mit Speck & Spiegelei',
      description: 'Knuspriges Pfannengericht ohne Backofen in 25 Minuten fertig.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Linsen-Karotten-Bowl mit wachsweichem Ei',
      description: 'Ausgewogene vegetarische Mittagsschüssel voller Pflanzeneiweiß.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Klassische Lauch-Kartoffel-Suppe',
      description: 'Günstige, wärmende Vorspeise für kalte Abende.',
    },
    rec_salade_thon_tomate: {
      title: 'Frischer Thunfischsalat mit gekochtem Ei',
      description: 'Proteinreiche Vorspeise ohne Kochen in 8 Minuten.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Zarter Lauch in Kräuter-Vinaigrette',
      description: 'Schlichte, preiswerte Bistro-Vorspeise warm oder kalt serviert.',
    },
    rec_fromage_salade_noix: {
      title: 'Gereifter Bergkäse mit knackigem Salat',
      description: 'Leichter Käsegang zum Abschluss des Abendessens.',
    },
    rec_camembert_pommes: {
      title: 'Cremiger Camembert mit frischen Apfelspalten',
      description: 'Süß-herzhafte Kombination für Abwechslung auf der Käseplatte.',
    },
    rec_tarte_pommes_maison: {
      title: 'Karamellisierte Apfel-Tarte',
      description: 'Schneller Familienkuchen mit feinen Apfelspalten und Butter.',
    },
    rec_mousse_chocolat: {
      title: 'Dunkle Mousse au Chocolat (3 Zutaten)',
      description: 'Dessert ohne Backen aus Zartbitterschokolade, Eiern und Zucker.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Warmes hausgemachtes Apfelkompott',
      description: 'Leichtes Anti-Food-Waste-Dessert aus frischen Äpfeln.',
    },
    rec_fondant_chocolat: {
      title: 'Saftiger Familien-Schokokuchen',
      description: 'Einfacher, weicher Schokoladenkuchen in 30 Minuten gebacken.',
    },
  },
  es: {
    rec_poulet_roti: {
      title: 'Pollo asado de domingo con verduras tiernas',
      description: 'Clásico familiar dorado y jugoso con patatas y zanahorias al tomillo.',
    },
    rec_spaghetti_bolo: {
      title: 'Espaguetis a la boloñesa caseros',
      description: 'Sabrosa salsa boloñesa cocinada a fuego lento con carne picada y tomate.',
    },
    rec_gratin_dauphinois: {
      title: 'Gratinado cremoso de patatas tradicional',
      description: 'Láminas finas de patata horneadas en nata con un toque de nuez moscada.',
    },
    rec_poulet_curry: {
      title: 'Pollo al curry suave con arroz aromático',
      description: 'Trozos de pollo tiernos en salsa cremosa de curry con calabacín.',
    },
    rec_chili_express: {
      title: 'Chili con carne exprés y alubias rojas',
      description: 'Plato generoso, económico y muy nutritivo para toda la familia.',
    },
    rec_omelette_legumes: {
      title: 'Tortilla campestre de verduras con ensalada',
      description: 'Cena rápida y económica con huevos camperos y calabacín salteado.',
    },
    rec_veloute_carottes: {
      title: 'Crema suave de zanahoria y patata',
      description: 'Entrante caliente reconfortante y muy barato listo en 20 minutos.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Ensalada verde crujiente con zanahoria rallada',
      description: 'Entrante fresco sin cocción para aprovechar las verduras de la nevera.',
    },
    rec_plateau_fromages: {
      title: 'Tabla de quesos para compartir',
      description: 'Selección sencilla y agradable de quesos para terminar la comida.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Bizcocho de yogur con manzanas caramelizadas',
      description: 'Postre familiar esponjoso hecho con básicos de la despensa.',
    },
    rec_crepes_familiales: {
      title: 'Crêpes familiares ligeras',
      description: 'Postre económico para toda la familia por unos céntimos la ración.',
    },
    rec_quiche_lorraine: {
      title: 'Quiche lorraine dorada con ensalada verde',
      description: 'Tarta salada crujiente de bacon, huevos y nata acompañada de ensalada.',
    },
    rec_pates_carbonara: {
      title: 'Espaguetis cremosos a la carbonara con bacon',
      description: 'Pasta familiar lista en 15 minutos con huevos, nata y taquitos de bacon.',
    },
    rec_saucisses_lentilles: {
      title: 'Guiso de salchichas con lentejas y zanahorias',
      description: 'Plato de cuchara económico y rico en fibra ideal para entre semana.',
    },
    rec_colin_poireaux_riz: {
      title: 'Merluza sobre puerros cremosos con arroz',
      description: 'Plato ligero y equilibrado de pescado blanco sobre puerros confitados.',
    },
    rec_risotto_champignons: {
      title: 'Risotto cremoso de champiñones y queso',
      description: 'Plato vegetariano económico y meloso con champiñones salteados.',
    },
    rec_pates_thon_tomate: {
      title: 'Espaguetis exprés con atún y salsa de tomate',
      description: 'Receta de despensa lista en 15 minutos con atún al natural.',
    },
    rec_hachis_parmentier: {
      title: 'Pastel gratinado de carne y puré de patata',
      description: 'Puré cremoso sobre carne picada jugosa, dorado al horno.',
    },
    rec_tarte_thon_tomate: {
      title: 'Tarta crujiente de atún, tomate y queso',
      description: 'Opción práctica para mediodía o cena ligera con ensalada.',
    },
    rec_poulet_champignons_creme: {
      title: 'Tiras de pollo a la crema con champiñones y pasta',
      description: 'Pechuga de pollo en salsa cremosa de setas servida con espaguetis.',
    },
    rec_courgettes_farcies: {
      title: 'Calabacines rellenos de carne, tomate y arroz',
      description: 'Receta económica al horno ideal también para llevar al día siguiente.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Salteado campero de patatas, bacon y huevos',
      description: 'Cena rústica sin horno crujiente en una sola sartén en 25 minutos.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Bol completo de lentejas, zanahoria y huevo mollet',
      description: 'Almuerzo vegetariano equilibrado lleno de proteína vegetal.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Crema tradicional de puerros y patata',
      description: 'Entrante caliente económico para reconfortar a toda la familia.',
    },
    rec_salade_thon_tomate: {
      title: 'Ensalada fresca de atún con huevo duro',
      description: 'Entrante proteico sin cocción listo en 8 minutos.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Puerros tiernos con vinagreta de hierbas',
      description: 'Entrante de bistró sencillo y muy barato, templado o frío.',
    },
    rec_fromage_salade_noix: {
      title: 'Queso curado con brotes verdes',
      description: 'Plato de queso ligero para cerrar la comida.',
    },
    rec_camembert_pommes: {
      title: 'Camembert cremoso con gajos de manzana',
      description: 'Contraste dulce y salado muy económico.',
    },
    rec_tarte_pommes_maison: {
      title: 'Tarta fina de manzanas caramelizadas',
      description: 'Postre rápido familiar sobre masa quebrada con mantequilla y azúcar.',
    },
    rec_mousse_chocolat: {
      title: 'Mousse casera de chocolate negro (3 ingredientes)',
      description: 'Postre sin horno cremoso con chocolate negro y huevos.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Compota casera de manzanas doradas',
      description: 'Postre ligero antidesperdicio para aprovechar las manzanas.',
    },
    rec_fondant_chocolat: {
      title: 'Bizcocho tierno de chocolate familiar',
      description: 'Pastel esponjoso de chocolate listo en 30 minutos.',
    },
  },
  it: {
    rec_poulet_roti: {
      title: 'Pollo arrosto della domenica con verdure',
      description: 'Classico di famiglia dorato e succoso con patate e carote al timo.',
    },
    rec_spaghetti_bolo: {
      title: 'Spaghetti alla bolognese fatti in casa',
      description: 'Ragù gustoso cotto lentamente con carne macinata, pomodoro e aromi.',
    },
    rec_gratin_dauphinois: {
      title: 'Gratin cremoso di patate alla panna',
      description: 'Fettine di patate fondenti cotte al forno con panna e noce moscata.',
    },
    rec_poulet_curry: {
      title: 'Pollo al curry dolce con riso profumato',
      description: 'Bocconcini di pollo in salsa cremosa al curry con zucchine e riso.',
    },
    rec_chili_express: {
      title: 'Chili con carne espresso con fagioli rossi',
      description: 'Piatto unico abbondante ed economico ricco di proteine e fibre.',
    },
    rec_omelette_legumes: {
      title: 'Frittata contadina alle verdure con insalata',
      description: 'Cena veloce ed economica con uova fresche, zucchine e insalata.',
    },
    rec_veloute_carottes: {
      title: 'Vellutata cremosa di carote e patate',
      description: 'Antipasto caldo economico e confortante pronto in 20 minuti.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Insalata verde croccante con carote grattugiate',
      description: 'Antipasto fresco senza cottura per valorizzare le verdure in frigo.',
    },
    rec_plateau_fromages: {
      title: 'Tagliere di formaggi misti di fine pasto',
      description: 'Selezione semplice e conviviale di formaggi da condividere.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Torta soffice allo yogurt con mele',
      description: 'Dolce economico di famiglia con ingredienti base della dispensa.',
    },
    rec_crepes_familiales: {
      title: 'Crêpes leggere per tutta la famiglia',
      description: 'Dessert economico adatto a tutti a pochi centesimi a porzione.',
    },
    rec_quiche_lorraine: {
      title: 'Quiche lorraine dorata con insalata verde',
      description: 'Torta salata croccante con pancetta, uova e panna servita con insalata.',
    },
    rec_pates_carbonara: {
      title: 'Spaghetti cremosi alla panna e pancetta',
      description: 'Piatto di pasta veloce pronto in 15 minuti con uova e pancetta.',
    },
    rec_saucisses_lentilles: {
      title: 'Salsicce in umido con lenticchie e carote',
      description: 'Piatto invernale economico e nutriente ricco di fibre.',
    },
    rec_colin_poireaux_riz: {
      title: 'Filetto di nasello su porri cremosi e riso',
      description: 'Secondo leggero ed equilibrato con pesce bianco e porri al burro.',
    },
    rec_risotto_champignons: {
      title: 'Risotto cremoso ai funghi e formaggio',
      description: 'Primo vegetariano avvolgente preparato con funghi champignon e panna.',
    },
    rec_pates_thon_tomate: {
      title: 'Spaghetti veloci al tonno e pomodoro',
      description: 'Ricetta salva-cena pronta in 15 minuti dalla dispensa.',
    },
    rec_hachis_parmentier: {
      title: 'Sformato gratinato di patate e carne macinata',
      description: 'Purè morbido su ragù di manzo cipollato, dorato in forno.',
    },
    rec_tarte_thon_tomate: {
      title: 'Torta salata croccante al tonno e pomodoro',
      description: 'Pratica per il pranzo o una cena leggera con insalata verde.',
    },
    rec_poulet_champignons_creme: {
      title: 'Straccetti di pollo ai funghi con spaghetti',
      description: 'Pollo tenero avvolto in salsa boscaiola cremosa e pasta.',
    },
    rec_courgettes_farcies: {
      title: 'Zucchine ripiene di carne, pomodoro e riso',
      description: 'Piatto al forno economico, ottimo anche riscaldato il giorno dopo.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Padellata rustica di patate, pancetta e uova',
      description: 'Cena croccante senza forno cotta in una sola padella in 25 minuti.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Bowl di lenticchie, carote e uovo barzotto',
      description: 'Pranzo vegetariano equilibrato ricco di proteine vegetali.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Zuppa contadina di porri e patate',
      description: 'Primo caldo economico che scalda tutta la famiglia.',
    },
    rec_salade_thon_tomate: {
      title: 'Insalata fresca di tonno con uovo sodo',
      description: 'Antipasto proteico senza cottura pronto in 8 minuti.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Porri teneri con vinaigrette alle erbe',
      description: 'Antipasto da bistrot semplice ed economico, tiepido o freddo.',
    },
    rec_fromage_salade_noix: {
      title: 'Formaggio stagionato con insalata croccante',
      description: 'Piatto di formaggi leggero ed equilibrato.',
    },
    rec_camembert_pommes: {
      title: 'Camembert cremoso con spicchi di mela',
      description: 'Abbinamento dolce-salato economico per variare.',
    },
    rec_tarte_pommes_maison: {
      title: 'Crostata sottile alle mele caramellate',
      description: 'Dolce veloce su pasta brisée con mele fondenti e burro.',
    },
    rec_mousse_chocolat: {
      title: 'Mousse al cioccolato fondente (3 ingredienti)',
      description: 'Dolce goloso senza cottura con cioccolato fondente e uova.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Composta di mele fatta in casa',
      description: 'Dessert leggero antispreco per usare tutte le mele.',
    },
    rec_fondant_chocolat: {
      title: 'Torta morbida al cioccolato per la famiglia',
      description: 'Dolce soffice pronto in 30 minuti con ingredienti semplici.',
    },
  },
  pt: {
    rec_poulet_roti: {
      title: 'Frango assado de domingo com legumes tenros',
      description: 'Clássico familiar dourado e suculento com batatas e cenouras ao tomilho.',
    },
    rec_spaghetti_bolo: {
      title: 'Esparguete à bolonhesa cozinhado lentamente',
      description: 'Molho saboroso com carne picada, tomate pelado e ervas aromáticas.',
    },
    rec_gratin_dauphinois: {
      title: 'Gratinado cremoso de batata tradicional',
      description: 'Rodelas finas de batata assadas em natas com um toque de noz-moscada.',
    },
    rec_poulet_curry: {
      title: 'Frango de caril suave com arroz aromático',
      description: 'Cubos de frango cozinhados em molho cremoso de caril com curgete.',
    },
    rec_chili_express: {
      title: 'Chili com carne rápido e feijão encarnado',
      description: 'Prato económico, generoso e rico em proteína e fibra.',
    },
    rec_omelette_legumes: {
      title: 'Omelete campestre de legumes com salada',
      description: 'Jantar rápido e super económico com ovos frescos e curgete salteada.',
    },
    rec_veloute_carottes: {
      title: 'Creme aveludado de cenoura e batata',
      description: 'Entrada quente reconfortante e barata pronta em 20 minutos.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Salada verde crocante com cenoura ralada',
      description: 'Entrada fresca sem cozinhar para aproveitar legumes do frigorífico.',
    },
    rec_plateau_fromages: {
      title: 'Tábua de queijos de fim de refeição',
      description: 'Seleção simples e partilhável de queijos após o jantar.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Bolo fofo de iogurte com maçã',
      description: 'Sobremesa familiar económica feita com ingredientes da despensa.',
    },
    rec_crepes_familiales: {
      title: 'Crepes familiares leves',
      description: 'Sobremesa económica para toda a família por cêntimos a dose.',
    },
    rec_quiche_lorraine: {
      title: 'Quiche lorraine dourada com salada verde',
      description: 'Tarte salgada crocante de bacon, ovos e natas com salada.',
    },
    rec_pates_carbonara: {
      title: 'Esparguete cremoso com bacon à carbonara',
      description: 'Massa familiar generosa pronta em 15 minutos.',
    },
    rec_saucisses_lentilles: {
      title: 'Salsichas estufadas com lentilhas e cenoura',
      description: 'Estufado económico, saciante e rico em fibra para a semana.',
    },
    rec_colin_poireaux_riz: {
      title: 'Pescada sobre alho-francês cremoso e arroz',
      description: 'Prato leve e equilibrado de peixe branco com alho-francês.',
    },
    rec_risotto_champignons: {
      title: 'Risoto cremoso de cogumelos e queijo',
      description: 'Prato vegetariano cremoso e económico com cogumelos salteados.',
    },
    rec_pates_thon_tomate: {
      title: 'Esparguete rápido com atum e tomate',
      description: 'Receita de despensa pronta em 15 minutos com atum ao natural.',
    },
    rec_hachis_parmentier: {
      title: 'Empadão gratinado de carne e batata',
      description: 'Puré cremoso sobre carne picada estufada, dourado no forno.',
    },
    rec_tarte_thon_tomate: {
      title: 'Tarte crocante de atum, tomate e queijo',
      description: 'Ideia prática para almoço ou jantar leve com salada verde.',
    },
    rec_poulet_champignons_creme: {
      title: 'Tiras de frango com natas, cogumelos e massa',
      description: 'Peito de frango em molho cremoso de cogumelos com esparguete.',
    },
    rec_courgettes_farcies: {
      title: 'Curgetes recheadas com carne, tomate e arroz',
      description: 'Prato económico de forno ideal para aquecer no almoço seguinte.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Frigideira campestre de batata, bacon e ovos',
      description: 'Jantar rústico sem forno pronto em 25 minutos numa só frigideira.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Taça de lentilhas, cenoura e ovo escalfado',
      description: 'Almoço vegetariano equilibrado rico em proteína vegetal.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Sopa tradicional de alho-francês e batata',
      description: 'Entrada quente económica para aquecer toda a família.',
    },
    rec_salade_thon_tomate: {
      title: 'Salada fresca de atum com ovo cozido',
      description: 'Entrada rica em proteína sem fogão pronta em 8 minutos.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Alho-francês tenro com vinagrete de ervas',
      description: 'Entrada simples e muito barata para servir morna ou fria.',
    },
    rec_fromage_salade_noix: {
      title: 'Queijo curado com salada crocante',
      description: 'Opção leve e equilibrada de queijo para fechar a refeição.',
    },
    rec_camembert_pommes: {
      title: 'Camembert cremoso com fatias de maçã',
      description: 'Combinação agridoce económica para variar o queijo.',
    },
    rec_tarte_pommes_maison: {
      title: 'Tarte fina de maçã caramelizada',
      description: 'Sobremesa rápida sobre massa quebrada com manteiga e açúcar.',
    },
    rec_mousse_chocolat: {
      title: 'Mousse caseira de chocolate negro (3 ingredientes)',
      description: 'Sobremesa sem forno com chocolate negro e ovos.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Compota caseira de maçã dourada',
      description: 'Sobremesa leve sem desperdício para aproveitar maçãs.',
    },
    rec_fondant_chocolat: {
      title: 'Bolo húmido de chocolate para a família',
      description: 'Bolo simples e fofo assado em 30 minutos.',
    },
  },
  nl: {
    rec_poulet_roti: {
      title: 'Zondagse gebraden kip met malse groenten',
      description: 'Sappige familieklassieker uit de oven met aardappelen, wortelen en tijm.',
    },
    rec_spaghetti_bolo: {
      title: 'Langzaam gegaarde spaghetti bolognese',
      description: 'Rijke tomatensaus met rundergehakt, ui en kruiden.',
    },
    rec_gratin_dauphinois: {
      title: 'Romige klassieke aardappelgratin',
      description: 'Dunne aardappelschijfjes gegaard in room met een vleugje nootmuskaat.',
    },
    rec_poulet_curry: {
      title: 'Milde kipcurry met geurige rijst',
      description: 'Malse kipfilet in romige kerriesaus met courgette en basmatirijst.',
    },
    rec_chili_express: {
      title: 'Snelle chili con carne met kidneybonen',
      description: 'Voedzaam en budgetvriendelijk gerecht boordevol vezels en eiwitten.',
    },
    rec_omelette_legumes: {
      title: 'Boerenomelet met groenten & salade',
      description: 'Supersnel budgetdiner met vrije-uitloopeieren en gebakken courgette.',
    },
    rec_veloute_carottes: {
      title: 'Romige wortel-aardappelsoep',
      description: 'Warme, voordelige voorgerechtsoep klaar in 20 minuten.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Knapperige groene salade met geraspte wortel',
      description: 'Fris voorgerecht zonder koken met verse voorraadgroenten.',
    },
    rec_plateau_fromages: {
      title: 'Kaasplankje na de maaltijd',
      description: 'Eenvoudig en gezellig kaasassortiment om samen te delen.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Luchtige yoghurtcake met appel',
      description: 'Betaalbaar familiegebak uit de voorraadkast.',
    },
    rec_crepes_familiales: {
      title: 'Lichte familiepannenkoeken',
      description: 'Voordelig dessert voor het hele gezin voor een paar cent per stuk.',
    },
    rec_quiche_lorraine: {
      title: 'Goudbruine quiche lorraine met groene salade',
      description: 'Krokante hartige taart met spekjes, ei en room plus salade.',
    },
    rec_pates_carbonara: {
      title: 'Romige spaghetti carbonara met spekjes',
      description: 'Smeuïge gezins-pasta in 15 minuten op tafel.',
    },
    rec_saucisses_lentilles: {
      title: 'Worstjes gestoofd met linzen & wortel',
      description: 'Voedzame, voordelige stoofpot vol vezels voor doordeweeks.',
    },
    rec_colin_poireaux_riz: {
      title: 'Witte visfilet op gestoofde prei & rijst',
      description: 'Lichte, evenwichtige maaltijd met zachte roomprei.',
    },
    rec_risotto_champignons: {
      title: 'Romige champignon-kaasrisotto',
      description: 'Vegetarisch comfortfood met gebakken champignons en room.',
    },
    rec_pates_thon_tomate: {
      title: 'Snelle spaghetti met tonijn & tomatensaus',
      description: '15-minuten pasta uit de voorraadkast met kruiden.',
    },
    rec_hachis_parmentier: {
      title: 'Gegratineerde gehakt-aardappelpureeschotel',
      description: 'Romige aardappelpuree over gekruid gehakt, goudbruin uit de oven.',
    },
    rec_tarte_thon_tomate: {
      title: 'Krokante taart met tonijn, tomaat & kaas',
      description: 'Handig voor de lunch of een licht diner met salade.',
    },
    rec_poulet_champignons_creme: {
      title: 'Kipreepjes in champignonroomsaus met pasta',
      description: 'Malse kip met romige paddenstoelensaus en spaghetti.',
    },
    rec_courgettes_farcies: {
      title: 'Gevulde courgettes met gehakt, tomaat & rijst',
      description: 'Budgetovenschotel die ook de volgende dag heerlijk smaakt.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Boeren aardappelpannetje met spek & ei',
      description: 'Krokante eenpansmaaltijd zonder oven klaar in 25 minuten.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Linzenbowl met wortel & zachtgekookt ei',
      description: 'Evenwichtige vegetarische lunchbowl vol plantaardige eiwitten.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Traditionele prei-aardappelsoep',
      description: 'Warme en voordelige soep voor koude avonden.',
    },
    rec_salade_thon_tomate: {
      title: 'Frisse tonijnsalade met gekookt ei',
      description: 'Eiwitrijk voorgerecht zonder koken klaar in 8 minuten.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Zachte prei met kruidenvinaigrette',
      description: 'Eenvoudig bistro-voorgerecht, lauw of koud geserveerd.',
    },
    rec_fromage_salade_noix: {
      title: 'Gerijpte kaas met knapperige salade',
      description: 'Lichte kaasgang om het diner af te sluiten.',
    },
    rec_camembert_pommes: {
      title: 'Romige Camembert met schijfjes appel',
      description: 'Zoet-hartige budgetcombinatie voor op de kaasplank.',
    },
    rec_tarte_pommes_maison: {
      title: 'Gekaramelliseerde dunne appeltaart',
      description: 'Snel familiedessert op kruimeldeeg met zachte appels en boter.',
    },
    rec_mousse_chocolat: {
      title: 'Pure chocolademousse (3 ingrediënten)',
      description: 'Luchtig dessert zonder oven met pure chocolade en eieren.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Zelfgemaakte warme appelcompote',
      description: 'Licht anti-verspillingsdessert voor overgebleven appels.',
    },
    rec_fondant_chocolat: {
      title: 'Zachte familiechocoladecake',
      description: 'Eenvoudige, smeuïge chocoladetaart in 30 minuten klaar.',
    },
  },
  pl: {
    rec_poulet_roti: {
      title: 'Niedzielny pieczony kurczak z warzywami',
      description: 'Soczysty rodzinny klasyk pieczony z ziemniakami, marchewką i tymiankiem.',
    },
    rec_spaghetti_bolo: {
      title: 'Wolno gotowane spaghetti bolognese',
      description: 'Aromatyczny sos z mięsa mielonego, pomidorów i ziół.',
    },
    rec_gratin_dauphinois: {
      title: 'Kremowa zapiekanka ziemniaczana w śmietanie',
      description: 'Cienkie plastry ziemniaków pieczone w śmietance z nutą gałki muszkatołowej.',
    },
    rec_poulet_curry: {
      title: 'Łagodne curry z kurczaka i pachnący ryż',
      description: 'Soczyste kawałki kurczaka w kremowym sosie curry z cukinią.',
    },
    rec_chili_express: {
      title: 'Ekspresowe chili con carne z czerwoną fasolą',
      description: 'Sycące, ekonomiczne danie bogate w białko i błonnik.',
    },
    rec_omelette_legumes: {
      title: 'Omlet wiejski z warzywami i sałatą',
      description: 'Błyskawiczna i bardzo tania kolacja z jajek i podsmażonej cukinii.',
    },
    rec_veloute_carottes: {
      title: 'Kremowa zupa marchewkowo-ziemniaczana',
      description: 'Rozgrzewająca i tania przystawka gotowa w 20 minut.',
    },
    rec_salade_carottes_vinaigrette: {
      title: 'Chrupiąca sałata z tartą marchewką',
      description: 'Świeża przystawka bez gotowania z warzyw w lodówce.',
    },
    rec_plateau_fromages: {
      title: 'Deska serów na zakończenie posiłku',
      description: 'Prosty zestaw serów do wspólnego podania po kolacji.',
    },
    rec_gateau_yaourt_pommes: {
      title: 'Puszyste ciasto jogurtowe z jabłkami',
      description: 'Tani rodzinny deser z podstawowych składników spiżarni.',
    },
    rec_crepes_familiales: {
      title: 'Lekkie naleśniki rodzinne',
      description: 'Ekonomiczny deser dla całej rodziny za grosze za porcję.',
    },
    rec_quiche_lorraine: {
      title: 'Złocista tarta quiche lorraine z sałatą',
      description: 'Kruche ciasto z boczkiem, jajkami i śmietaną podane z sałatą.',
    },
    rec_pates_carbonara: {
      title: 'Kremowe spaghetti carbonara z boczkiem',
      description: 'Szybki makaron dla całej rodziny gotowy w 15 minut.',
    },
    rec_saucisses_lentilles: {
      title: 'Kiełbaski duszone z soczewicą i marchewką',
      description: 'Pożywny, tani gulasz pełen błonnika na chłodne wieczory.',
    },
    rec_colin_poireaux_riz: {
      title: 'Filet z białej ryby na kremowych porach z ryżem',
      description: 'Lekkie i zbilansowane danie z delikatną rybą i porem.',
    },
    rec_risotto_champignons: {
      title: 'Kremowe risotto z pieczarkami i serem',
      description: 'Wegetariańskie, ekonomiczne risotto ze śmietanką i pieczarkami.',
    },
    rec_pates_thon_tomate: {
      title: 'Szybkie spaghetti z tuńczykiem i pomidorami',
      description: '15-minutowy makaron prosto ze spiżarni z ziołami.',
    },
    rec_hachis_parmentier: {
      title: 'Zapiekanka ziemniaczana z mięsem mielonym',
      description: 'Kremowe purée na duszonym mięsie wołowym, zapieczone na złoto.',
    },
    rec_tarte_thon_tomate: {
      title: 'Krucha tarta z tuńczykiem, pomidorem i serem',
      description: 'Praktyczny pomysł na lunch lub lekką kolację z sałatą.',
    },
    rec_poulet_champignons_creme: {
      title: 'Kurczak w sosie śmietanowo-pieczarkowym z makaronem',
      description: 'Delikatne paski kurczaka w sosie leśnym podane ze spaghetti.',
    },
    rec_courgettes_farcies: {
      title: 'Cukinia faszerowana mięsem, pomidorami i ryżem',
      description: 'Ekonomiczne danie z piekarnika idealne do odgrzania na lunch.',
    },
    rec_galette_pommes_de_terre: {
      title: 'Patelnia chłopska: ziemniaki, boczek i jajka',
      description: 'Chrupiąca kolacja z jednej patelni bez piekarnika w 25 minut.',
    },
    rec_bowl_lentilles_oeuf: {
      title: 'Miska z soczewicą, marchewką i jajkiem na miękko',
      description: 'Zbilansowany lunch wegetariański pełen białka roślinnego.',
    },
    rec_soupe_poireaux_pdt: {
      title: 'Tradycyjna zupa porowo-ziemniaczana',
      description: 'Tania i rozgrzewająca zupa dla całej rodziny.',
    },
    rec_salade_thon_tomate: {
      title: 'Świeża sałatka z tuńczykiem i jajkiem',
      description: 'Białkowa przystawka bez gotowania gotowa w 8 minut.',
    },
    rec_poireaux_vinaigrette: {
      title: 'Miękkie pory w ziołowym sosie winegret',
      description: 'Prosta, niedroga przystawka bistro na ciepło lub zimno.',
    },
    rec_fromage_salade_noix: {
      title: 'Dojrzewający ser z chrupiącą sałatą',
      description: 'Lekki deser serowy na zakończenie kolacji.',
    },
    rec_camembert_pommes: {
      title: 'Kremowy Camembert z cząstkami jabłka',
      description: 'Słodko-słone, ekonomiczne połączenie serowe.',
    },
    rec_tarte_pommes_maison: {
      title: 'Cienka tarta z karmelizowanymi jabłkami',
      description: 'Szybki deser rodzinny na kruchym spodzie z masłem.',
    },
    rec_mousse_chocolat: {
      title: 'Mus z gorzkiej czekolady (3 składniki)',
      description: 'Deser bez pieczenia z ciemnej czekolady i jajek.',
    },
    rec_compote_pommes_cannelle: {
      title: 'Domowy mus jabłkowy na ciepło',
      description: 'Lekki deser zero waste pozwalający wykorzystać zapas jabłek.',
    },
    rec_fondant_chocolat: {
      title: 'Miękkie rodzinne ciasto czekoladowe',
      description: 'Proste, wilgotne ciasto pieczone w 30 minut.',
    },
  },
};

export function localizeRecipe(recipe: Recipe, language: AppLanguage): Recipe {
  if (language === 'fr') return recipe;

  const langText = RECIPE_TEXTS[language]?.[recipe.id];
  const localizedCategory =
    CATEGORY_LABELS[language]?.[recipe.category] || recipe.category;

  if (!langText && localizedCategory === recipe.category) {
    return recipe;
  }

  return {
    ...recipe,
    title: langText?.title || recipe.title,
    description: langText?.description || recipe.description,
    category: localizedCategory,
  };
}
