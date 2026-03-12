/**
 * State Management for SeaLand Trip
 * Handles localStorage + IndexedDB persistence for Users, Auth, Cart, Wishlist, Reviews, etc.
 * Ported from vanilla JS to TypeScript for Next.js (client-side only).
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { hashPassword, generateSecureId } from '@/lib/security';

const STORAGE_KEYS = {
  USERS: 'sealand_users',
  CURRENT_USER: 'sealand_current_user',
  REVIEWS: 'sealand_reviews',
  WISHLIST: 'sealand_wishlist',
  CART: 'sealand_cart',
  LANGUAGE: 'sealand_language',
  CURRENCY: 'sealand_currency',
  TOURS: 'sealand_tours',
  GUEST_BOOKINGS: 'sealand_guest_bookings',
  POSTS: 'sealand_posts',
  TRAFFIC: 'sealand_traffic',
  NEWSLETTER: 'sealand_newsletter',
  GALLERY: 'sealand_gallery',
  DESTINATIONS: 'sealand_destinations',
};

export const DEFAULT_DESTINATIONS = [
  { id: 1, name: 'Istanbul', image: '/fotolar/10.jpg', tours: '120+', langKey: 'istanbul' },
  { id: 2, name: 'Cappadocia', image: '/fotolar/28.jpg', tours: '45+', langKey: 'cappadocia' },
  { id: 3, name: 'Izmir', image: '/fotolar/17.jpg', tours: '30+', langKey: 'izmir' },
  { id: 4, name: 'Pamukkale', image: '/fotolar/26.jpg', tours: '25+', langKey: 'pamukkale' },
  { id: 5, name: 'Bursa', image: '/fotolar/35.jpg', tours: '15+', langKey: 'bursa' },
  { id: 6, name: 'Sile', image: '/fotolar/13.jpg', tours: '10+', langKey: 'sile' },
  { id: 7, name: 'Sapanca', image: '/fotolar/20.jpg', tours: '15+', langKey: 'sapanca' },
];

export const DEFAULT_TOURS = [
  {
    id: 1,
    title: 'Bosphorus Sunset Cruise on Luxury Yacht',
    image: '/fotolar/8.jpg',
    mainImage: '/fotolar/8.jpg',
    sideImages: ['/fotolar/1.jpg', '/fotolar/2.jpg'],
    duration: '2 Hours',
    durationHours: 2,
    rating: 4.9,
    reviews: 1240,
    price: 45,
    category: 'Sunset Cruises',
    location: 'Istanbul',
    badge: 'Bestseller',
    highlights: [
      'Sail between two continents (Europe & Asia)',
      'Admire Dolmabahce Palace and Rumeli Fortress',
      'Professional live guide onboard',
      'Complimentary Turkish tea and Nescafé',
    ],
    itinerary: [
      { title: 'Meeting point', desc: 'Kabataş İskelesi', icon: 'map-pin', type: 'pin-start', duration: '15 min before', coords: [41.0337, 28.9921] },
      { title: 'Boarding', desc: 'Luxury yacht departs', icon: 'ship', duration: '10 min', coords: [41.035, 28.994] },
      { title: 'Dolmabahçe Palace', desc: 'Passing by magnificent palace', icon: 'camera', type: 'pin-location', duration: 'Passing by', coords: [41.0394, 29.0024] },
      { title: 'Return', desc: 'Back at Kabataş Pier', icon: 'anchor', type: 'pin-start', duration: 'End', coords: [41.0337, 28.9921] },
    ],
  },
  {
    id: 2,
    title: 'Dinner Cruise With Turkish Night Shows',
    image: '/fotolar/14.jpg',
    mainImage: '/fotolar/14.jpg',
    sideImages: ['/fotolar/15.jpg', '/fotolar/16.jpg'],
    duration: '3.5 Hours',
    durationHours: 3.5,
    rating: 4.8,
    reviews: 3150,
    price: 65,
    category: 'Dinner Shows',
    location: 'Istanbul',
    badge: 'Most Popular',
    highlights: ['Traditional Turkish folk dance shows', 'International dinner menu', 'Views of illuminated bridges', 'Unlimited soft drinks'],
    itinerary: [
      { title: 'Pick-up', desc: 'Shuttle from hotels', icon: 'bus', type: 'pin-start', duration: '30-45 min', coords: [41.0082, 28.9784] },
      { title: 'Welcome', desc: 'Embarkation and drinks', icon: 'glass-water', duration: '20 min', coords: [41.0337, 28.9921] },
      { title: 'Shows', desc: 'Belly dance and folk shows', icon: 'music', type: 'pin-location', duration: '120 min', coords: [41.041, 29.01] },
    ],
  },
  {
    id: 3,
    title: 'SeaLand Ricos Private Private Yacht',
    image: '/fotolar/2.jpg',
    mainImage: '/fotolar/2.jpg',
    sideImages: ['/fotolar/3.jpg', '/fotolar/4.jpg'],
    duration: '2-4 Hours',
    durationHours: 3,
    rating: 5.0,
    reviews: 420,
    price: 250,
    category: 'Private Yachts',
    location: 'Istanbul',
    badge: 'Premium',
    highlights: ['Fully private for your group', 'Customizable route', 'Experienced VIP service', 'Complimentary snacks'],
    itinerary: [
      { title: 'VIP Meet', desc: 'Meet at central pier', icon: 'user-check', type: 'pin-start', duration: 'Flex', coords: [41.0337, 28.9921] },
      { title: 'Cruising', desc: 'Custom route along Bosphorus', icon: 'anchor', duration: '90 min', coords: [41.045, 29.015] },
    ],
  },
  { id: 4, title: 'Morning Bosphorus Cruise Tour', image: '/fotolar/3.jpg', mainImage: '/fotolar/3.jpg', sideImages: ['/fotolar/1.jpg', '/fotolar/2.jpg'], duration: '2 Hours', durationHours: 2, rating: 4.7, reviews: 840, price: 35, category: 'City Tours', location: 'Istanbul', badge: 'Early Bird', highlights: ['Morning breeze', 'Live guided tour'], itinerary: [] },
  { id: 5, title: 'Istanbul Full Day Old City & Bosphorus', image: '/fotolar/6.jpg', mainImage: '/fotolar/6.jpg', sideImages: ['/fotolar/7.jpg', '/fotolar/8.jpg'], duration: '8 Hours', durationHours: 8, rating: 4.9, reviews: 2100, price: 85, category: 'City Tours', location: 'Istanbul', badge: 'All-Inclusive', highlights: ['Hagia Sophia & Blue Mosque'], itinerary: [] },
  { id: 6, title: 'Afternoon Bosphorus Cruise Tour', image: '/fotolar/1.jpg', mainImage: '/fotolar/1.jpg', sideImages: ['/fotolar/2.jpg', '/fotolar/3.jpg'], duration: '2 Hours', durationHours: 2, rating: 4.6, reviews: 620, price: 40, category: 'City Tours', location: 'Istanbul', badge: 'Daily', highlights: ['Afternoon break', 'Historical monuments'], itinerary: [] },
  { id: 7, title: 'Istanbul Princes Islands Tour + Lunch', image: '/fotolar/5.png', mainImage: '/fotolar/5.png', sideImages: ['/fotolar/10.jpg', '/fotolar/17.jpg'], duration: '6 Hours', durationHours: 6, rating: 4.8, reviews: 950, price: 55, category: 'City Tours', location: 'Istanbul', badge: 'Full Day', highlights: ['Büyükada escape', 'Seafood lunch'], itinerary: [] },
  { id: 8, title: 'Green Bursa Tour from Istanbul', image: '/fotolar/13.jpg', mainImage: '/fotolar/13.jpg', sideImages: ['/fotolar/14.jpg', '/fotolar/15.jpg'], duration: '10 Hours', durationHours: 10, rating: 4.7, reviews: 780, price: 95, category: 'City Tours', location: 'Bursa', badge: 'Nature', highlights: ['First Ottoman capital', 'Uludağ Mountain'], itinerary: [] },
];

const DEFAULT_POSTS = [
  {
    id: 'p1',
    title: 'Top 10 Things to Do in Istanbul',
    slug: 'top-10-istanbul',
    status: 'published',
    author: 'Admin',
    date: '2024-03-01',
    views: 1240,
    seo_score: 'good',
    readability: 'good',
    categories: ['Travel Tips'],
    is_cornerstone: true,
    meta_description: 'Discover the best attractions in Istanbul from the Bosphorus to the Grand Bazaar.',
    focus_keyphrase: 'things to do in Istanbul',
    content: JSON.stringify([
      { type: 'image', value: '/fotolar/8.jpg' },
      { type: 'heading', value: '1. Sail the Bosphorus' },
      { type: 'text', value: 'The heart of Istanbul is the Bosphorus strait. A sunset cruise is the perfect way to see the city skyline and historical palaces.' },
      { type: 'heading', value: '2. Visit Hagia Sophia' },
      { type: 'text', value: 'A masterpiece of architecture, Hagia Sophia is a must-see for every traveler.' },
    ]),
    outgoing_links: 5,
    incoming_links: 12,
  },
  {
    id: 'p2',
    title: 'Luxury Yacht Guide: Bosphorus Dreams',
    slug: 'yacht-guide',
    status: 'draft',
    author: 'Editor',
    date: '2024-03-02',
    views: 0,
    seo_score: 'ok',
    readability: 'needs_improvement',
    categories: ['Luxury'],
    is_cornerstone: false,
    meta_description: 'How to choose the perfect private yacht for your Bosphorus cruise.',
    focus_keyphrase: 'luxury yacht Bosphorus',
    content: JSON.stringify([
      { type: 'heading', value: 'Choosing Your Vessel' },
      { type: 'text', value: 'From intimate 2-person yachts to large celebration vessels, here is what to look for.' },
    ]),
    outgoing_links: 2,
    incoming_links: 3,
  },
];

// --- IndexedDB helpers ---
const DB_NAME = 'SeaLandDB';
const DB_VERSION = 2;
const POSTS_STORE = 'posts';
const GALLERY_STORE = 'gallery';

let _postsCache: any[] | null = null;
let _galleryCache: any[] | null = null;
let _initialized = false;

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(POSTS_STORE)) {
        db.createObjectStore(POSTS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(GALLERY_STORE)) {
        db.createObjectStore(GALLERY_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = (e: any) => resolve(e.target.result);
    request.onerror = (e: any) => reject(e.target.error);
  });
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export const State = {
  get isInitialized() {
    return _initialized;
  },

  async init() {
    if (!isBrowser()) return;
    console.log('State initializing...');
    this.getTours();

    const users = this.getUsers();
    if (!users.find((u: any) => u.role === 'Admin')) {
      hashPassword('sealandadmin123!').then((hashed) => {
        users.push({
          id: 'admin-primary',
          email: 'admin@sealandtrip.com',
          password: hashed,
          name: 'Master Admin',
          wishlist: [],
          cart: [],
          bookings: [],
          role: 'Admin',
        });
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      });
    }

    try {
      const db = await getDB();

      // Posts
      const txPosts = db.transaction(POSTS_STORE, 'readonly');
      const storePosts = txPosts.objectStore(POSTS_STORE);
      const allPosts: any[] = await new Promise((resolve) => {
        const req = storePosts.getAll();
        req.onsuccess = () => resolve(req.result);
      });

      const postsInitialized = localStorage.getItem('sealand_posts_initialized');
      if (allPosts.length === 0 && !postsInitialized) {
        const txWrite = db.transaction(POSTS_STORE, 'readwrite');
        const storeWrite = txWrite.objectStore(POSTS_STORE);
        DEFAULT_POSTS.forEach((p) => storeWrite.put(p));
        _postsCache = DEFAULT_POSTS;
        localStorage.setItem('sealand_posts_initialized', 'true');
      } else {
        _postsCache = allPosts;
      }

      // Gallery
      const txGallery = db.transaction(GALLERY_STORE, 'readonly');
      const storeGallery = txGallery.objectStore(GALLERY_STORE);
      _galleryCache = await new Promise((resolve) => {
        const req = storeGallery.getAll();
        req.onsuccess = () => resolve(req.result);
      });

      const oldGallery = JSON.parse(localStorage.getItem(STORAGE_KEYS.GALLERY) || '[]');
      if (oldGallery.length > 0) {
        const txMigrate = db.transaction(GALLERY_STORE, 'readwrite');
        const storeMigrate = txMigrate.objectStore(GALLERY_STORE);
        for (const url of oldGallery) {
          if (!_galleryCache!.find((g: any) => g.url === url)) {
            const newItem = { url, date: Date.now() };
            storeMigrate.add(newItem);
            _galleryCache!.push(newItem);
          }
        }
        localStorage.removeItem(STORAGE_KEYS.GALLERY);
      }
    } catch (e) {
      console.warn('IndexedDB init error, using defaults.', e);
      _postsCache = DEFAULT_POSTS;
      _galleryCache = [];
    }

    this.logVisit();
    _initialized = true;
    console.log('State initialized.');
  },

  checkAdminAuth() {
    if (!isBrowser()) return;
    if (!this.isAdmin()) {
      window.location.href = '/';
    }
  },

  // --- SETTINGS ---
  getLanguage(): string {
    if (!isBrowser()) return 'en';
    return localStorage.getItem(STORAGE_KEYS.LANGUAGE) || 'en';
  },
  setLanguage(lang: string) {
    if (!isBrowser()) return;
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
    window.dispatchEvent(new CustomEvent('languageChange', { detail: lang }));
  },
  getCurrency(): string {
    if (!isBrowser()) return 'EUR';
    return localStorage.getItem(STORAGE_KEYS.CURRENCY) || 'EUR';
  },
  setCurrency(curr: string) {
    if (!isBrowser()) return;
    localStorage.setItem(STORAGE_KEYS.CURRENCY, curr);
    window.dispatchEvent(new CustomEvent('currencyChange', { detail: curr }));
  },

  // --- AUTHENTICATION ---
  getUsers(): any[] {
    if (!isBrowser()) return [];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  },

  getCurrentUser(): any | null {
    if (!isBrowser()) return null;
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null');
  },

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user && user.role === 'Admin';
  },

  setCurrentUser(user: any) {
    if (!isBrowser()) return;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('authChange', { detail: user }));
  },

  async register(email: string, password: string, name: string) {
    const users = this.getUsers();
    if (users.find((u: any) => u.email === email)) return { success: false, message: 'User already exists' };
    const role = users.length === 0 ? 'Admin' : 'User';
    const hashed = await hashPassword(password);
    const newUser = { id: generateSecureId(), email, password: hashed, name, wishlist: [], cart: [], bookings: [], role };
    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    return { success: true };
  },

  async login(email: string, password: string) {
    const users = this.getUsers();
    const hashed = await hashPassword(password);
    const user = users.find((u: any) => u.email === email && u.password === hashed);
    if (user) {
      this.setCurrentUser(user);
      return { success: true, user };
    }
    return { success: false, message: 'Invalid credentials' };
  },

  updateUserRole(userId: any, newRole: string) {
    const users = this.getUsers();
    const userIdx = users.findIndex((u: any) => u.id == userId);
    if (userIdx > -1) {
      users[userIdx].role = newRole;
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      const currentUser = this.getCurrentUser();
      if (currentUser && currentUser.id == userId) {
        currentUser.role = newRole;
        this.setCurrentUser(currentUser);
      }
      return true;
    }
    return false;
  },

  updateUserData(updatedUser: any) {
    if (!isBrowser()) return false;
    const users = this.getUsers();
    const index = users.findIndex((u: any) => u.id === updatedUser.id);
    if (index > -1) {
      users[index] = updatedUser;
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
      return true;
    }
    return false;
  },

  async changePassword(oldPassword: string, newPassword: string) {
    const user = this.getCurrentUser();
    if (!user) return { success: false, message: 'Not logged in' };
    const users = this.getUsers();
    const userInDb = users.find((u: any) => u.id == user.id);
    const oldHashed = await hashPassword(oldPassword);
    if (userInDb.password !== oldHashed) {
      return { success: false, message: 'Current password is incorrect' };
    }
    const newHashed = await hashPassword(newPassword);
    userInDb.password = newHashed;
    user.password = newHashed;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    this.setCurrentUser(user);
    return { success: true };
  },

  logout() {
    if (!isBrowser()) return;
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    window.dispatchEvent(new CustomEvent('authChange', { detail: null }));
  },

  // --- WISHLIST ---
  getWishlist(): number[] {
    if (!isBrowser()) return [];
    const user = this.getCurrentUser();
    if (user) return user.wishlist || [];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.WISHLIST) || '[]');
  },

  toggleWishlist(tourId: number): boolean {
    const items = this.getWishlist();
    const index = items.indexOf(tourId);
    if (index > -1) {
      items.splice(index, 1);
    } else {
      items.push(tourId);
    }
    const user = this.getCurrentUser();
    if (user) {
      user.wishlist = items;
      this.updateUserData(user);
    } else {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(items));
    }
    window.dispatchEvent(new CustomEvent('wishlistChange', { detail: items }));
    return items.includes(tourId);
  },

  // --- CART ---
  getCart(): any[] {
    if (!isBrowser()) return [];
    const user = this.getCurrentUser();
    if (user) return user.cart || [];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.CART) || '[]');
  },

  addToCart(item: any) {
    const cart = this.getCart();
    cart.push({ ...item, cartId: Date.now() });
    const user = this.getCurrentUser();
    if (user) {
      user.cart = cart;
      this.updateUserData(user);
    } else {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    }
    window.dispatchEvent(new CustomEvent('cartChange', { detail: cart }));
  },

  removeFromCart(cartId: number) {
    let cart = this.getCart();
    cart = cart.filter((item: any) => item.cartId !== cartId);
    const user = this.getCurrentUser();
    if (user) {
      user.cart = cart;
      this.updateUserData(user);
    } else {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    }
    window.dispatchEvent(new CustomEvent('cartChange', { detail: cart }));
  },

  // --- BOOKINGS ---
  getBookings(): any[] {
    if (!isBrowser()) return [];
    const user = this.getCurrentUser();
    if (user) return user.bookings || [];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.GUEST_BOOKINGS) || '[]');
  },

  addBooking(booking: any) {
    const bookings = this.getBookings();
    bookings.push({ ...booking, id: Date.now(), status: booking.status || 'Pending', date_created: new Date().toLocaleDateString() });
    const user = this.getCurrentUser();
    if (user) {
      user.bookings = bookings;
      this.updateUserData(user);
    } else {
      localStorage.setItem(STORAGE_KEYS.GUEST_BOOKINGS, JSON.stringify(bookings));
    }
  },

  getAllBookings(): any[] {
    if (!isBrowser()) return [];
    const users = this.getUsers();
    const allBookings: any[] = [];
    users.forEach((u: any) => {
      if (u.bookings) {
        u.bookings.forEach((b: any) => allBookings.push({ ...b, customer: u.name, email: u.email }));
      }
    });
    const guestBookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.GUEST_BOOKINGS) || '[]');
    guestBookings.forEach((b: any) => {
      const customer = b.customer || {};
      const customerName = typeof customer === 'string' ? customer : customer.name || 'Guest';
      const customerEmail = typeof customer === 'object' ? customer.email || 'N/A' : 'N/A';
      allBookings.push({ ...b, customer: customerName, email: customerEmail });
    });
    return allBookings.sort((a, b) => b.id - a.id);
  },

  updateBookingStatus(bookingId: any, newStatus: string): boolean {
    if (!isBrowser()) return false;
    const users = this.getUsers();
    let found = false;
    users.forEach((u: any) => {
      if (u.bookings) {
        const b = u.bookings.find((x: any) => x.id == bookingId);
        if (b) {
          b.status = newStatus;
          found = true;
          this.updateUserData(u);
        }
      }
    });
    if (found) return true;
    const guestBookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.GUEST_BOOKINGS) || '[]');
    const bIdx = guestBookings.findIndex((x: any) => x.id == bookingId);
    if (bIdx > -1) {
      guestBookings[bIdx].status = newStatus;
      localStorage.setItem(STORAGE_KEYS.GUEST_BOOKINGS, JSON.stringify(guestBookings));
      return true;
    }
    return false;
  },

  cancelBooking(bookingId: any) {
    const bookings = this.getAllBookings();
    const booking = bookings.find((b: any) => b.id == bookingId);
    if (!booking) return { success: false, message: 'Booking not found' };
    const firstItem = booking.items ? booking.items[0] : null;
    if (!firstItem) return { success: false, message: 'Invalid booking' };
    const tourDate = new Date(firstItem.date);
    const tours = this.getTours();
    const tour = tours.find((t: any) => t.id == firstItem.tourId);
    let cutoffMins = 1440;
    if (tour && tour.variants && tour.variants[0]) {
      const v = tour.variants[0];
      const val = parseInt(v.cutoff) || 24;
      const unit = v.cutoffUnit || 'hours';
      if (unit === 'minutes') cutoffMins = val;
      else if (unit === 'hours') cutoffMins = val * 60;
      else if (unit === 'days') cutoffMins = val * 1440;
    } else if (tour && tour.rules && tour.rules.refundPolicy) {
      if (tour.rules.refundPolicy === '24h') cutoffMins = 1440;
      else if (tour.rules.refundPolicy === '48h') cutoffMins = 2880;
      else if (tour.rules.refundPolicy === 'Non-refundable') cutoffMins = 999999;
    }
    const now = new Date();
    const diffMs = tourDate.getTime() - now.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < cutoffMins) {
      return { success: false, message: `Cancellation period has passed (${Math.ceil(cutoffMins / 60)}h required).` };
    }
    if (this.updateBookingStatus(bookingId, 'Cancelled')) {
      return { success: true };
    }
    return { success: false, message: 'Failed to update status' };
  },

  updateBookingPaymentStatus(bookingId: any, newStatus: string): boolean {
    if (!isBrowser()) return false;
    const users = this.getUsers();
    let found = false;
    users.forEach((u: any) => {
      if (u.bookings) {
        const b = u.bookings.find((x: any) => x.id == bookingId);
        if (b) {
          b.paymentStatus = newStatus;
          found = true;
          this.updateUserData(u);
        }
      }
    });
    if (found) return true;
    const guestBookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.GUEST_BOOKINGS) || '[]');
    const bIdx = guestBookings.findIndex((x: any) => x.id == bookingId);
    if (bIdx > -1) {
      guestBookings[bIdx].paymentStatus = newStatus;
      localStorage.setItem(STORAGE_KEYS.GUEST_BOOKINGS, JSON.stringify(guestBookings));
      return true;
    }
    return false;
  },

  // --- TOURS ---
  getTours(): any[] {
    if (!isBrowser()) return DEFAULT_TOURS;
    const tours = JSON.parse(localStorage.getItem(STORAGE_KEYS.TOURS) || 'null');
    if (!tours || tours.length === 0) {
      localStorage.setItem(STORAGE_KEYS.TOURS, JSON.stringify(DEFAULT_TOURS));
      return DEFAULT_TOURS;
    }
    return tours;
  },

  saveTours(tours: any[]) {
    if (!isBrowser()) return;
    localStorage.setItem(STORAGE_KEYS.TOURS, JSON.stringify(tours));
    window.dispatchEvent(new CustomEvent('toursChange', { detail: tours }));
  },

  addTour(tour: any) {
    const tours = this.getTours();
    const newTour = { ...tour, id: Date.now(), rating: 0, reviews: 0 };
    tours.push(newTour);
    this.saveTours(tours);
    return newTour;
  },

  updateTour(updatedTour: any) {
    const tours = this.getTours();
    const index = tours.findIndex((t: any) => t.id == updatedTour.id);
    if (index > -1) {
      tours[index] = { ...tours[index], ...updatedTour };
      this.saveTours(tours);
      return true;
    }
    return false;
  },

  deleteTour(tourId: any) {
    let tours = this.getTours();
    tours = tours.filter((t: any) => t.id != tourId);
    this.saveTours(tours);
  },

  // --- REVIEWS ---
  getAllReviews(): any[] {
    if (!isBrowser()) return [];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '[]');
  },

  getReviews(tourId: any): any[] {
    return this.getAllReviews().filter((r: any) => r.tourId == tourId);
  },

  addReview(review: any) {
    const allReviews = this.getAllReviews();
    allReviews.push({ ...review, id: Date.now() });
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(allReviews));
    const tours = this.getTours();
    const tour = tours.find((t: any) => t.id == review.tourId);
    if (tour) {
      const tourReviews = allReviews.filter((r: any) => r.tourId == tour.id);
      const totalRating = tourReviews.reduce((sum: number, r: any) => sum + r.rating, 0);
      tour.rating = parseFloat((totalRating / tourReviews.length).toFixed(1));
      tour.reviews = tourReviews.length;
      this.saveTours(tours);
    }
  },

  deleteReview(reviewId: any) {
    let allReviews = this.getAllReviews();
    allReviews = allReviews.filter((r: any) => r.id != reviewId);
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(allReviews));
  },

  // --- GALLERY ---
  getGallery(): any[] {
    return _galleryCache || [];
  },

  async addToGallery(imageUrl: string) {
    if (!imageUrl) return null;
    if (!_galleryCache) _galleryCache = [];
    const gallery = this.getGallery();
    if (gallery.some((item: any) => item.url === imageUrl)) return null;
    try {
      const db = await getDB();
      const tx = db.transaction(GALLERY_STORE, 'readwrite');
      const store = tx.objectStore(GALLERY_STORE);
      const newItem: { url: string; date: number; id?: any } = { url: imageUrl, date: Date.now() };
      const req = store.add(newItem);
      return new Promise((resolve) => {
        req.onsuccess = (e: any) => {
          newItem.id = e.target.result;
          _galleryCache!.push(newItem);
          resolve(newItem);
        };
      });
    } catch (e) {
      console.error('Gallery add error:', e);
      return null;
    }
  },

  async deleteFromGallery(id: any) {
    if (!_galleryCache) _galleryCache = [];
    try {
      const db = await getDB();
      const tx = db.transaction(GALLERY_STORE, 'readwrite');
      const store = tx.objectStore(GALLERY_STORE);
      let targetId = id;
      if (typeof id === 'string' && (id.startsWith('data:') || id.startsWith('http'))) {
        const item = _galleryCache.find((g: any) => g.url === id);
        if (item) targetId = item.id;
        else return false;
      }
      const req = store.delete(targetId);
      return new Promise((resolve) => {
        req.onsuccess = () => {
          _galleryCache = _galleryCache!.filter((g: any) => g.id !== targetId);
          resolve(true);
        };
        req.onerror = () => resolve(false);
      });
    } catch (e) {
      console.error('Gallery delete error:', e);
      return false;
    }
  },

  // --- POSTS ---
  getPosts(): any[] {
    if (!_postsCache) {
      if (!isBrowser()) return DEFAULT_POSTS;
      const syncData = localStorage.getItem(STORAGE_KEYS.POSTS);
      return syncData ? JSON.parse(syncData) : DEFAULT_POSTS;
    }
    return _postsCache;
  },

  async savePost(post: any) {
    const posts = this.getPosts();
    if (!post.id) {
      post.id = 'p' + Date.now();
      post.created_at = new Date().toISOString();
      post.views = 0;
      posts.push(post);
    } else {
      const index = posts.findIndex((p: any) => p.id === post.id);
      if (index > -1) {
        posts[index] = { ...posts[index], ...post, updated_at: new Date().toISOString() };
      } else {
        posts.push(post);
      }
    }
    _postsCache = [...posts];
    try {
      const db = await getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(POSTS_STORE, 'readwrite');
        const store = tx.objectStore(POSTS_STORE);
        store.put(post);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const metadataOnly = _postsCache.map((p: any) => ({
        id: p.id, title: p.title, slug: p.slug,
        status: p.status, date: p.date, image: p.image,
        content: '[]',
      }));
      try {
        localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(metadataOnly));
      } catch {
        console.warn('LocalStorage backup failed');
      }
      return post;
    } catch (error) {
      console.error('IndexedDB savePost failed:', error);
      throw error;
    }
  },

  async deletePost(postId: string) {
    let posts = this.getPosts();
    posts = posts.filter((p: any) => p.id !== postId);
    _postsCache = posts;
    try {
      const db = await getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(POSTS_STORE, 'readwrite');
        tx.objectStore(POSTS_STORE).delete(postId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const metadataOnly = posts.map((p: any) => ({
        id: p.id, title: p.title, slug: p.slug,
        status: p.status, date: p.date, image: p.image,
        content: '[]',
      }));
      try {
        localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(metadataOnly));
      } catch { /* ignore */ }
    } catch (error) {
      console.error('IndexedDB deletePost failed:', error);
      throw error;
    }
  },

  async bulkUpdatePosts(ids: string[], action: string) {
    let posts = this.getPosts();
    const affected: any[] = [];
    posts = posts.map((p: any) => {
      if (ids.some((id) => id == p.id)) {
        if (action === 'publish') p.status = 'published';
        if (action === 'trash') p.status = 'trashed';
        if (action === 'draft') p.status = 'draft';
        affected.push(p);
      }
      return p;
    });
    _postsCache = posts;
    try {
      const db = await getDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(POSTS_STORE, 'readwrite');
        const store = tx.objectStore(POSTS_STORE);
        affected.forEach((p) => store.put(p));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      const metadataOnly = posts.map((p: any) => ({
        id: p.id, title: p.title, slug: p.slug,
        status: p.status, date: p.date, image: p.image,
        content: '[]',
      }));
      try {
        localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(metadataOnly));
      } catch { /* ignore */ }
    } catch (error) {
      console.error('IndexedDB bulkUpdate failed:', error);
      throw error;
    }
  },

  // --- TRAFFIC ---
  logVisit() {
    if (!isBrowser()) return;
    const urlParams = new URLSearchParams(window.location.search);
    const utmSource = urlParams.get('utm_source');
    const referrer = document.referrer;
    let source = 'Direct / Other';

    if (utmSource) {
      const utm = utmSource.toLowerCase();
      if (utm.includes('instagram')) source = 'Instagram';
      else if (utm.includes('facebook')) source = 'Facebook';
      else if (utm.includes('google')) source = 'Google Search';
      else if (utm.includes('youtube')) source = 'YouTube';
      else if (utm.includes('tiktok')) source = 'TikTok';
      else source = utmSource;
    } else if (referrer) {
      if (referrer.includes('instagram.com')) source = 'Instagram';
      else if (referrer.includes('facebook.com')) source = 'Facebook';
      else if (referrer.includes('google.')) source = 'Google Search';
      else if (referrer.includes('youtube.com')) source = 'YouTube';
      else if (referrer.includes('tiktok.com')) source = 'TikTok';
    }

    const traffic = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRAFFIC) || '[]');
    const lastEntry = traffic[traffic.length - 1];
    if (lastEntry && lastEntry.source === source && (Date.now() - new Date(lastEntry.timestamp).getTime()) < 5000) {
      return;
    }
    traffic.push({ source, timestamp: new Date().toISOString(), page: window.location.pathname });
    if (traffic.length > 1000) traffic.shift();
    localStorage.setItem(STORAGE_KEYS.TRAFFIC, JSON.stringify(traffic));
  },

  getTrafficStats() {
    if (!isBrowser()) return [];
    const traffic = JSON.parse(localStorage.getItem(STORAGE_KEYS.TRAFFIC) || '[]');
    const stats: Record<string, number> = {
      Instagram: 0, 'Google Search': 0, YouTube: 0, TikTok: 0, Facebook: 0, 'Direct / Other': 0,
    };
    traffic.forEach((entry: any) => {
      if (stats[entry.source] !== undefined) stats[entry.source]++;
      else stats['Direct / Other']++;
    });
    const total = traffic.length || 1;
    return Object.keys(stats).map((name) => ({
      name,
      icon: this.getTrafficIcon(name),
      color: this.getTrafficColor(name),
      count: stats[name],
      percent: Math.round((stats[name] / total) * 100),
    })).sort((a, b) => b.count - a.count);
  },

  clearTraffic() {
    if (!isBrowser()) return;
    localStorage.removeItem(STORAGE_KEYS.TRAFFIC);
  },

  getTrafficIcon(source: string) {
    const icons: Record<string, string> = {
      Instagram: 'instagram', 'Google Search': 'search', YouTube: 'youtube',
      TikTok: 'music-2', Facebook: 'facebook', 'Direct / Other': 'globe',
    };
    return icons[source] || 'globe';
  },

  getTrafficColor(source: string) {
    const colors: Record<string, string> = {
      Instagram: '#bc1888', 'Google Search': '#4285f4', YouTube: '#ff0000',
      TikTok: '#000000', Facebook: '#1877f2', 'Direct / Other': '#64748b',
    };
    return colors[source] || '#64748b';
  },

  // --- NEWSLETTER ---
  getNewsletterSubscribers(): any[] {
    if (!isBrowser()) return [];
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.NEWSLETTER) || '[]');
  },

  subscribeNewsletter(email: string) {
    const subs = this.getNewsletterSubscribers();
    if (!subs.some((s: any) => s.email === email)) {
      subs.push({ email, date: new Date().toISOString() });
      localStorage.setItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(subs));
      return { success: true };
    }
    return { success: false, message: 'Already subscribed' };
  },

  removeSubscriber(email: string) {
    let subs = this.getNewsletterSubscribers();
    subs = subs.filter((s: any) => s.email !== email);
    localStorage.setItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(subs));
  },

  // --- DESTINATIONS ---
  getDestinations(): any[] {
    if (!isBrowser()) return DEFAULT_DESTINATIONS;
    const stored = localStorage.getItem(STORAGE_KEYS.DESTINATIONS);
    return stored ? JSON.parse(stored) : DEFAULT_DESTINATIONS;
  },

  saveDestinations(dests: any[]) {
    if (!isBrowser()) return;
    localStorage.setItem(STORAGE_KEYS.DESTINATIONS, JSON.stringify(dests));
  },

  addDestination(dest: any) {
    const dests = this.getDestinations();
    const newDest = { ...dest, id: Date.now() };
    dests.push(newDest);
    this.saveDestinations(dests);
    return newDest;
  },

  deleteDestination(id: any) {
    let dests = this.getDestinations();
    dests = dests.filter((d: any) => d.id !== id);
    this.saveDestinations(dests);
  },
};
