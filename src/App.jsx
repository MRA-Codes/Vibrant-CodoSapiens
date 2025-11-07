import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  onSnapshot,
  runTransaction,
  query,
  where,
  getDocs,
  addDoc, // Added addDoc
  setLogLevel
} from 'firebase/firestore';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import {
  Paintbrush,
  Users,
  MessageSquare,
  Palette,
  Home,
  User,
  LogIn,
  Send,
  Heart,
  UserPlus,
  ArrowRight,
  ChevronRight,
  X,
  Menu,
  Sparkles,
  Briefcase, // Added Briefcase
  Upload
} from 'lucide-react';

// --- Firebase Configuration ---
// These variables are expected to be injected by the environment.
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD1QNmtiWPrXCHIs_lCydwWCPGmLutgoWg",
  authDomain: "artify-495d7.firebaseapp.com",
  projectId: "artify-495d7",
  storageBucket: "artify-495d7.firebasestorage.app",
  messagingSenderId: "518813902027",
  appId: "1:518813902027:web:990a509a9f772bc9bce74e",
  measurementId: "G-VZJMYFNLC9"
};

const appId = 'artify-local'; 

// --- Initialize Firebase ---
let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  setLogLevel('debug'); // Enable Firestore debug logging
} catch (e) {
  console.error("Error initializing Firebase:", e);
}

// --- Dummy Data ---
const DUMMY_ARTISTS = [
  { id: 'artist1', name: 'Elena Rodriguez', bio: 'A mixed-media artist exploring the intersection of nature and technology.', joined: '2021-03-15', avatar: 'https://placehold.co/100x100/334155/E2E8F0?text=ER' },
  { id: 'artist2', name: 'Kenji Tanaka', bio: 'Digital illustrator specializing in vibrant, futuristic cityscapes.', joined: '2022-01-10', avatar: 'https://placehold.co/100x100/334155/E2E8F0?text=KT' },
  { id: 'artist3', name: 'Aisha Okoro', bio: 'Oil painter capturing the essence of life in bold strokes and colors.', joined: '2020-11-05', avatar: 'https://placehold.co/100x100/334155/E2E8F0?text=AO' },
];

const DUMMY_ARTWORKS = [
  { id: 'art1', artistId: 'artist3', title: 'Urban Bloom', genre: 'Oil Painting', price: 1200, description: 'An abstract representation of a city park in full spring.', image: 'https://placehold.co/600x400/701a75/FFFFFF?text=Urban+Bloom' },
  { id: 'art2', artistId: 'artist1', title: 'Cybernetic Forest', genre: 'Pencil Sketch', price: 450, description: 'A detailed graphite sketch of a robotic deer.', image: 'https://placehold.co/600x400/0c4a6e/FFFFFF?text=Cybernetic+Forest' },
  { id: 'art3', artistId: 'artist2', title: 'Neo-Kyoto Rains', genre: 'Water Colour', price: 800, description: 'A vibrant watercolor of a rainy night in a futuristic city.', image: 'https://placehold.co/600x400/047857/FFFFFF?text=Neo-Kyoto+Rains' },
  { id: 'art4', artistId: 'artist1', title: 'Digital Roots', genre: 'Pencil Sketch', price: 500, description: 'A surreal sketch of trees with roots made of circuits.', image: 'https://placehold.co/600x400/0c4a6e/FFFFFF?text=Digital+Roots' },
  { id: 'art5', artistId: 'artist3', title: 'The Red Umbrella', genre: 'Oil Painting', price: 1500, description: 'A striking portrait of a figure in a rainy, monochrome city.', image: 'https://placehold.co/600x400/701a75/FFFFFF?text=Red+Umbrella' },
  { id: 'art6', artistId: 'artist2', title: 'Skyport 7', genre: 'Water Colour', price: 950, description: 'A bright, airy watercolor of a floating transport hub.', image: 'https://placehold.co/600x400/047857/FFFFFF?text=Skyport+7' },
];

