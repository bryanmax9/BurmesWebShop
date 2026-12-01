import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  deleteUser as firebaseDeleteUser,
  reauthenticateWithPopup,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";
import { doc, getDoc, setDoc, deleteDoc, updateDoc, collection, addDoc, query, getDocs, orderBy, where, runTransaction } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { getDriveImageUrl } from "../services/googleDrive";

const USERS_COLLECTION = "users";
const ORDERS_COLLECTION = "orders";
const REQUESTS_COLLECTION = "requests";
const PRODUCTS_COLLECTION = "products";
const GEMSTONES_COLLECTION = "gemstones";
const ROLE_CLIENT = "client";
const ROLE_ADMIN = "admin";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userDoc, setUserDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  const role = userDoc?.role === ROLE_ADMIN ? ROLE_ADMIN : ROLE_CLIENT;
  const isAdmin = role === ROLE_ADMIN;
  const profileNeedsCompletion = !!firebaseUser && !isAdmin && (!userDoc || (userDoc.role === ROLE_CLIENT && userDoc.profileCompleted === false));

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserDoc(null);
        setLoading(false);
        return;
      }
      try {
        if (db) {
          const userRef = doc(db, USERS_COLLECTION, user.uid);
          let snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              email: user.email ?? null,
              displayName: user.displayName ?? null,
              role: ROLE_CLIENT,
              profileCompleted: false,
              fullName: null,
              address: null,
              workTitle: null,
              phone: null,
              hasWhatsApp: true,
              cart: [],
              createdAt: new Date().toISOString(),
            });
            snap = await getDoc(userRef);
          }
          if (snap.exists()) {
            setUserDoc({ id: snap.id, ...snap.data() });
          } else {
            setUserDoc(null);
          }
        } else {
          setUserDoc(null);
        }
      } catch (e) {
        setUserDoc(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const ensureUserDoc = async (uid, data) => {
    if (!db) return;
    const userRef = doc(db, USERS_COLLECTION, uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        email: data.email ?? null,
        displayName: data.displayName ?? null,
        role: ROLE_CLIENT,
        profileCompleted: false,
        fullName: null,
        address: null,
        workTitle: null,
        phone: null,
        hasWhatsApp: true,
        cart: [],
        createdAt: new Date().toISOString(),
      });
    }
  };

  const signUpClient = async (email, password, displayName = "") => {
    if (!auth) throw new Error("Firebase not configured");
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await ensureUserDoc(cred.user.uid, {
      email: cred.user.email,
      displayName: displayName || cred.user.displayName || null,
    });
  };

  const signInClientEmail = async (email, password) => {
    if (!auth) throw new Error("Firebase not configured");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        console.log("❌ Client Login: Incorrect password for", email);
      } else if (err.code === "auth/user-not-found") {
        console.log("❌ Client Login: User not found:", email);
      } else {
        console.error("❌ Client Login Error:", err.code, err.message);
      }
      throw err;
    }
  };

  const signInWithGoogle = async () => {
    if (!auth) throw new Error("Firebase not configured");
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    await ensureUserDoc(cred.user.uid, {
      email: cred.user.email,
      displayName: cred.user.displayName || null,
    });
  };

  const signInAdmin = async (email, password) => {
    if (!auth) throw new Error("Firebase not configured");
    if (!db) throw new Error("Firestore not configured");
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const userRef = doc(db, USERS_COLLECTION, cred.user.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists() || snap.data().role !== ROLE_ADMIN) {
        await firebaseSignOut(auth);
        console.log("❌ Admin Login: Account is not an admin:", email);
        throw new Error("This account is not an admin. Use client sign-in or contact support.");
      }
    } catch (err) {
      if (err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        console.log("❌ Admin Login: Incorrect password for", email);
      } else if (err.code === "auth/user-not-found") {
        console.log("❌ Admin Login: User not found:", email);
      } else if (err.message !== "This account is not an admin. Use client sign-in or contact support.") {
        console.error("❌ Admin Login Error:", err.code, err.message);
      }
      throw err;
    }
  };

  const createOrder = async (productId, productName) => {
    if (!db || !firebaseUser) return null;
    const ref = await addDoc(collection(db, ORDERS_COLLECTION), {
      userId: firebaseUser.uid,
      userEmail: firebaseUser.email || null,
      productId: productId || null,
      productName: productName || "",
      status: "requested",
      createdAt: new Date().toISOString(),
    });
    return ref.id;
  };

  const getMyOrders = async () => {
    if (!db || !firebaseUser) return [];
    const q = query(
      collection(db, ORDERS_COLLECTION),
      where("userId", "==", firebaseUser.uid)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  };

  const updateUserProfile = async (profile) => {
    if (!db || !firebaseUser) throw new Error("Not configured or not signed in");
    const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
    await setDoc(userRef, {
      fullName: profile.fullName ?? null,
      address: profile.address ?? null,
      workTitle: profile.workTitle ?? null,
      phone: profile.phone ?? null,
      hasWhatsApp: profile.hasWhatsApp !== false,
      profileCompleted: true,
    }, { merge: true });
    const snap = await getDoc(userRef);
    if (snap.exists()) setUserDoc({ id: snap.id, ...snap.data() });
  };

  const getCart = () => (userDoc?.cart && Array.isArray(userDoc.cart) ? userDoc.cart : []);

  const setCart = async (cartItems) => {
    if (!db || !firebaseUser) return;
    const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
    await setDoc(userRef, { cart: cartItems || [] }, { merge: true });
    const snap = await getDoc(userRef);
    if (snap.exists()) setUserDoc({ id: snap.id, ...snap.data() });
  };

  const createRequest = async (items) => {
    if (!db || !firebaseUser || !items?.length) return null;
    const uid = firebaseUser.uid;
    const userRef = doc(db, USERS_COLLECTION, uid);
    const now = new Date().toISOString();

    const snap = await getDoc(userRef);
    const data = snap?.exists() ? snap.data() : {};

    // Group quantities per productId
    const qtyByProduct = new Map();
    for (const i of items) {
      const productId = i.productId || i.id;
      if (!productId) continue;
      const q = Math.max(1, Number(i.quantity ?? 1) || 1);
      qtyByProduct.set(productId, (qtyByProduct.get(productId) || 0) + q);
    }

    const requestsCol = collection(db, USERS_COLLECTION, uid, REQUESTS_COLLECTION);
    const reqRef = doc(requestsCol); // create id locally for transaction

    await runTransaction(db, async (tx) => {
      const itemsWithVerifiedPrices = [];
      
      for (const i of items) {
        const productId = i.productId || i.id;
        if (!productId) continue;
        
        const productRef = doc(
          db,
          i.collection === GEMSTONES_COLLECTION ? GEMSTONES_COLLECTION : PRODUCTS_COLLECTION,
          String(productId)
        );
        const pSnap = await tx.get(productRef);
        const p = pSnap.data() || {};
        
        // 1. Stock Check
        const qty = qtyByProduct.get(productId) || 1;
        const stock = p.countInStock;
        if (typeof stock === "number") {
          const next = stock - qty;
          if (next < 0) {
            throw new Error(`Not enough stock for ${p.name || "this product"}. Only ${stock} left.`);
          }
          tx.update(productRef, { countInStock: next, updatedAt: now });
        }

        // 2. Verified Item Data (Price from DB)
        const imageUrl = typeof i.image === "string" && i.image.trim() ? i.image.trim() : null;
        itemsWithVerifiedPrices.push({
          productId: productId,
          collection: i.collection === GEMSTONES_COLLECTION ? GEMSTONES_COLLECTION : null,
          productName: p.name || i.productName || i.name,
          quantity: Math.max(1, Number(i.quantity ?? 1) || 1),
          image: p.image || imageUrl,
          price: p.price != null ? p.price : null, // Trust DB price
          description: p.description || i.description || null,
        });
      }

      tx.set(
        reqRef,
        {
          userId: uid,
          userEmail: firebaseUser.email || data.email || null,
          fullName: data.fullName || null,
          address: data.address || null,
          phone: data.phone || null,
          hasWhatsApp: data.hasWhatsApp !== false,
          items: itemsWithVerifiedPrices,
          status: "pending",
          requestNumber: reqRef.id,
          createdAt: now,
        },
        { merge: true }
      );

      tx.set(userRef, { cart: [] }, { merge: true });
    });

    const snap2 = await getDoc(userRef);
    if (snap2.exists()) setUserDoc({ id: snap2.id, ...snap2.data() });
    return reqRef.id;
  };

  const getMyRequests = async () => {
    if (!db || !firebaseUser) return [];
    const requestsCol = collection(db, USERS_COLLECTION, firebaseUser.uid, REQUESTS_COLLECTION);
    const q = query(requestsCol, orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  };

  const getRequestsForAdmin = async () => {
    if (!db || !firebaseUser) return [];
    const usersSnap = await getDocs(collection(db, USERS_COLLECTION));
    const clientUserIds = usersSnap.docs
      .filter((d) => (d.data().role || "client") === "client")
      .map((d) => d.id);
    const allRequests = [];
    for (const uid of clientUserIds) {
      const requestsCol = collection(db, USERS_COLLECTION, uid, REQUESTS_COLLECTION);
      const q = query(requestsCol, orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      snap.docs.forEach((d) => allRequests.push({ id: d.id, ...d.data(), userId: uid }));
    }
    allRequests.sort((a, b) => {
      const tA = a.createdAt || "";
      const tB = b.createdAt || "";
      return tB.localeCompare(tA);
    });
    return allRequests;
  };

  const getUsersForAdmin = async () => {
    if (!db || !firebaseUser) return [];
    const snapshot = await getDocs(collection(db, USERS_COLLECTION));
    return snapshot.docs
      .filter((d) => (d.data().role || "client") === "client")
      .map((d) => ({ id: d.id, ...d.data() }));
  };

  const updateRequestStatus = async (userId, requestId, status) => {
    if (!db || !firebaseUser) return;
    const ref = doc(db, USERS_COLLECTION, userId, REQUESTS_COLLECTION, requestId);
    await updateDoc(ref, { status: status || "pending" });
  };

  const getProducts = async (categoryId = null, categoryName = null) => {
    if (!db) return [];
    const baseCol = collection(db, PRODUCTS_COLLECTION);
    let q;
    if (categoryId || categoryName) {
      // Match by OID string OR by category name — handles both save formats.
      const filterValues = [...new Set([categoryId, categoryName].filter(Boolean))];
      q = filterValues.length === 1
        ? query(baseCol, where("category", "==", filterValues[0]))
        : query(baseCol, where("category", "in", filterValues));
    } else {
      q = query(baseCol, orderBy("name", "asc"));
    }
    const snapshot = await getDocs(q);
    const list = snapshot.docs.map((d) => {
      const data = d.data() || {};
      const rawImages = Array.isArray(data.images) ? data.images : [];
      const rawIds = Array.isArray(data.driveFileIds)
        ? data.driveFileIds
        : data.driveFileId
        ? [data.driveFileId]
        : [];

      // Normalize images so they always use a Drive thumbnail URL
      let images = rawImages
        .map((u) => getDriveImageUrl(u) || null)
        .filter(Boolean);
      if (!images.length && rawIds.length) {
        images = rawIds
          .map((id) => getDriveImageUrl(id) || null)
          .filter(Boolean);
      }

      const image = images[0] || (data.image ? getDriveImageUrl(data.image) : null);

      return {
        id: d.id,
        ...data,
        image,
        images,
        driveFileIds: rawIds,
      };
    });

    // If we couldn't sort by name in Firestore (when filtering by category),
    // sort the list here so UI ordering is still nice.
    return list.sort((a, b) => {
      const an = (a.name || "").toLowerCase();
      const bn = (b.name || "").toLowerCase();
      return an.localeCompare(bn);
    });
  };

  const createProduct = async (productData) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    const ref = await addDoc(collection(db, PRODUCTS_COLLECTION), {
      name: productData.name || "",
      brand: productData.brand || "Burmes & Co",
      description: productData.description || "",
      price: productData.price != null ? Number(productData.price) : null,
      image: productData.image || null,
      images: Array.isArray(productData.images) ? productData.images : [],
      videos: Array.isArray(productData.videos) ? productData.videos : [],
      videoFileIds: Array.isArray(productData.videoFileIds) ? productData.videoFileIds : [],
      category: productData.category || null,
      countInStock: productData.countInStock != null ? Number(productData.countInStock) : 0,
      isFeatured: productData.isFeatured === true,
      rating: productData.rating != null ? Number(productData.rating) : 0,
      numReviews: productData.numReviews != null ? Number(productData.numReviews) : 0,
      driveFileId: productData.driveFileId || null,
      driveFileIds: Array.isArray(productData.driveFileIds) ? productData.driveFileIds : [],
      sku: productData.sku || null,
      material: productData.material || null,
      gender: productData.gender || null,
      isNovios: productData.isNovios === true,
      noviosCategory: productData.noviosCategory || null,
      gemType: productData.gemType || null,
      isZodiac: productData.isZodiac === true,
      zodiacSign: productData.zodiacSign || null,
      isLetterCollection: productData.isLetterCollection === true,
      letterValue: productData.letterValue || null,
      tallaAmericana: productData.tallaAmericana || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return ref.id;
  };

  const updateProduct = async (productId, productData) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    const ref = doc(db, PRODUCTS_COLLECTION, productId);
    await updateDoc(ref, {
      name: productData.name,
      brand: productData.brand || "Burmes & Co",
      description: productData.description,
      price: productData.price != null ? Number(productData.price) : null,
      image: productData.image || null,
      images: Array.isArray(productData.images) ? productData.images : [],
      videos: Array.isArray(productData.videos) ? productData.videos : [],
      videoFileIds: Array.isArray(productData.videoFileIds) ? productData.videoFileIds : [],
      category: productData.category || null,
      countInStock: productData.countInStock != null ? Number(productData.countInStock) : 0,
      isFeatured: productData.isFeatured === true,
      rating: productData.rating != null ? Number(productData.rating) : 0,
      numReviews: productData.numReviews != null ? Number(productData.numReviews) : 0,
      driveFileId: productData.driveFileId || null,
      driveFileIds: Array.isArray(productData.driveFileIds) ? productData.driveFileIds : [],
      sku: productData.sku || null,
      material: productData.material || null,
      gender: productData.gender || null,
      isNovios: productData.isNovios === true,
      noviosCategory: productData.noviosCategory || null,
      gemType: productData.gemType || null,
      isZodiac: productData.isZodiac === true,
      zodiacSign: productData.zodiacSign || null,
      isLetterCollection: productData.isLetterCollection === true,
      letterValue: productData.letterValue || null,
      tallaAmericana: productData.tallaAmericana || null,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateInventory = async (productId, { inventoryStatus, inventoryNote }) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    const ref = doc(db, PRODUCTS_COLLECTION, productId);
    await updateDoc(ref, {
      inventoryStatus: inventoryStatus || "available",
      inventoryNote: inventoryNote ?? "",
      inventoryUpdatedAt: new Date().toISOString(),
    });
  };

  const deleteProduct = async (productId) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    const productSnap = await getDoc(productRef);
    if (!productSnap.exists()) throw new Error("Product not found");
    const productData = productSnap.data();
    
    // Delete from Firestore
    await deleteDoc(productRef);
    
    // Note: Google Drive deletion is handled in AdminListings component
    // This keeps the deletion logic together with the upload logic
  };

  // ── Loose gemstones (separate Firestore collection) ──────────────────────
  const normalizeGemstone = (d) => {
    const data = d.data() || {};
    const toThumb = (u) => getDriveImageUrl(u) || null;
    const images = (Array.isArray(data.images) ? data.images : []).map(toThumb).filter(Boolean);
    return {
      id: d.id,
      ...data,
      image: images[0] || (data.image ? toThumb(data.image) : null),
      images,
      spinFrames: (Array.isArray(data.spinFrames) ? data.spinFrames : []).map(toThumb).filter(Boolean),
    };
  };

  const GEM_FIELDS = [
    "name", "sku", "description", "gemType", "variety", "colors", "shape", "caratWeight", "price",
    "treatment", "clarityGrade", "fillerType", "certified", "certLab", "certLabName", "certNumber", "origin", "length", "width", "depth",
    "countInStock", "inventoryStatus", "isFeatured",
    "images", "driveFileIds", "videos", "videoFileIds", "spinFrames", "spinFileIds",
  ];

  const pickGemFields = (gemData) => {
    const out = {};
    GEM_FIELDS.forEach((k) => { out[k] = gemData[k] === undefined ? null : gemData[k]; });
    ["images", "driveFileIds", "videos", "videoFileIds", "spinFrames", "spinFileIds", "colors"].forEach((k) => {
      if (!Array.isArray(out[k])) out[k] = [];
    });
    out.image = out.images[0] || null;
    return out;
  };

  const getGemstones = async () => {
    if (!db) return [];
    const snapshot = await getDocs(collection(db, GEMSTONES_COLLECTION));
    return snapshot.docs
      .map(normalizeGemstone)
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  };

  const getGemstone = async (gemId) => {
    if (!db || !gemId) return null;
    const snap = await getDoc(doc(db, GEMSTONES_COLLECTION, String(gemId)));
    return snap.exists() ? normalizeGemstone(snap) : null;
  };

  const createGemstone = async (gemData) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    const now = new Date().toISOString();
    const ref = await addDoc(collection(db, GEMSTONES_COLLECTION), {
      ...pickGemFields(gemData),
      createdAt: now,
      updatedAt: now,
    });
    return ref.id;
  };

  const updateGemstone = async (gemId, gemData) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    await updateDoc(doc(db, GEMSTONES_COLLECTION, gemId), {
      ...pickGemFields(gemData),
      updatedAt: new Date().toISOString(),
    });
  };

  const setGemstoneStatus = async (gemId, inventoryStatus) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    await updateDoc(doc(db, GEMSTONES_COLLECTION, gemId), {
      inventoryStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const deleteGemstone = async (gemId) => {
    if (!db || !firebaseUser) throw new Error("Not authenticated");
    // Drive files are removed by the admin screen (same pattern as products).
    await deleteDoc(doc(db, GEMSTONES_COLLECTION, gemId));
  };

  const signOut = async () => {
    if (auth) await firebaseSignOut(auth);
    setUserDoc(null);
  };

  const deleteUserAccount = async (password) => {
    const currentUser = auth?.currentUser;
    if (!currentUser) throw new Error("Not signed in.");
    const uid = currentUser.uid;
    const isGoogle = currentUser.providerData?.some((p) => p?.providerId === "google.com");
    try {
      if (isGoogle) {
        const provider = new GoogleAuthProvider();
        await reauthenticateWithPopup(currentUser, provider);
      } else {
        if (!password || typeof password !== "string") {
          throw new Error("Please enter your password to confirm account deletion.");
        }
        const credential = EmailAuthProvider.credential(currentUser.email || "", password);
        await reauthenticateWithCredential(currentUser, credential);
      }
    } catch (e) {
      if (e?.code === "auth/invalid-credential" || e?.code === "auth/wrong-password") {
        throw new Error("Incorrect password. Please try again.");
      }
      if (e?.code === "auth/popup-closed-by-user" || e?.code === "auth/cancelled-popup-request") {
        throw new Error("Sign-in was cancelled.");
      }
      throw e;
    }
    if (db) {
      const requestsCol = collection(db, USERS_COLLECTION, uid, REQUESTS_COLLECTION);
      const requestsSnap = await getDocs(requestsCol);
      for (const d of requestsSnap.docs) {
        await deleteDoc(d.ref);
      }
      const userRef = doc(db, USERS_COLLECTION, uid);
      await deleteDoc(userRef);
    }
    try {
      await firebaseDeleteUser(currentUser);
    } catch (e) {
      throw new Error(e?.message || "Could not delete account. Try again or contact support.");
    }
    setUserDoc(null);
    setFirebaseUser(null);
  };

  const value = {
    user: firebaseUser,
    userDoc,
    role,
    isAdmin,
    loading,
    profileNeedsCompletion,
    signUpClient,
    signInClientEmail,
    signInWithGoogle,
    signInAdmin,
    signOut,
    deleteUserAccount,
    updateUserProfile,
    createOrder,
    getMyOrders,
    getCart,
    setCart,
    createRequest,
    getMyRequests,
    getRequestsForAdmin,
    getUsersForAdmin,
    updateRequestStatus,
    getProducts,
    createProduct,
    updateProduct,
    updateInventory,
    deleteProduct,
    getGemstones,
    getGemstone,
    createGemstone,
    updateGemstone,
    setGemstoneStatus,
    deleteGemstone,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
