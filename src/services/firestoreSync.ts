import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  db,
  OperationType,
  handleFirestoreError,
  deleteCurrentFirebaseAuthUser,
} from '../firebase';
import type {
  CookingMethod,
  PantryItem,
  Recipe,
  StoreBrand,
  UserEnergySettings,
  UserProfile,
} from '../types';

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

const VALID_COOKING_METHODS = new Set<CookingMethod>([
  'oven_electric',
  'oven_gas',
  'induction',
  'vitroceramic',
  'electric_plate',
  'gas_hob',
  'air_fryer',
  'pressure_cooker',
  'slow_cooker',
  'no_cook',
]);

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  if (cleaned.length > 0 && VALID_ID_RE.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}_${Date.now()}`;
}

function clampStr(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function clampNum(val: number | undefined | null, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export interface HydratedUserData {
  profile: UserProfile;
  selectedRecipeIds?: string[];
  energySettings?: UserEnergySettings;
}

function mapDocToUserProfile(uid: string, data: Record<string, any>): HydratedUserData {
  const sub = data.subscription || {};
  const profile: UserProfile = {
    id: uid,
    firstName: String(data.firstName || 'Membre'),
    lastName: String(data.lastName || ''),
    email: String(data.email || ''),
    city: String(data.city || ''),
    postalCode: String(data.postalCode || ''),
    householdSize: clampNum(data.householdSize, 1, 20, 2),
    favoriteStores: Array.isArray(data.favoriteStores)
      ? (data.favoriteStores.slice(0, 10) as StoreBrand[])
      : [],
    weeklyBudgetGoal: clampNum(data.weeklyBudgetGoal, 0, 10000, 60),
    subscription: {
      tier:
        sub.tier === 'club_premium' || sub.tier === 'club_family' ? sub.tier : 'free',
      billingCycle: sub.billingCycle === 'annual' ? 'annual' : 'monthly',
      status:
        sub.status === 'trial' || sub.status === 'canceled' ? sub.status : 'active',
      startDate: String(sub.startDate || new Date().toISOString().split('T')[0]),
      renewalDate: String(sub.renewalDate || new Date().toISOString().split('T')[0]),
      pricePaid: clampNum(sub.pricePaid, 0, 1000, 0),
      autoRenew: Boolean(sub.autoRenew),
      ...(sub.paymentMethod && typeof sub.paymentMethod === 'object'
        ? { paymentMethod: sub.paymentMethod }
        : {}),
    },
    createdAt: toIsoString(data.createdAt),
  };

  return {
    profile,
    selectedRecipeIds: Array.isArray(data.selectedRecipeIds)
      ? data.selectedRecipeIds.filter((x: unknown) => typeof x === 'string').slice(0, 100)
      : undefined,
    energySettings:
      data.energySettings && typeof data.energySettings === 'object'
        ? (data.energySettings as UserEnergySettings)
        : undefined,
  };
}

export async function ensureUserProfileDoc(authUser: User): Promise<HydratedUserData> {
  const uid = authUser.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return mapDocToUserProfile(uid, snap.data() as Record<string, any>);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const displayParts = (authUser.displayName || '').trim().split(/\s+/).filter(Boolean);
  const firstName = clampStr(displayParts[0] || authUser.email?.split('@')[0] || 'Membre', 80);
  const lastName = clampStr(displayParts.slice(1).join(' '), 80);
  const today = new Date().toISOString().split('T')[0];

  const payload = {
    uid,
    firstName: firstName || 'Membre',
    lastName,
    email: clampStr(authUser.email, 200),
    city: '',
    postalCode: '',
    householdSize: 2,
    favoriteStores: [] as string[],
    weeklyBudgetGoal: 60,
    subscription: {
      tier: 'free',
      billingCycle: 'monthly',
      status: 'active',
      startDate: today,
      renewalDate: today,
      pricePaid: 0,
      autoRenew: false,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return {
    profile: {
      id: uid,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      city: '',
      postalCode: '',
      householdSize: 2,
      favoriteStores: [],
      weeklyBudgetGoal: 60,
      subscription: payload.subscription as UserProfile['subscription'],
      createdAt: new Date().toISOString(),
    },
  };
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<Pick<UserProfile, 'firstName' | 'lastName' | 'city' | 'postalCode' | 'householdSize' | 'favoriteStores' | 'weeklyBudgetGoal'>>
): Promise<void> {
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const sanitized: Record<string, any> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.firstName !== undefined) {
    sanitized.firstName = clampStr(updates.firstName, 80) || 'Membre';
  }
  if (updates.lastName !== undefined) {
    sanitized.lastName = clampStr(updates.lastName, 80);
  }
  if (updates.city !== undefined) {
    sanitized.city = clampStr(updates.city, 120);
  }
  if (updates.postalCode !== undefined) {
    sanitized.postalCode = clampStr(updates.postalCode, 20);
  }
  if (updates.householdSize !== undefined) {
    sanitized.householdSize = clampNum(updates.householdSize, 1, 20, 2);
  }
  if (updates.favoriteStores !== undefined) {
    sanitized.favoriteStores = updates.favoriteStores
      .map((s) => clampStr(String(s), 60))
      .filter(Boolean)
      .slice(0, 10);
  }
  if (updates.weeklyBudgetGoal !== undefined) {
    sanitized.weeklyBudgetGoal = clampNum(updates.weeklyBudgetGoal, 0, 10000, 60);
  }

  try {
    await updateDoc(ref, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveUserSelectedRecipes(uid: string, recipeIds: string[]): Promise<void> {
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safeIds = recipeIds
    .map((id) => clampStr(id, 128))
    .filter((id) => VALID_ID_RE.test(id))
    .slice(0, 100);
  try {
    await updateDoc(ref, {
      selectedRecipeIds: safeIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveUserEnergySettings(
  uid: string,
  settings: UserEnergySettings
): Promise<void> {
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const cleanSettings: UserEnergySettings = {
    electricityPricePerKwh: clampNum(settings.electricityPricePerKwh, 0, 10, 0.2),
    gasPricePerKwh: clampNum(settings.gasPricePerKwh, 0, 10, 0.2),
    ...(settings.gasPricingUnit === 'kwh' || settings.gasPricingUnit === 'therm'
      ? { gasPricingUnit: settings.gasPricingUnit }
      : {}),
    ...(settings.gasPricePerTherm !== undefined
      ? { gasPricePerTherm: clampNum(settings.gasPricePerTherm, 0, 200, 5.91) }
      : {}),
    preferredEquipments: {
      oven: settings.preferredEquipments?.oven || 'oven_electric',
      hob: settings.preferredEquipments?.hob || 'induction',
    },
    ...(Array.isArray(settings.customAppliances)
      ? { customAppliances: settings.customAppliances.slice(0, 30) }
      : {}),
  };
  try {
    await updateDoc(ref, {
      energySettings: cleanSettings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function cancelUserSubscriptionInCloud(
  uid: string,
  currentSub: UserProfile['subscription']
): Promise<void> {
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      subscription: {
        tier: currentSub.tier,
        billingCycle: currentSub.billingCycle,
        status: 'canceled',
        startDate: currentSub.startDate,
        renewalDate: currentSub.renewalDate,
        pricePaid: currentSub.pricePaid,
        autoRenew: false,
        ...(currentSub.paymentMethod ? { paymentMethod: currentSub.paymentMethod } : {}),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

// -------------------------------------------------------------
// Pantry subcollection
// -------------------------------------------------------------
export async function loadUserPantry(uid: string): Promise<PantryItem[]> {
  const colPath = `users/${uid}/pantry`;
  try {
    const q = query(
      collection(db, 'users', uid, 'pantry'),
      where('uid', '==', uid),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        normalizedKey: String(data.normalizedKey || ''),
        ...(data.category ? { category: String(data.category) } : {}),
        ...(data.storageType ? { storageType: String(data.storageType) } : {}),
        quantity: Number(data.quantity) || 0,
        unit: String(data.unit || ''),
        ...(data.expirationDate ? { expirationDate: String(data.expirationDate) } : {}),
        ...(data.lastUpdated ? { lastUpdated: String(data.lastUpdated) } : {}),
        ...(data.notes ? { notes: String(data.notes) } : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

function buildPantryDocPayload(uid: string, item: PantryItem, includeCreatedAt: boolean) {
  const safeId = sanitizeId(item.id, 'pantry');
  const payload: Record<string, any> = {
    id: safeId,
    uid,
    name: clampStr(item.name, 120) || 'Produit',
    normalizedKey: clampStr(item.normalizedKey, 120),
    quantity: clampNum(item.quantity, 0, 100000, 0),
    unit: clampStr(item.unit, 30),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) payload.createdAt = serverTimestamp();
  if (item.category !== undefined) payload.category = clampStr(item.category, 60);
  if (item.storageType !== undefined) payload.storageType = clampStr(item.storageType, 40);
  if (item.expirationDate !== undefined) payload.expirationDate = clampStr(item.expirationDate, 30);
  if (item.lastUpdated !== undefined) payload.lastUpdated = clampStr(item.lastUpdated, 30);
  if (item.notes !== undefined) payload.notes = clampStr(item.notes, 300);
  return { safeId, payload };
}

export async function savePantryItemToCloud(uid: string, item: PantryItem): Promise<string> {
  const safeId = sanitizeId(item.id, 'pantry');
  const itemPath = `users/${uid}/pantry/${safeId}`;
  const ref = doc(db, 'users', uid, 'pantry', safeId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { payload } = buildPantryDocPayload(uid, { ...item, id: safeId }, false);
      const { id: _id, uid: _uid, ...updates } = payload;
      await updateDoc(ref, updates);
    } else {
      const { payload } = buildPantryDocPayload(uid, { ...item, id: safeId }, true);
      await setDoc(ref, payload);
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, itemPath);
  }
}

export async function deletePantryItemFromCloud(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId, 'pantry');
  const itemPath = `users/${uid}/pantry/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'pantry', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, itemPath);
  }
}