const DUMMY_POSTS = [
  { id: 'post1', artistId: 'artist1', text: 'Just finished a new piece, "Digital Roots"! It was a challenge, but I love how the graphite and digital concepts merge.', timestamp: new Date(Date.now() - 86400000).toISOString(), likes: 12 },
  { id: 'post2', artistId: 'artist2', text: 'Working on a new Neo-Kyoto piece. The rain effects in watercolor are tricky but so rewarding. #WIP', timestamp: new Date(Date.now() - 172800000).toISOString(), likes: 45 },
  { id: 'post3', artistId: 'artist3', text: 'My "Urban Bloom" is finally dry and ready for the gallery! This one holds a special place in my heart.', timestamp: new Date(Date.now() - 259200000).toISOString(), likes: 78 },
];

const ARTIST_QUOTES = [
  "“Every artist dips his brush in his own soul, and paints his own nature into his pictures.” - Henry Ward Beecher",
  "“Art is not what you see, but what you make others see.” - Edgar Degas",
  "“The chief enemy of creativity is ‘good’ sense.” - Pablo Picasso",
  "“Art enables us to find ourselves and lose ourselves at the same time.” - Thomas Merton"
];

const ARTWORK_GENRES = ['All', 'Oil Painting', 'Water Colour', 'Pencil Sketch'];
// Genres for the upload form (without 'All')
const UPLOAD_GENRES = ['Oil Painting', 'Water Colour', 'Pencil Sketch', 'Digital Art', 'Mixed Media', 'Sculpture'];

// --- Firestore Functions ---

/**
 * Seeds the database with dummy data if it doesn't exist.
 */
const seedDatabase = async () => {
  if (!db) return;
  console.log("Checking if seeding is needed...");
  try {
    // Check for a flag
    const seedFlagRef = doc(db, 'artifacts', appId, 'public', 'data', 'seedFlag', 'main');
    const seedFlagDoc = await getDoc(seedFlagRef);

    if (seedFlagDoc.exists()) {
      console.log("Database already seeded.");
      return;
    }

    console.log("Seeding database...");

    // Seed artists
    for (const artist of DUMMY_ARTISTS) {
      // Use the dummy ID as the document ID
      const artistRef = doc(db, 'artifacts', appId, 'public', 'data', 'artists', artist.id);
      await setDoc(artistRef, artist);
    }
    console.log("Artists seeded.");

    // Seed artworks
    for (const artwork of DUMMY_ARTWORKS) {
      const artworkRef = doc(db, 'artifacts', appId, 'public', 'data', 'artworks', artwork.id);
      await setDoc(artworkRef, artwork);
    }
    console.log("Artworks seeded.");

    // Seed posts
    for (const post of DUMMY_POSTS) {
      const postRef = doc(db, 'artifacts', appId, 'public', 'data', 'posts', post.id);
      await setDoc(postRef, post);
    }
    console.log("Posts seeded.");

    // Set the flag
    await setDoc(seedFlagRef, { seeded: true, timestamp: new Date() });
    console.log("Database seeding complete and flag set.");

  } catch (error) {
    console.error("Error seeding database: ", error);
  }
};

/**
 * A custom hook to subscribe to a Firestore collection.
 */
const useFirestoreQuery = (collectionName) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) return;

    const q = query(collection(db, 'artifacts', appId, 'public', 'data', collectionName));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const items = [];
      querySnapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setData(items);
      setLoading(false);
    }, (error) => {
      console.error(`Error fetching ${collectionName}: `, error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [collectionName]);

  return { data, loading };
};

/**
 * Handles liking a post.
 */
const handleLikePost = async (postId, currentLikes) => {
  if (!db) return;
  const postRef = doc(db, 'artifacts', appId, 'public', 'data', 'posts', postId);
  
  try {
    // We use a transaction to safely increment the like count
    await runTransaction(db, async (transaction) => {
      const postDoc = await transaction.get(postRef);
      if (!postDoc.exists()) {
        throw "Post does not exist!";
      }
      // Increment likes
      const newLikes = (postDoc.data().likes || 0) + 1;
      transaction.update(postRef, { likes: newLikes });
    });
    console.log("Post liked!");
  } catch (error) {
    console.error("Error liking post: ", error);
  }
};

/**
 * Helper to get a map of artists for quick lookup.
 */
const useArtistMap = (artists) => {
  return useMemo(() => {
    return artists.reduce((acc, artist) => {
      acc[artist.id] = artist;
      return acc;
    }, {});
  }, [artists]);
};


// --- React Components ---

/**
 * Header Component
 */
