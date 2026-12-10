import { Recipe } from '../types';
import { AppLanguage } from '../i18n/translations';
import { localizeRecipe } from '../i18n/recipeTranslations';

import pouletRotiImg from '../assets/images/poulet_roti_1796323635973.jpg';
import spaghettiBoloImg from '../assets/images/spaghetti_bolognaise_1796323636515.jpg';
import gratinDauphinoisImg from '../assets/images/gratin_dauphinois_1796323637976.jpg';
import pouletCurryImg from '../assets/images/poulet_curry_riz_1796323637497.jpg';
import chiliConCarneImg from '../assets/images/chili_con_carne_1796323638162.jpg';
import omelettePaysanneImg from '../assets/images/omelette_paysanne_1796323637831.jpg';
import veloutePotageImg from '../assets/images/veloute_potage_maison_1796760216738.jpg';
import saladeFraicheurImg from '../assets/images/salade_fraicheur_maison_1796760216850.jpg';
import plateauFromagesImg from '../assets/images/plateau_fromages_francais_1796760217876.jpg';
import tartePommesCrepesImg from '../assets/images/tarte_pommes_crepes_1796760218193.jpg';
import mousseFondantChocolatImg from '../assets/images/mousse_fondant_chocolat_1796760218145.jpg';
import quicheLorraineImg from '../assets/images/quiche_lorraine_salade_1796760218803.jpg';
import colinPoireauxRizImg from '../assets/images/colin_poireaux_riz_1796930179116.jpg';
import risottoChampignonsImg from '../assets/images/risotto_champignons_1796930179504.jpg';
import patesCarbonaraImg from '../assets/images/pates_carbonara_1796930180980.jpg';
import saucissesLentillesImg from '../assets/images/saucisses_lentilles_1796930179790.jpg';
import courgettesFarciesImg from '../assets/images/courgettes_farcies_1796930179971.jpg';
import poeleeCampagnardeImg from '../assets/images/poelee_campagnarde_1796930181087.jpg';

export interface MealImageMatchInput {
  recipeId?: string;
  title?: string;
  description?: string;
  keyIngredients?: string[];
  category?: string;
}

const normalizeForMatch = (value: string): string =>
  value
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const hasAny = (text: string, patterns: RegExp[]): boolean =>
  patterns.some((rx) => rx.test(text));

