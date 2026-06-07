// src/firebase.js — Chaanderalo
// Firebase + Google Authentication + Firestore backend

import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
  query,
  orderBy,
  where,
} from "firebase/firestore";

// ── Firebase config (values from .env) ───────────────────────────────────────
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);

// ── Google Auth ───────────────────────────────────────────────────────────────
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

/**
 * Sign in with Google popup — called directly from a click handler (no async before it).
 * Returns the Firebase user.
 */
export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

// Keep this as a no-op export so chaanderalo.jsx import doesn't break
export async function handleGoogleRedirectResult() {
  return null;
}

export async function signOutUser() {
  await signOut(auth);
}

export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

// ── Firestore CRUD helpers ────────────────────────────────────────────────────

/** Fetch all docs from a collection, returns array */
export async function fetchCollection(name) {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Add a new document (auto-ID) */
export async function addDocument(collectionName, data) {
  const ref = await addDoc(collection(db, collectionName), data);
  return ref.id;
}

/** Create or merge-update a document by ID */
export async function setDocument(collectionName, id, data) {
  await setDoc(doc(db, collectionName, String(id)), data, { merge: true });
}

/** Update specific fields of an existing document */
export async function updateDocument(collectionName, id, data) {
  await updateDoc(doc(db, collectionName, String(id)), data);
}

/** Delete a document by ID */
export async function deleteDocument(collectionName, id) {
  await deleteDoc(doc(db, collectionName, String(id)));
}

// ── Per-user cart & wishlist (stored at users/{uid}/cart and users/{uid}/wishlist) ──

/** Load user cart from Firestore → returns array of cart items */
export async function loadUserCart(uid) {
  try {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data().cart || [];
    return [];
  } catch (e) {
    console.warn("loadUserCart failed", e);
    return [];
  }
}

/** Save user cart to Firestore */
export async function saveUserCart(uid, cart) {
  try {
    await setDoc(doc(db, "users", uid), { cart }, { merge: true });
  } catch (e) {
    console.warn("saveUserCart failed", e);
  }
}

/** Load user wishlist from Firestore → returns array of product IDs */
export async function loadUserWishlist(uid) {
  try {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data().wishlist || [];
    return [];
  } catch (e) {
    console.warn("loadUserWishlist failed", e);
    return [];
  }
}

/** Save user wishlist to Firestore */
export async function saveUserWishlist(uid, wishlist) {
  try {
    await setDoc(doc(db, "users", uid), { wishlist }, { merge: true });
  } catch (e) {
    console.warn("saveUserWishlist failed", e);
  }
}

/** Save user profile info on first login */
export async function saveUserProfile(uid, profile) {
  try {
    await setDoc(doc(db, "users", uid), {
      name: profile.name,
      email: profile.email,
      photoURL: profile.photoURL || null,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (e) {
    console.warn("saveUserProfile failed", e);
  }
}

// ── Store data loader — loads catalog from Firestore ─────────────────────────
export async function loadStoreFromFirebase() {
  const [products, categories, banners, announcementsRaw] = await Promise.all([
    fetchCollection("products"),
    fetchCollection("categories"),
    fetchCollection("banners"),
    fetchCollection("announcements"),
  ]);
  // announcements stored as { id, text, order } docs
  const announcements = announcementsRaw
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((a) => a.text);
  return { products, categories, banners, announcements };
}

// ── Save full catalog collections to Firestore (admin) ───────────────────────
export async function saveCatalogToFirebase(key, items) {
  try {
    if (key === "announcements") {
      // announcements is a plain array of strings
      const snap = await getDocs(collection(db, "announcements"));
      for (const d of snap.docs) await deleteDoc(d.ref);
      for (let i = 0; i < items.length; i++) {
        await addDoc(collection(db, "announcements"), { text: items[i], order: i });
      }
      return;
    }
    // products, categories, banners — array of objects with id
    for (const item of items) {
      if (item.id) {
        await setDoc(doc(db, key, String(item.id)), item, { merge: true });
      }
    }
  } catch (e) {
    console.warn("saveCatalogToFirebase failed", e);
  }
}

export async function deleteCatalogItem(collectionName, id) {
  await deleteDoc(doc(db, collectionName, String(id)));
}

// ── Firestore Reviews API ──────────────────────────────────────────────────────
export async function fetchProductReviews(productId) {
  try {
    const q = query(
      collection(db, "reviews"),
      where("productId", "==", String(productId)),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn("fetchProductReviews failed", e);
    return [];
  }
}

export async function addProductReview(productId, reviewData) {
  try {
    const docRef = await addDoc(collection(db, "reviews"), {
      productId: String(productId),
      name: reviewData.name || "Anonymous",
      photoURL: reviewData.photoURL || null,
      rating: Number(reviewData.rating) || 5,
      text: reviewData.text || "",
      date: reviewData.date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      createdAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (e) {
    console.warn("addProductReview failed", e);
    throw e;
  }
}

export async function updateProductRatingAndReviews(productId) {
  try {
    const reviews = await fetchProductReviews(productId);
    const reviewsCount = reviews.length;
    if (reviewsCount === 0) return;
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount;
    const roundedRating = Math.round(avgRating * 10) / 10;
    await updateDoc(doc(db, "products", String(productId)), {
      rating: roundedRating,
      reviews: reviewsCount,
    });
  } catch (e) {
    console.warn("updateProductRatingAndReviews failed", e);
  }
}

// ── Firestore Orders API ──────────────────────────────────────────────────────
export async function createCustomerOrder(orderData) {
  try {
    const docRef = await addDoc(collection(db, "orders"), {
      ...orderData,
      createdAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (e) {
    console.warn("createCustomerOrder failed", e);
    throw e;
  }
}

export async function loadUserOrders(uid) {
  try {
    const q = query(
      collection(db, "orders"),
      where("userId", "==", String(uid)),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn("loadUserOrders failed", e);
    return [];
  }
}

export async function loadAllOrders() {
  try {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn("loadAllOrders failed", e);
    return [];
  }
}

export async function updateOrderStatusInDb(orderId, newStatus) {
  try {
    await updateDoc(doc(db, "orders", String(orderId)), {
      status: String(newStatus),
    });
  } catch (e) {
    console.warn("updateOrderStatusInDb failed", e);
    throw e;
  }
}