const Header = ({ navigate, page, setPage }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { name: 'Home', path: 'home', icon: Home },
    { name: 'Artworks', path: 'products', icon: Palette },
    { name: 'Artists', path: 'artists', icon: Users },
    { name: 'Artist Hub', path: 'artisthub', icon: Briefcase }, // Added Artist Hub
    { name: 'Contact', path: 'contact', icon: MessageSquare },
  ];

  const NavLink = ({ item }) => (
    <button
      onClick={() => {
        navigate(item.path);
        setIsMobileMenuOpen(false);
      }}
      className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        page === item.path
          ? 'bg-cyan-500 text-white'
          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
      }`}
    >
      <item.icon className="h-5 w-5" />
      <span>{item.name}</span>
    </button>
  );

  return (
    <nav className="bg-gray-800 shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex-shrink-0">
            <button onClick={() => navigate('home')} className="flex items-center space-x-2">
              <Sparkles className="h-8 w-8 text-cyan-400" />
              <span className="text-2xl font-bold text-white">Artify</span>
            </button>
          </div>
          
          <div className="hidden md:flex md:items-center md:space-x-4">
            {navItems.map((item) => (
              <NavLink key={item.path} item={item} />
            ))}
            <button
              onClick={() => navigate('signin')}
              className="flex items-center space-x-2 bg-cyan-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-cyan-700 transition-colors"
            >
              <LogIn className="h-5 w-5" />
              <span>Sign In</span>
            </button>
          </div>
          
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none"
            >
              <span className="sr-only">Open main menu</span>
              {isMobileMenuOpen ? (
                <X className="block h-6 w-6" />
              ) : (
                <Menu className="block h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`md:hidden ${isMobileMenuOpen ? 'block' : 'hidden'} absolute top-16 left-0 w-full bg-gray-800 z-40 shadow-xl`}>
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
          {navItems.map((item) => (
            <NavLink key={item.path} item={item} />
          ))}
          <button
            onClick={() => {
              navigate('signin');
              setIsMobileMenuOpen(false);
            }}
            className="w-full text-left flex items-center space-x-2 bg-cyan-600 text-white px-3 py-2 rounded-md text-base font-medium hover:bg-cyan-700 transition-colors"
          >
            <LogIn className="h-5 w-5" />
            <span>Sign In</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

/**
 * Footer Component
 */
const Footer = () => (
  <footer className="bg-gray-900 border-t border-gray-700 mt-auto">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <h5 className="text-lg font-semibold text-white mb-4">Artify</h5>
          <p className="text-gray-400">Discover and connect with the world of art.</p>
        </div>
        <div>
          <h5 className="text-sm font-semibold text-gray-400 tracking-wider uppercase mb-4">Explore</h5>
          <ul className="space-y-2">
            <li><a href="#" className="text-gray-300 hover:text-white">Artworks</a></li>
            <li><a href="#" className="text-gray-300 hover:text-white">Artists</a></li>
            <li><a href="#" className="text-gray-300 hover:text-white">Genres</a></li>
          </ul>
        </div>
        <div>
          <h5 className="text-sm font-semibold text-gray-400 tracking-wider uppercase mb-4">About</h5>
          <ul className="space-y-2">
            <li><a href="#" className="text-gray-300 hover:text-white">Our Mission</a></li>
            <li><a href="#" className="text-gray-300 hover:text-white">Careers</a></li>
          </ul>
        </div>
        <div>
          <h5 className="text-sm font-semibold text-gray-400 tracking-wider uppercase mb-4">Support</h5>
          <ul className="space-y-2">
            <li><a href="#" className="text-gray-300 hover:text-white">Contact Us</a></li>
            <li><a href="#" className="text-gray-300 hover:text-white">FAQ</a></li>
          </ul>
        </div>
      </div>
      <div className="mt-8 pt-8 border-t border-gray-700 text-center text-gray-400 text-sm">
        &copy; {new Date().getFullYear()} Artify. All rights reserved.
      </div>
    </div>
  </footer>
);

/**
 * Home Page Component
 */
const HomePage = ({ artworks, artists, artistMap, navigate }) => {
  const [scrollY, setScrollY] = useState(0);
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);

  // Parallax scroll handler
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Rotating quotes handler
  useEffect(() => {
    const quoteTimer = setInterval(() => {
      setCurrentQuoteIndex((prevIndex) => (prevIndex + 1) % ARTIST_QUOTES.length);
    }, 7000); // Change quote every 7 seconds
    return () => clearInterval(quoteTimer);
  }, []);

  const featuredArtworks = useMemo(() => artworks.slice(0, 3), [artworks]);
  const featuredArtists = useMemo(() => artists.slice(0, 3), [artists]);

  return (
    <div className="text-gray-200 space-y-24">
      {/* --- Parallax Hero Section --- */}
      <section 
        className="h-screen min-h-[600px] -mt-12 flex flex-col justify-center items-center text-center relative bg-gray-900 overflow-hidden"
      >
        <div 
          className="absolute inset-0 bg-gradient-to-r from-cyan-900 to-gray-900 opacity-60 z-0"
          style={{ transform: `translateY(${scrollY * 0.3}px)` }}
        ></div>
        <div 
          className="absolute inset-0 z-0"
          style={{ 
            backgroundImage: 'url(https://placehold.co/1920x1080/000000/111827?text=Art+Texture)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed',
            opacity: 0.1,
          }}
        ></div>
        
        <div 
          className="z-10 p-8"
          style={{ 
            transform: `translateY(${scrollY * 0.5}px)`,
            opacity: Math.max(0, 1 - scrollY / 400)
          }}
        >
          <h1 className="text-6xl md:text-8xl font-extrabold text-white drop-shadow-lg">
            Find Your <span className="text-cyan-400">Inspiration.</span>
          </h1>
          <p className="mt-6 text-2xl text-gray-300 max-w-2xl mx-auto italic">
            {ARTIST_QUOTES[currentQuoteIndex]}
          </p>
          <button
            onClick={() => navigate('products')}
            className="mt-10 bg-cyan-500 text-white py-3 px-8 rounded-lg text-lg font-semibold shadow-lg hover:bg-cyan-600 transition-all duration-300 transform hover:scale-105"
          >
            Explore Artworks
          </button>
        </div>
      </section>

      {/* --- Featured Artworks --- */}
      <section className="container mx-auto max-w-7xl px-4">
        <h2 className="text-4xl font-bold text-center mb-12">Featured Artworks</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredArtworks.map(art => (
            <ArtworkCard key={art.id} artwork={art} artist={artistMap[art.artistId]} />
          ))}
        </div>
      </section>

      {/* --- About Artify --- */}
      <section className="bg-gray-800 py-24">
        <div className="container mx-auto max-w-5xl px-4 text-center">
          <h2 className="text-4xl font-bold mb-6">About Artify</h2>
          <p className="text-xl text-gray-300 leading-relaxed max-w-3xl mx-auto">
            Artify is a community-driven platform dedicated to connecting art lovers with talented independent artists from around the world. We believe in the power of art to inspire, connect, and transform. Discover unique pieces, support creators directly, and find your next masterpiece.
          </p>
          <button
            onClick={() => navigate('artists')}
            className="mt-10 bg-transparent border-2 border-cyan-400 text-cyan-400 py-3 px-8 rounded-lg text-lg font-semibold hover:bg-cyan-400 hover:text-gray-900 transition-all duration-300"
          >
            Meet the Artists
          </button>
        </div>
      </section>

      {/* --- Featured Artists --- */}
      <section className="container mx-auto max-w-7xl px-4">
        <h2 className="text-4xl font-bold text-center mb-12">Featured Artists</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredArtists.map(artist => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </div>
      </section>
    </div>
  );
};

/**
 * Sign In Page
 */
const SignInPage = ({ navigate }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!auth) {
      setError("Authentication service is not available.");
      return;
    }
    
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        console.log("User signed in");
        navigate('home'); // Navigate to home on successful sign in
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        console.log("User created");
        navigate('home'); // Navigate to home on successful sign up
      }
    } catch (err) {
      setError(err.message);
      console.error("Auth error:", err);
    }
  };

  return (
    <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-gray-800 p-10 rounded-xl shadow-2xl">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-white">
            {isLogin ? 'Sign in to your account' : 'Create a new account'}
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email-address" className="sr-only">Email address</label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-700 bg-gray-700 text-white placeholder-gray-400 rounded-t-md focus:outline-none focus:ring-cyan-500 focus:border-cyan-500"
                placeholder="Email address"
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-700 bg-gray-700 text-white placeholder-gray-400 rounded-b-md focus:outline-none focus:ring-cyan-500 focus:border-cyan-500"
                placeholder="Password"
              />
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm text-center">{error}</p>
          )}

          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500"
            >
              {isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </form>
        <div className="text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="font-medium text-cyan-400 hover:text-cyan-300"
          >
            {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Products Page
 */
const ProductsPage = ({ artworks, artistMap }) => {
  const [selectedGenre, setSelectedGenre] = useState('All');

  const filteredArtworks = useMemo(() => {
    if (selectedGenre === 'All') {
      return artworks;
    }
    return artworks.filter(art => art.genre === selectedGenre);
  }, [selectedGenre, artworks]);

  return (
    <div className="container mx-auto max-w-7xl px-4">
      <h1 className="text-4xl font-bold text-white text-center mb-12">Artworks</h1>
      
      {/* Genre Filter Tabs */}
      <div className="flex justify-center space-x-2 md:space-x-4 mb-12">
        {ARTWORK_GENRES.map(genre => (
          <button
            key={genre}
            onClick={() => setSelectedGenre(genre)}
            className={`px-4 py-2 md:px-6 md:py-3 rounded-lg font-medium transition-colors ${
              selectedGenre === genre
                ? 'bg-cyan-500 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {genre}
          </button>
        ))}
      </div>
      
      {/* Artworks Grid */}
      {filteredArtworks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredArtworks.map(art => (
            <ArtworkCard key={art.id} artwork={art} artist={artistMap[art.artistId]} />
          ))}
        </div>
      ) : (
        <p className="text-center text-gray-400 text-xl">No artworks found for this genre.</p>
      )}
    </div>
  );
};