const matchDishImageByText = (text: string, category?: string): string | null => {
  if (!text) return null;

  const isSaladOrBowl = hasAny(text, [
    /\bsalade\b/,
    /\bsalad\b/,
    /\bsalat\b/,
    /\bensalada\b/,
    /\binsalata\b/,
    /\bsalada\b/,
    /\bsalatka\b/,
    /\bbol\b/,
    /\bbowl\b/,
    /\bpoke\b/,
  ]);

  const isSoup = hasAny(text, [
    /\bveloute\b/,
    /\bpotage\b/,
    /\bsoupe\b/,
    /\bsoup\b/,
    /\bsuppe\b/,
    /\bsoppa\b/,
    /\bsopa\b/,
    /\bzuppa\b/,
    /\bzupa\b/,
    /\bbouillon\b/,
    /\bminestrone\b/,
    /\bgazpacho\b/,
    /\bbarszcz\b/,
    /\bzurek\b/,
  ]);

  const isChocolateDessert = hasAny(text, [
    /\bchocolat\b/,
    /\bchocolate\b/,
    /\bsjokolade\b/,
    /\bchoklad\b/,
    /\bschokolade\b/,
    /\bcioccolato\b/,
    /\bczekolad/,
    /\bfondant\b/,
    /\bmoelleux\b/,
    /\bbrownie\b/,
    /\bmousse\b.*\bchoc/,
  ]);
  if (isChocolateDessert) return mousseFondantChocolatImg;

  const isSweetFruitDessert = hasAny(text, [
    /\bcompote\b/,
    /\bcompota\b/,
    /\bapfelmus\b/,
    /\bcrepe/,
    /\bpancake/,
    /\bpannekake/,
    /\bpannkak/,
    /\bpfannkuchen/,
    /\bpannenkoek/,
    /\bnalesnik/,
    /\bgaufre/,
    /\bwaffle/,
    /\btarte.*\bpomm/,
    /\btarte.*\bpoir/,
    /\btarte.*\bfruit/,
    /\bapple.*\btart/,
    /\bapple.*\bpie/,
    /\beplekake/,
    /\bappelpaj/,
    /\bappeltaart/,
    /\bapfelkuchen/,
    /\bstrudel/,
    /\btarta.*\bmanzan/,
    /\btorta.*\bmel/,
    /\bszarlotk/,
    /\bclafoutis\b/,
    /\bcrumble\b/,
  ]);
  if (isSweetFruitDessert) return tartePommesCrepesImg;

  // Stuffed zucchini / courgette boats
  if (
    hasAny(text, [
      /\bcourgette.*farci/,
      /\bfarci.*courgette/,
      /\bstuffed.*zucchini/,
      /\bstuffed.*courgette/,
      /\bzucchini.*boat/,
      /\bgefullte.*zucchini/,
      /\bfylt.*squash/,
      /\bfylld.*zucchini/,
      /\bcalabacin.*rellen/,
      /\bzucchine.*ripien/,
      /\babobrinha.*rechead/,
      /\bgevulde.*courgette/,
      /\bfaszerowan.*cukini/,
      /\bfaszerowan.*kabacz/,
    ])
  ) {
    return courgettesFarciesImg;
  }

  // Risotto
  if (hasAny(text, [/\brisotto\b/, /\bryzotto\b/])) {
    return risottoChampignonsImg;
  }

  // Savory tart / quiche (checked before pasta so "pate brisee" never triggers pasta)
  if (
    hasAny(text, [
      /\bquiche\b/,
      /\btourte\b/,
      /\btarte\b/,
      /\bflamiche\b/,
      /\bpaj\b/,
      /\bpai\b/,
      /\bhartige taart\b/,
      /\btarta salada\b/,
      /\btorta salata\b/,
    ])
  ) {
    return quicheLorraineImg;
  }

  // Soup / veloute
  if (isSoup) {
    return veloutePotageImg;
  }

  // Salad / grain bowl (checked before lentils/tuna so lentil bowls get bowl image)
  if (isSaladOrBowl) {
    return saladeFraicheurImg;
  }

  // Braised sausages & lentils
  if (
    hasAny(text, [
      /\bsauciss/,
      /\bchipolata/,
      /\bmerguez/,
      /\bpolse/,
      /\bkorv\b/,
      /\bwurst\b/,
      /\bbratwurst\b/,
      /\bsalchicha/,
      /\bsalsiccia/,
      /\blinguica/,
      /\bkielbas/,
      /\blentille/,
      /\blentil/,
      /\blinser\b/,
      /\blinsen\b/,
      /\blenteja/,
      /\blenticchi/,
      /\blentilha/,
      /\blinzen\b/,
      /\bsoczewic/,
    ])
  ) {
    return saucissesLentillesImg;
  }

  // Fish & seafood plates (checked before curry/rice so "colin ... & riz" goes to fish)
  if (
    hasAny(text, [
      /\bcolin\b/,
      /\bcabillaud\b/,
      /\bmerlu\b/,
      /\blieu\b/,
      /\bhake\b/,
      /\bcod\b/,
      /\btorsk\b/,
      /\bkabeljau/,
      /\bbacalao\b/,
      /\bmerluzzo\b/,
      /\bbacalhau\b/,
      /\bdorsz\b/,
      /\bsaumon\b/,
      /\bsalmon\b/,
      /\blaks\b/,
      /\blax\b/,
      /\blachs\b/,
      /\bsalmone\b/,
      /\bsalmao\b/,
      /\bzalm\b/,
      /\blosos\b/,
      /\bpoisson\b/,
      /\bfish\b/,
      /\bfisk\b/,
      /\bfisch\b/,
      /\bpescado\b/,
      /\bpesce\b/,
      /\bpeixe\b/,
      /\bvis\b/,
      /\bryba\b/,
      /\btruite\b/,
      /\btrout\b/,
      /\bmaquereau/,
      /\bmackerel/,
      /\bsardine/,
      /\bfilet.*poireau/,
    ])
  ) {
    return colinPoireauxRizImg;
  }

  // Creamy pasta (carbonara, Alfredo, chicken cream pasta)
  const mentionsPasta = hasAny(text, [
    /\bpates\b/,
    /\bpasta\b/,
    /\bspaghetti\b/,
    /\btagliatelle\b/,
    /\bpenne\b/,
    /\bfusilli\b/,
    /\bmacaroni\b/,
    /\bravioli\b/,
    /\bnudeln\b/,
    /\bnoodle/,
    /\bmakaron\b/,
    /\blasagn/,
    /\bgnocchi\b/,
  ]);
  const mentionsCreamOrCarbonara = hasAny(text, [
    /\bcarbonara\b/,
    /\balfredo\b/,
    /\bpesto\b/,
    /\bcreme\b/,
    /\bcremeux\b/,
    /\bcreamy\b/,
    /\bcream\b/,
    /\bflote\b/,
    /\bgradde\b/,
    /\bsahne\b/,
    /\bnata\b/,
    /\bpanna\b/,
    /\broom\b/,
    /\bsmietan/,
    /\bforestier/,
  ]);
  if (mentionsPasta && mentionsCreamOrCarbonara) {
    return patesCarbonaraImg;
  }

  // Tomato / meat / tuna pasta
  if (mentionsPasta || hasAny(text, [/\bbolognais/, /\bbolognes/])) {
    return spaghettiBoloImg;
  }

  // Chili / Mexican / kidney beans
  if (
    hasAny(text, [
      /\bchili\b/,
      /\bchilli\b/,
      /\bharicot.*rouge/,
      /\bkidney bean/,
      /\btaco/,
      /\bfajita/,
      /\bburrito/,
      /\benchilada/,
      /\btex[- ]?mex\b/,
    ])
  ) {
    return chiliConCarneImg;
  }

  // Curry / coconut / wok / fried rice
  if (
    hasAny(text, [
      /\bcurry\b/,
      /\bkarri\b/,
      /\btikka\b/,
      /\bkorma\b/,
      /\bmasala\b/,
      /\btandoori\b/,
      /\blait de coco\b/,
      /\bcoconut\b/,
      /\bkokos\b/,
      /\bwok\b/,
      /\bstir[- ]?fry\b/,
      /\bcantonnais\b/,
      /\bfried rice\b/,
      /\bpaella\b/,
    ])
  ) {
    return pouletCurryImg;
  }

  // Country potato skillet / hash / pyttipanna / rösti
  if (
    hasAny(text, [
      /\bpoelee\b/,
      /\brosti\b/,
      /\bpyttipann/,
      /\bpytt i pann/,
      /\bbratkartoffel/,
      /\bhachis.*poel/,
      /\bskillet\b/,
      /\bgalette.*pomm/,
      /\btortilla de patata/,
      /\bstamppot\b/,
      /\bplacki ziemniaczan/,
      /\bpommes.*lardon.*oeuf/,
      /\bpotato.*bacon.*egg/,
    ])
  ) {
    return poeleeCampagnardeImg;
  }

  // Gratin / shepherd's pie / parmentier / baked casserole
  if (
    hasAny(text, [
      /\bgratin/,
      /\bdauphinois/,
      /\bparmentier/,
      /\bshepherd/,
      /\bcottage pie\b/,
      /\bgrateng\b/,
      /\bgratang\b/,
      /\bauflauf\b/,
      /\bpuree\b/,
      /\bpotetmos\b/,
      /\bzapiekank/,
      /\bmoussaka\b/,
    ])
  ) {
    return gratinDauphinoisImg;
  }

  // Omelette / frittata / egg dish
  if (
    hasAny(text, [
      /\bomelet/,
      /\bfrittata\b/,
      /\btortilla\b/,
      /\bjajecznic/,
      /\bruhrei\b/,
      /\broerei\b/,
      /\beggerore\b/,
      /\bscrambled\b/,
      /\boeufs? brouill/,
    ])
  ) {
    return omelettePaysanneImg;
  }

  // Cheese board / course
  if (
    category === 'cheese' ||
    hasAny(text, [
      /\bplateau\b/,
      /\bcamembert\b/,
      /\bcomte\b/,
      /\bbrie\b/,
      /\bfromage\b/,
      /\bcheese\b/,
      /\bostetallerken\b/,
      /\bostbricka\b/,
      /\bkaseplatte\b/,
      /\bkaasplank\b/,
      /\bqueso\b/,
      /\bformagg/,
      /\bqueijo\b/,
    ])
  ) {
    return plateauFromagesImg;
  }

  // Roast chicken / poultry / roast meat
  if (
    hasAny(text, [
      /\bpoulet\b/,
      /\bchicken\b/,
      /\bkylling\b/,
      /\bkyckling\b/,
      /\bhahnchen\b/,
      /\bhuhn\b/,
      /\bpollo\b/,
      /\bfrango\b/,
      /\bkip\b/,
      /\bkurczak\b/,
      /\bdinde\b/,
      /\bturkey\b/,
      /\broti\b/,
      /\broast\b/,
      /\bstek\b/,
    ])
  ) {
    return pouletRotiImg;
  }

  return null;
};