// -------------------------------------------------------------
// Recipes subcollection (stores user-imported / custom recipes)
// -------------------------------------------------------------
export async function loadUserRecipes(uid: string): Promise<Recipe[]> {
  const colPath = `users/${uid}/recipes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'recipes'),
      where('uid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        description: String(data.description || ''),
        servings: Number(data.servings) || 4,
        prepTimeMinutes: Number(data.prepTimeMinutes) || 0,
        cookTimeMinutes: Number(data.cookTimeMinutes) || 0,
        cookingMethod: VALID_COOKING_METHODS.has(data.cookingMethod)
          ? (data.cookingMethod as CookingMethod)
          : 'induction',
        ...(data.cookingTempCelsius !== undefined
          ? { cookingTempCelsius: Number(data.cookingTempCelsius) }
          : {}),
        category: String(data.category || 'Plat complet'),
        ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
        instructions: Array.isArray(data.instructions) ? data.instructions : [],
        ...(data.imageUrl ? { imageUrl: String(data.imageUrl) } : {}),
        ...(data.sourceUrl ? { sourceUrl: String(data.sourceUrl) } : {}),
        ...(data.isFavorite !== undefined ? { isFavorite: Boolean(data.isFavorite) } : {}),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserRecipeToCloud(uid: string, recipe: Recipe): Promise<string> {
  const safeId = sanitizeId(recipe.id, 'rec');
  const recipePath = `users/${uid}/recipes/${safeId}`;
  const ref = doc(db, 'users', uid, 'recipes', safeId);

  const method: CookingMethod = VALID_COOKING_METHODS.has(recipe.cookingMethod)
    ? recipe.cookingMethod
    : 'induction';

  const baseData: Record<string, any> = {
    title: clampStr(recipe.title, 160) || 'Recette',
    description: clampStr(recipe.description, 1000),
    servings: clampNum(recipe.servings, 1, 100, 4),
    prepTimeMinutes: clampNum(recipe.prepTimeMinutes, 0, 1440, 0),
    cookTimeMinutes: clampNum(recipe.cookTimeMinutes, 0, 1440, 0),
    cookingMethod: method,
    category: clampStr(recipe.category, 60) || 'Plat complet',
    ingredients: (recipe.ingredients || []).slice(0, 60),
    instructions: (recipe.instructions || [])
      .map((s) => clampStr(s, 1000))
      .filter(Boolean)
      .slice(0, 40),
    updatedAt: serverTimestamp(),
  };

  if (recipe.cookingTempCelsius !== undefined) {
    baseData.cookingTempCelsius = clampNum(recipe.cookingTempCelsius, 0, 400, 180);
  }
  if (recipe.imageUrl && /^https?:\/\//i.test(recipe.imageUrl)) {
    baseData.imageUrl = clampStr(recipe.imageUrl, 500);
  }
  if (recipe.sourceUrl && /^https?:\/\//i.test(recipe.sourceUrl)) {
    baseData.sourceUrl = clampStr(recipe.sourceUrl, 500);
  }
  if (recipe.isFavorite !== undefined) {
    baseData.isFavorite = Boolean(recipe.isFavorite);
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        id: safeId,
        uid,
        createdAt: serverTimestamp(),
      });
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, recipePath);
  }
}

// -------------------------------------------------------------
// Complete Account & Cloud Data Deletion (Google Play compliant)
// -------------------------------------------------------------
export async function deleteAccountAndAllData(uid: string): Promise<void> {
  // Delete pantry items in batches
  const pantryQ = query(collection(db, 'users', uid, 'pantry'), where('uid', '==', uid), limit(200));
  const pantrySnap = await getDocs(pantryQ);
  if (!pantrySnap.empty) {
    const batch = writeBatch(db);
    pantrySnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  // Delete saved recipes in batches
  const recipesQ = query(collection(db, 'users', uid, 'recipes'), where('uid', '==', uid), limit(100));
  const recipesSnap = await getDocs(recipesQ);
  if (!recipesSnap.empty) {
    const batch = writeBatch(db);
    recipesSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  // Delete profile doc
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }

  // Delete Firebase Auth account (re-authenticates if needed)
  await deleteCurrentFirebaseAuthUser();
}