/**
 * Artwork Card Component
 */
const ArtworkCard = ({ artwork, artist }) => {
  if (!artwork) return null;

  return (
    <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden group transition-all duration-300 hover:shadow-cyan-500/20 hover:shadow-2xl">
      <div className="relative h-64 w-full overflow-hidden">
        <img 
          src={artwork.image} 
          alt={artwork.title} 
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-opacity"></div>
      </div>
      <div className="p-6">
        <h3 className="text-2xl font-bold text-white mb-2">{artwork.title}</h3>
        <p className="text-lg font-semibold text-cyan-400 mb-4">${artwork.price.toFixed(2)}</p>
        <p className="text-gray-300 mb-4 h-12 overflow-hidden">{artwork.description}</p>
        
        {artist && (
          <div className="flex items-center space-x-3 pt-4 border-t border-gray-700">
            <img src={artist.avatar} alt={artist.name} className="h-10 w-10 rounded-full" />
            <div>
              <p className="text-sm text-gray-400">by</p>
              <p className="font-semibold text-white">{artist.name}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Artists Page / Community Feed
 */
const ArtistsPage = ({ artists, posts, artistMap }) => {
  
  // Combine posts with artist info
  const combinedPosts = useMemo(() => {
    return posts
      .map(post => ({
        ...post,
        artist: artistMap[post.artistId]
      }))
      .filter(post => post.artist) // Ensure post has a valid artist
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)); // Sort by newest first
  }, [posts, artistMap]);

  return (
    <div className="container mx-auto max-w-5xl px-4">
      <h1 className="text-4xl font-bold text-white text-center mb-12">Artists Community</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Community Feed */}
        <div className="md:col-span-2 space-y-6">
          <h2 className="text-3xl font-semibold text-white mb-4">Latest Posts</h2>
          {combinedPosts.map(post => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
        
        {/* Artist List & Support */}
        <div className="md:col-span-1 space-y-6">
          <h2 className="text-3xl font-semibold text-white mb-4">Support an Artist</h2>
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg space-y-4">
            {artists.map(artist => (
              <div key={artist.id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img src={artist.avatar} alt={artist.name} className="h-12 w-12 rounded-full" />
                  <div>
                    <p className="font-semibold text-white">{artist.name}</p>
                    <p className="text-sm text-gray-400">Joined {new Date(artist.joined).getFullYear()}</p>
                  </div>
                </div>
                <button className="bg-cyan-600 text-white px-3 py-1 rounded-md text-sm font-medium hover:bg-cyan-700">
                  Support
                </button>
              </div>
            ))}
          </div>
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
            <h3 className="text-xl font-semibold text-white mb-4">Looking to collaborate?</h3>
            <p className="text-gray-300 mb-4">Find an artist and start a project together.</p>
            <button className="w-full bg-gray-700 text-white px-4 py-2 rounded-md font-medium hover:bg-gray-600">
              Start a Collaboration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Post Card Component
 */
const PostCard = ({ post }) => {
  const { artist, text, timestamp, likes, id } = post;
  
  const handleLike = () => {
    handleLikePost(id, likes);
  };
  
  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
      <div className="flex items-center space-x-4 mb-4">
        <img src={artist.avatar} alt={artist.name} className="h-12 w-12 rounded-full" />
        <div>
          <p className="font-semibold text-white text-lg">{artist.name}</p>
          <p className="text-sm text-gray-400">{new Date(timestamp).toLocaleString()}</p>
        </div>
      </div>
      <p className="text-gray-300 leading-relaxed mb-4">{text}</p>
      <div className="flex items-center justify-between text-gray-400">
        <button 
          onClick={handleLike} 
          className="flex items-center space-x-2 hover:text-red-500 transition-colors"
        >
          <Heart className="h-5 w-5" />
          <span>{likes} Likes</span>
        </button>
        <button className="flex items-center space-x-2 hover:text-cyan-400 transition-colors">
          <MessageSquare className="h-5 w-5" />
          <span>Comment</span>
        </button>
      </div>
    </div>
  );
};

/**
 * Artist Card Component
 */
const ArtistCard = ({ artist }) => {
  return (
    <div className="bg-gray-800 rounded-lg shadow-lg overflow-hidden text-center p-8 group">
      <img 
        src={artist.avatar} 
        alt={artist.name} 
        className="h-32 w-32 rounded-full mx-auto mb-6 border-4 border-gray-700 group-hover:border-cyan-400 transition-colors duration-300"
      />
      <h3 className="text-2xl font-bold text-white mb-2">{artist.name}</h3>
      <p className="text-gray-300 mb-6 h-20 overflow-hidden">{artist.bio}</p>
      <button className="bg-gray-700 text-white px-5 py-2 rounded-md font-medium hover:bg-cyan-600 transition-colors duration-300">
        View Profile
      </button>
    </div>
  );
};

/**
 * Contact Us Page
 */
const ContactPage = () => {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };
  
  if (submitted) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16 text-center">
        <Sparkles className="h-24 w-24 text-cyan-400 mx-auto mb-6" />
        <h1 className="text-4xl font-bold text-white mb-4">Thank You!</h1>
        <p className="text-xl text-gray-300">
          Your message has been sent. We'll get back to you as soon as possible.
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl px-4">
      <h1 className="text-4xl font-bold text-white text-center mb-12">Contact Us</h1>
      <div className="bg-gray-800 p-8 md:p-12 rounded-lg shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <InputField label="Your Name" name="name" placeholder="Elena Rodriguez" />
            <InputField label="Your Email" name="email" type="email" placeholder="elena@example.com" />
          </div>
          <InputField label="Subject" name="subject" placeholder="Question about an artwork" />
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">Message</label>
            <textarea
              id="message"
              name="message"
              rows="6"
              required
              className="w-full px-4 py-3 border border-gray-700 bg-gray-700 text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Your message..."
            ></textarea>
          </div>
          <div className="text-right">
            <button
              type="submit"
              className="inline-flex justify-center py-3 px-8 border border-transparent shadow-sm text-base font-medium rounded-lg text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500"
            >
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * Reusable Input Field Component
 */
const InputField = ({ label, name, ...props }) => (
  <div>
    <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-2">{label}</label>
    <input
      id={name}
      name={name}
      required
      className="w-full px-4 py-3 border border-gray-700 bg-gray-700 text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
      {...props}
    />
  </div>
);

/**
 * NEW: Artist Hub Page
 */
const ArtistHubPage = ({ userId, artists, navigate }) => {
  const [artistProfile, setArtistProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if the current user has an artist profile
  useEffect(() => {
    if (userId && artists.length > 0) {
      const profile = artists.find(a => a.id === userId);
      setArtistProfile(profile);
      setLoading(false);
    } else if (userId) {
      // Still loading artists or user has no profile
      setLoading(false); 
    } else {
      // No user ID
      setLoading(false);
    }
  }, [userId, artists]);

  // Callback to update profile state after creation
  const onProfileCreated = (newProfile) => {
    setArtistProfile(newProfile);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-40">
        <Sparkles className="h-16 w-16 text-cyan-400 animate-spin" />
        <span className="text-2xl text-white ml-4">Loading Artist Hub...</span>
      </div>
    );
  }
  
  if (!userId) {
    return (
      <div className="text-center bg-gray-800 p-12 rounded-lg shadow-2xl">
        <h1 className="text-3xl font-bold text-white mb-4">Artist Hub</h1>
        <p className="text-xl text-gray-300 mb-6">Please sign in to create your artist profile or sell your work.</p>
        <button
          onClick={() => navigate('signin')}
          className="bg-cyan-600 text-white py-3 px-8 rounded-lg text-lg font-semibold shadow-lg hover:bg-cyan-700 transition-all duration-300"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4">
      <h1 className="text-4xl font-bold text-white text-center mb-12">Artist Hub</h1>
      {artistProfile ? (
        <UploadArtwork artistProfile={artistProfile} userId={userId} />
      ) : (
        <CreateArtistProfile userId={userId} onProfileCreated={onProfileCreated} />
      )}
    </div>
  );
};

/**
 * NEW: Create Artist Profile Form
 */
const CreateArtistProfile = ({ userId, onProfileCreated }) => {
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !bio) {
      setError("Please fill out both your name and bio.");
      return;
    }
    setLoading(true);
    setError('');

    const newArtist = {
      // We use the auth User ID (userId) as the Artist ID (id)
      // to permanently link the auth account to this artist profile.
      id: userId, 
      name,
      bio,
      joined: new Date().toISOString(),
      avatar: `https://placehold.co/100x100/334155/E2E8F0?text=${name.substring(0, 2).toUpperCase()}`
    };

    try {
      // Use the userId as the document ID
      const artistRef = doc(db, 'artifacts', appId, 'public', 'data', 'artists', userId);
      await setDoc(artistRef, newArtist);
      console.log("Artist profile created!");
      onProfileCreated(newArtist); // Update the parent component
    } catch (err) {
      console.error("Error creating profile: ", err);
      setError("Failed to create profile. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="bg-gray-800 p-8 md:p-12 rounded-lg shadow-2xl">
      <h2 className="text-3xl font-bold text-white mb-6">Create Your Artist Profile</h2>
      <p className="text-gray-300 mb-6">Welcome to Artify! To start selling your work, please create your public artist profile.</p>
      <form onSubmit={handleSubmit} className="space-y-6">
        <InputField label="Your Artist Name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Elena Rodriguez" />
        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-gray-300 mb-2">Your Bio</label>
          <textarea
            id="bio"
            name="bio"
            rows="4"
            required
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-4 py-3 border border-gray-700 bg-gray-700 text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
            placeholder="Tell the world about your art..."
          ></textarea>
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <div className="text-right">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex justify-center py-3 px-8 border border-transparent shadow-sm text-base font-medium rounded-lg text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Profile"}
          </button>
        </div>
      </form>
    </div>
  );
};

/**
 * NEW: Upload Artwork Form
 */
const UploadArtwork = ({ artistProfile, userId }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [genre, setGenre] = useState(UPLOAD_GENRES[0]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    const newArtwork = {
      artistId: userId, // Link artwork to the logged-in artist
      title,
      description,
      price: Number(price),
      genre,
      image: `https://placehold.co/600x400/500724/FFFFFF?text=${title.replace(/\s/g, '+')}`, // Placeholder image
      timestamp: new Date().toISOString()
    };

    try {
      const artworksCol = collection(db, 'artifacts', appId, 'public', 'data', 'artworks');
      await addDoc(artworksCol, newArtwork);
      setSuccess(true);
      setTitle('');
      setDescription('');
      setPrice('');
      setGenre(UPLOAD_GENRES[0]);
    } catch (err) {
      console.error("Error uploading artwork: ", err);
      setError("Failed to upload artwork. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="bg-gray-800 p-8 md:p-12 rounded-lg shadow-2xl">
      <h2 className="text-3xl font-bold text-white mb-2">Welcome, {artistProfile.name}!</h2>
      <p className="text-gray-300 mb-6">Ready to sell a new masterpiece? Fill out the details below.</p>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <InputField label="Artwork Title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Urban Bloom" />
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="genre" className="block text-sm font-medium text-gray-300 mb-2">Genre</label>
            <select
              id="genre"
              name="genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full px-4 py-3 border border-gray-700 bg-gray-700 text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {UPLOAD_GENRES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <InputField label="Price ($)" name="price" type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g., 1200" />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-2">Description</label>
          <textarea
            id="description"
            name="description"
            rows="4"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 border border-gray-700 bg-gray-700 text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
            placeholder="Describe your piece, its medium, dimensions..."
          ></textarea>
        </div>
        
        {error && <p className="text-red-400 text-sm">{error}</p>}
        {success && <p className="text-green-400 text-sm">Artwork successfully uploaded!</p>}
        
        <div className="text-right">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex justify-center py-3 px-8 border border-transparent shadow-sm text-base font-medium rounded-lg text-white bg-cyan-600 hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload Artwork"}
          </button>
        </div>
      </form>
    </div>
  );
};


/**
 * Main App Component
 */
export default function App() {
  const [page, setPage] = useState('home');
  const [userId, setUserId] = useState(null);
  const [authChecked, setAuthChecked] = useState(false); // New state to track if initial auth check is done

  // Use custom hooks to fetch data
  const { data: artists, loading: artistsLoading } = useFirestoreQuery('artists');
  const { data: artworks, loading: artworksLoading } = useFirestoreQuery('artworks');
  const { data: posts, loading: postsLoading } = useFirestoreQuery('posts');

  // Create a memoized map for artists
  const artistMap = useArtistMap(artists);
  
  // Helper for exponential backoff
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // --- Auth Effect ---
  useEffect(() => {
    if (!auth) return;

    // Sign-in function with retry logic
    const signInWithRetry = async (authInstance, maxRetries = 5) => {
      let retries = 0;
      while (retries < maxRetries) {
        try {
            console.log(`Attempt ${retries + 1}: Signing in anonymously.`);
            await signInAnonymously(authInstance);
          console.log(`Sign-in successful on attempt ${retries + 1}.`);
          return; // Success
        } catch (error) {
          if (error.code === 'auth/the-service-is-currently-unavailable' && retries < maxRetries - 1) {
            retries++;
            const delay = Math.pow(2, retries) * 1000 + Math.random() * 1000;
            console.warn(`Sign-in failed. Retrying in ${Math.round(delay / 1000)}s...`);
            await sleep(delay);
          } else {
            console.error("Error during sign-in:", error);
            throw error;
          }
        }
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        console.log("User is signed in:", user.uid);
        setUserId(user.uid);
        // On successful sign-in, seed database if needed
        await seedDatabase();
      } else {
        console.log("User is not signed in. Attempting sign-in with retry...");
        try {
          await signInWithRetry(auth);
        } catch (error) {
          console.error("Failed to sign in after all retries:", error);
        }
      }
      setAuthChecked(true); // Mark initial auth check as complete
    });
    return () => unsubscribe();
  }, []);

  const navigate = (page) => setPage(page);

  // --- Render Logic ---
  const renderPage = () => {
    // Show a global loader until auth is checked AND data is loaded
    if (!authChecked || artistsLoading || artworksLoading || postsLoading) {
      return (
        <div className="flex justify-center items-center py-40">
          <Sparkles className="h-16 w-16 text-cyan-400 animate-spin" />
          <span className="text-2xl text-white ml-4">Loading Art...</span>
        </div>
      );
    }
    
    switch (page) {
      case 'home':
        return <HomePage artworks={artworks} artists={artists} artistMap={artistMap} navigate={navigate} />;
      case 'products':
        return <ProductsPage artworks={artworks} artistMap={artistMap} />;
      case 'artists':
        return <ArtistsPage artists={artists} posts={posts} artistMap={artistMap} />;
      case 'artisthub': // Added Artist Hub page
        return <ArtistHubPage userId={userId} artists={artists} navigate={navigate} />;
      case 'contact':
        return <ContactPage />;
      case 'signin':
        return <SignInPage navigate={navigate} />;
      default:
        return <HomePage artworks={artworks} artists={artists} artistMap={artistMap} navigate={navigate} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-900">
      {page !== 'signin' && <Header navigate={navigate} page={page} setPage={setPage} />}
      <main className={`flex-grow ${page !== 'home' ? 'container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12' : ''}`}>
        {renderPage()}
      </main>
      {page !== 'signin' && <Footer />}
    </div>
  );
}