export function matchMealImageUrl(
  input: MealImageMatchInput,
  allRecipes: Recipe[] = [],
  language: AppLanguage = 'fr'
): string {
  // 1. Exact ID match from recipe catalog
  if (input.recipeId) {
    const byId = allRecipes.find((r) => r.id === input.recipeId);
    if (byId?.imageUrl) return byId.imageUrl;
  }

  const normTitle = normalizeForMatch(input.title || '');

  // 2. Strong title match against localized & French recipes
  if (normTitle.length >= 4 && allRecipes.length > 0) {
    const byTitle = allRecipes.find((r) => {
      const frTitle = normalizeForMatch(r.title);
      const locTitle = normalizeForMatch(localizeRecipe(r, language).title);
      return (
        frTitle === normTitle ||
        locTitle === normTitle ||
        (frTitle.length >= 8 && (normTitle.includes(frTitle) || frTitle.includes(normTitle))) ||
        (locTitle.length >= 8 && (normTitle.includes(locTitle) || locTitle.includes(normTitle)))
      );
    });
    if (byTitle?.imageUrl) return byTitle.imageUrl;
  }

  // 3. Match primary dish from title ONLY first (prevents side dishes in description stealing the photo)
  const titleMatch = matchDishImageByText(normTitle, input.category);
  if (titleMatch) return titleMatch;

  // 4. Match title + key ingredients
  const ingredientsNorm = normalizeForMatch((input.keyIngredients || []).join(' '));
  const titleAndIngredientsMatch = matchDishImageByText(
    `${normTitle} ${ingredientsNorm}`.trim(),
    input.category
  );
  if (titleAndIngredientsMatch) return titleAndIngredientsMatch;

  // 5. Match full description + title + key ingredients
  const descNorm = normalizeForMatch(input.description || '');
  const fullText = `${normTitle} ${descNorm} ${ingredientsNorm}`.trim();
  const fullMatch = matchDishImageByText(fullText, input.category);
  if (fullMatch) return fullMatch;

  // 6. Category-level fallback
  if (input.category === 'dessert') return tartePommesCrepesImg;
  if (input.category === 'cheese') return plateauFromagesImg;
  if (input.category === 'starter') return saladeFraicheurImg;

  // 7. Ingredient-level fallback if no dish noun matched
  if (hasAny(fullText, [/\briz\b/, /\brice\b/, /\bris\b/, /\breis\b/, /\barroz\b/, /\bryz\b/])) {
    return pouletCurryImg;
  }
  if (hasAny(fullText, [/\bpommes? de terre\b/, /\bpotato/, /\bpotet/, /\bkartoffel/, /\bpatata/])) {
    return poeleeCampagnardeImg;
  }
  if (hasAny(fullText, [/\boeufs?\b/, /\begg/, /\bei\b/, /\beier\b/, /\bhuevo/, /\buov/, /\bjajk/])) {
    return omelettePaysanneImg;
  }

  return pouletRotiImg;
}
