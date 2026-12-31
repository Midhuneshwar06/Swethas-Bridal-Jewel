  import React, { useState, useMemo, useEffect } from 'react';
  import AuthModal from './AuthModal';
  import { getDemoSession, getSupabaseSession, signOutSupabase } from './authService';
  import { loadProducts, addProduct, removeProduct, saveLocalProducts } from './productService';

  // Lightweight inline icon set keeps the component self-contained when
  // lucide-react is not installed in the host project.
  const IconBase = ({ children, size = 24, strokeWidth = 2, fill = 'none', ...props }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );

  const Search = (props) => <IconBase {...props}><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></IconBase>;
  const ShoppingBag = (props) => <IconBase {...props}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></IconBase>;
  const Heart = (props) => <IconBase {...props}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" /></IconBase>;
  const X = (props) => <IconBase {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></IconBase>;
  const Plus = (props) => <IconBase {...props}><path d="M5 12h14" /><path d="M12 5v14" /></IconBase>;
  const Minus = (props) => <IconBase {...props}><path d="M5 12h14" /></IconBase>;
  const ChevronDown = (props) => <IconBase {...props}><path d="m6 9 6 6 6-6" /></IconBase>;
  const Check = (props) => <IconBase {...props}><path d="m20 6-11 11-5-5" /></IconBase>;
  const Sparkles = (props) => <IconBase {...props}><path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5L12 3Z" /><path d="m5 14-.75 2.25L2 17l2.25.75L5 20l.75-2.25L8 17l-2.25-.75L5 14Z" /></IconBase>;
  const ArrowRight = (props) => <IconBase {...props}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></IconBase>;
  const Instagram = (props) => <IconBase {...props}><rect width="20" height="20" x="2" y="2" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></IconBase>;
  const WhatsApp = (props) => <IconBase {...props}><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-5.2A8.5 8.5 0 1 1 21 11.5Z" /><path d="M8.5 7.8c.3-.7.6-.7.9-.7h.4c.2 0 .4.1.5.4l.7 1.7c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4-.1.6.4.8 1.2 1.6 2 2 .3.1.5.1.7-.1l.8-.9c.2-.2.4-.3.7-.1l1.6.8c.3.1.4.3.4.5 0 .3-.2 1.1-.8 1.5-.6.5-1.4.7-2.3.4-1.1-.3-2.5-1-3.8-2.3-1.2-1.2-2-2.7-2.2-3.8-.2-.7 0-1.3.2-1.7Z" /></IconBase>;
  const Maps = (props) => <IconBase {...props}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></IconBase>;

  // --- Mock Product Data ---
  const PRODUCTS = [
    {
      id: 1,
      name: "Étoile Solitaire Diamond Ring",
      category: "Rings",
      price: 345000,
      featured: true,
      material: "18k Yellow Gold · 1.2ct Diamond",
      image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85",
      description: "Handcrafted in our Parisian atelier, the Étoile Solitaire showcases a GIA-certified round brilliant diamond suspended in a delicate four-prong cathedral setting, designed to capture light from every angle.",
      metals: ["18k Yellow Gold", "Platinum", "18k Rose Gold"],
      sizes: ["5", "6", "7", "8", "9"]
    },
    {
      id: 2,
      name: "Lumière Pavé Tennis Bracelet",
      category: "Bracelets",
      price: 485000,
      featured: true,
      material: "18k White Gold · 3.5ct Diamonds",
      image: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",
      description: "An uninterrupted ribbon of radiance. Fifty-two ethically sourced round diamonds are individually set by hand in articulated links for fluid movement and effortless drape along the wrist.",
      metals: ["18k White Gold", "18k Yellow Gold", "Platinum"],
      sizes: ["6.5 in", "7.0 in", "7.5 in"]
    },
    {
      id: 3,
      name: "Soleil Pearl Drop Earrings",
      category: "Earrings",
      price: 135000,
      featured: true,
      material: "18k Yellow Gold · South Sea Pearl",
      image: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85",
      description: "Luminous Australian South Sea pearls hang gracefully beneath a bezel-set diamond stud. A modern heirloom balancing organic warmth with architectural precision.",
      metals: ["18k Yellow Gold", "18k Rose Gold"],
      sizes: ["One Size"]
    },
    {
      id: 4,
      name: "Vesper Medallion Pendant",
      category: "Necklaces",
      price: 175000,
      featured: true,
      material: "18k Yellow Gold · 0.25ct Diamond",
      image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85",
      description: "Inspired by celestial navigation, the Vesper Medallion features an engraved starburst motif centered with a flush-set diamond on an adjustable diamond-cut cable chain.",
      metals: ["18k Yellow Gold", "18k Rose Gold", "Platinum"],
      sizes: ["16 in", "18 in", "20 in"]
    },
    {
      id: 5,
      name: "Céleste Eternity Band",
      category: "Rings",
      price: 245000,
      featured: false,
      material: "Platinum · 1.8ct Emerald Cut",
      image: "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=900&q=85",
      description: "Clean geometric lines define the Céleste band, encircling the finger in emerald-cut diamonds that evoke classic Art Deco elegance and modern restraint.",
      metals: ["Platinum", "18k Yellow Gold", "18k Rose Gold"],
      sizes: ["5", "6", "7", "8"]
    },
    {
      id: 6,
      name: "Sovereign Herringbone Chain",
      category: "Necklaces",
      price: 155000,
      featured: false,
      material: "18k Solid Gold · 4mm Width",
      image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85",
      description: "Liquid gold reimagined. Our Italian-woven herringbone chain lies impeccably flat against the collarbone, delivering a mirror-like sheen designed for solo wear or effortless layering.",
      metals: ["18k Yellow Gold", "18k Rose Gold"],
      sizes: ["16 in", "18 in"]
    },
    {
      id: 7,
      name: "Aura Diamond Huggie Hoops",
      category: "Earrings",
      price: 105000,
      featured: false,
      material: "18k Rose Gold · 0.6ct Diamonds",
      image: "https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=900&q=85",
      description: "Petite yet unmistakably brilliant, these hinged huggie hoops are lined with micro-pavé diamonds on both front and inner edges for continuous sparkle from every perspective.",
      metals: ["18k Rose Gold", "18k Yellow Gold", "Platinum"],
      sizes: ["10mm", "12mm"]
    },
    {
      id: 8,
      name: "Serpentis Sculpted Cuff",
      category: "Bracelets",
      price: 285000,
      featured: false,
      material: "18k Solid Gold · Satin Finish",
      image: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85",
      description: "Carved from solid 18k gold with a softly brushed satin finish and mirror-polished bevels, the Serpentis cuff offers a quiet, sculptural statement for everyday refinement.",
      metals: ["18k Yellow Gold", "18k Rose Gold"],
      sizes: ["Small", "Medium", "Large"]
    }
  ];

  const CATEGORIES = ["All", "Rings", "Necklaces", "Earrings", "Bracelets"];

  export default function App() {
    // --- State ---
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [sortBy, setSortBy] = useState("featured");
    const [searchQuery, setSearchQuery] = useState("");
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    const [wishlist, setWishlist] = useState([]);
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);

    const [activeProduct, setActiveProduct] = useState(null);
    const [selectedMetal, setSelectedMetal] = useState("");
    const [selectedSize, setSelectedSize] = useState("");

    const [isCheckoutSuccess, setIsCheckoutSuccess] = useState(false);
    const [toastMessage, setToastMessage] = useState(null);
    const [isScrolled, setIsScrolled] = useState(false);
    const [authUser, setAuthUser] = useState(() => getDemoSession());
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
    const [products, setProducts] = useState(PRODUCTS);
    const [adminForm, setAdminForm] = useState({ name: "", category: "Rings", price: "", material: "", image: "", description: "" });

    // --- Effects ---
    useEffect(() => {
      const handleScroll = () => setIsScrolled(window.scrollY > 30);
      window.addEventListener('scroll', handleScroll);
      return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
      getSupabaseSession().then((user) => {
        if (user) setAuthUser(user);
      });
      loadProducts(PRODUCTS).then(setProducts).catch((error) => showToast(error.message));
    }, []);

    // Load Google Fonts dynamically for an authentic luxury editorial look
    useEffect(() => {
      const link = document.createElement('link');
      link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@300;400;500&display=swap';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }, []);

    // --- Helpers ---
    const showToast = (message) => {
      setToastMessage(message);
      setTimeout(() => setToastMessage(null), 2800);
    };

    const formatPrice = (price) =>
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(price);

    const openProductModal = (product) => {
      setActiveProduct(product);
      setSelectedMetal(product.metals[0]);
      setSelectedSize(product.sizes[0]);
    };

    const toggleWishlist = (e, productId) => {
      e.stopPropagation();
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? "Removed from Wishlist" : "Saved to Wishlist");
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    };

    const addToCart = (product, metal, size) => {
      const chosenMetal = metal || product.metals[0];
      const chosenSize = size || product.sizes[0];
      const cartKey = `${product.id}-${chosenMetal}-${chosenSize}`;

      setCart((prev) => {
        const existing = prev.find((item) => item.cartKey === cartKey);
        if (existing) {
          return prev.map((item) =>
            item.cartKey === cartKey ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [
          ...prev,
          {
            ...product,
            cartKey,
            selectedMetal: chosenMetal,
            selectedSize: chosenSize,
            quantity: 1
          }
        ];
      });

      showToast(`Added ${product.name} to Bag`);
      setIsCartOpen(true);
      setActiveProduct(null);
    };

    const updateQuantity = (cartKey, delta) => {
      setCart((prev) =>
        prev
          .map((item) =>
            item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
          )
          .filter((item) => item.quantity > 0)
      );
    };

    const removeFromCart = (cartKey) => {
      setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
    };

    const handleCheckout = () => {
      setIsCheckoutSuccess(true);
      setTimeout(() => {
        setCart([]);
      }, 300);
    };

    const closeCheckoutSuccess = () => {
      setIsCheckoutSuccess(false);
      setIsCartOpen(false);
    };

    const handleAccountAction = () => {
      if (authUser) {
        setIsAccountMenuOpen((prev) => !prev);
      } else {
        setIsAuthOpen(true);
      }
    };

    const handleSignOut = async () => {
      await signOutSupabase();
      setAuthUser(null);
      setIsAccountMenuOpen(false);
      showToast("Signed out");
    };

    const handleAdminAdd = async (event) => {
      event.preventDefault();
      try {
        const product = {
          ...adminForm,
          price: Number(adminForm.price),
          featured: false,
          metals: ["18k Yellow Gold"],
          sizes: ["One Size"]
        };
        const saved = await addProduct(product);
        const next = [...products, saved];
        setProducts(next);
        saveLocalProducts(next);
        setAdminForm({ name: "", category: "Rings", price: "", material: "", image: "", description: "" });
        showToast("Jewelry added");
      } catch (error) {
        showToast(error.message);
      }
    };

    const handleAdminRemove = async (id) => {
      try {
        await removeProduct(id);
        const next = products.filter((product) => product.id !== id);
        setProducts(next);
        saveLocalProducts(next);
        showToast("Jewelry removed");
      } catch (error) {
        showToast(error.message);
      }
    };

    const scrollToCollection = (category = "All") => {
      setSelectedCategory(category);
      const el = document.getElementById('collections');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    // --- Computed Data ---
    const filteredProducts = useMemo(() => {
      return products.filter((product) => {
        const matchesCategory =
          selectedCategory === "All" || product.category === selectedCategory;
        const matchesSearch =
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.material.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      }).sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        return Number(b.featured) - Number(a.featured);
      });
    }, [selectedCategory, searchQuery, sortBy, products]);

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
      <div
        className="min-h-screen bg-[#FAF8F5] text-[#1C1917] selection:bg-[#C6A769]/30"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        {/* Sticky Header */}
        <header
          className={`sticky top-0 z-40 transition-all duration-300 border-b ${
            isScrolled
              ? 'bg-[#FAF8F5]/95 backdrop-blur-md border-[#E5DFD3] shadow-sm py-3.5'
              : 'bg-[#FAF8F5] border-transparent py-5'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between">
            {/* Brand Logo */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-2xl sm:text-3xl tracking-[0.22em] font-medium text-[#1C1917] hover:text-[#9A7B3E] transition-colors cursor-pointer"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Swetha's Bridal Jewels
            </button>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8 text-xs tracking-[0.18em] uppercase text-[#44403C]">
              <button
                onClick={() => scrollToCollection("All")}
                className={`hover:text-[#9A7B3E] transition-colors cursor-pointer ${
                  selectedCategory === "All" ? "text-[#1C1917] font-medium" : ""
                }`}
              >
                Collections
              </button>
              {["Rings", "Necklaces", "Earrings", "Bracelets"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => scrollToCollection(cat)}
                  className={`hover:text-[#9A7B3E] transition-colors cursor-pointer ${
                    selectedCategory === cat ? "text-[#9A7B3E] font-medium" : ""
                  }`}
                >
                  {cat}
                </button>
              ))}
            </nav>

            {/* Header Actions */}
            <div className="flex items-center space-x-5">
              <div className="relative">
                <button
                  onClick={handleAccountAction}
                  aria-label={authUser ? "Open account menu" : "Sign in or create account"}
                  className="p-2 text-[#1C1917] hover:text-[#9A7B3E] transition-colors cursor-pointer"
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21a8 8 0 0 1 16 0" />
                  </svg>
                </button>
                {authUser && isAccountMenuOpen && (
                  <div className="absolute right-0 top-full mt-3 w-64 bg-[#FAF8F5] border border-[#E5DFD3] shadow-xl p-5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7B3E] mb-1">Signed in as</p>
                    <p className="text-sm font-medium text-[#1C1917]">{authUser.name}</p>
                    <p className="text-xs text-[#78716C] mb-4 break-all">{authUser.email}</p>
                    {authUser.role === "admin" && (
                      <button
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          document.getElementById('admin-controls')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="w-full border border-[#9A7B3E] text-[#9A7B3E] py-2 mb-3 text-xs uppercase tracking-[0.16em] hover:bg-[#9A7B3E] hover:text-white"
                      >
                        Manage Jewelry
                      </button>
                    )}
                    <button
                      onClick={handleSignOut}
                      className="w-full border border-[#1C1917] py-2 text-xs uppercase tracking-[0.16em] hover:bg-[#1C1917] hover:text-white"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={() => setIsSearchOpen((prev) => !prev)}
                aria-label="Toggle search"
                className="p-2 text-[#1C1917] hover:text-[#9A7B3E] transition-colors cursor-pointer"
              >
                {isSearchOpen ? <X size={19} strokeWidth={1.5} /> : <Search size={19} strokeWidth={1.5} />}
              </button>

              <button
                onClick={() => setIsCartOpen(true)}
                aria-label="Open shopping bag"
                className="relative p-2 text-[#1C1917] hover:text-[#9A7B3E] transition-colors cursor-pointer"
              >
                <ShoppingBag size={19} strokeWidth={1.5} />
                {totalItems > 0 && (
                  <span className="absolute top-0.5 right-0 bg-[#9A7B3E] text-white text-[10px] font-medium w-4 h-4 rounded-full flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Expandable Search Bar */}
          {isSearchOpen && (
            <div className="border-t border-[#E5DFD3] bg-[#FAF8F5] px-4 py-4 mt-3 transition-all">
              <div className="max-w-2xl mx-auto relative flex items-center">
                <Search size={16} className="text-[#78716C] absolute left-3" strokeWidth={1.5} />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    const el = document.getElementById('collections');
                    if (el && e.target.value.length === 1) {
                      el.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  placeholder="Search diamonds, 18k gold, rings, necklaces..."
                  className="w-full bg-white border border-[#DED7C9] pl-10 pr-10 py-2.5 text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#9A7B3E] rounded-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 text-[#78716C] hover:text-[#1C1917]"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>
          )}
        </header>

        {/* Full-Bleed Hero Section */}
        <section className="relative w-full h-[80vh] min-h-[540px] max-h-[820px] overflow-hidden bg-[#1C1917]">
          <img
            src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1800&q=85"
            alt="Swetha's Bridal Jewels Collection"
            className="absolute inset-0 w-full h-full object-cover opacity-75 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/30 to-transparent" />
          <div className="relative z-10 h-full max-w-7xl mx-auto px-6 lg:px-10 flex flex-col justify-end pb-20 sm:pb-24">
            <div className="max-w-xl text-[#FAF8F5]">
              <p className="text-[11px] tracking-[0.28em] uppercase text-[#E6D2A8] mb-4 flex items-center gap-2">
                <Sparkles size={13} /> Haute Joaillerie · 2026 Collection
              </p>
              <h1
                className="text-4xl sm:text-6xl lg:text-7xl font-normal leading-[1.08] tracking-tight mb-6"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Timeless Radiance, Sculpted in Gold.
              </h1>
              <p className="text-sm sm:text-base text-[#E7E2D8]/90 font-light leading-relaxed mb-8 max-w-md">
                Ethically sourced diamonds and recycled 18k gold, individually crafted to become your most enduring modern heirlooms.
              </p>
              <button
                onClick={() => scrollToCollection("All")}
                className="group inline-flex items-center gap-3 bg-[#FAF8F5] text-[#1C1917] hover:bg-[#C6A769] hover:text-white px-8 py-4 text-xs tracking-[0.22em] uppercase transition-all duration-300 cursor-pointer"
              >
                Shop Collection
                <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </section>

        {/* Main Collection Section */}
        <main id="collections" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20">
          {/* Section Heading */}
          <div className="text-center max-w-xl mx-auto mb-14">
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#9A7B3E] mb-2">
              The Atelier Edit
            </p>
            <h2
              className="text-3xl sm:text-5xl font-normal text-[#1C1917]"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              Signature Creations
            </h2>
          </div>

          {/* Filter Pills & Sort Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#E5DFD3] pb-6 mb-12">
            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-5 py-2 text-xs tracking-[0.16em] uppercase transition-all border rounded-full cursor-pointer ${
                      active
                        ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                        : 'bg-transparent text-[#57534E] border-[#DED7C9] hover:border-[#9A7B3E] hover:text-[#1C1917]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-3 self-start md:self-auto">
              <span className="text-xs text-[#78716C] uppercase tracking-[0.14em]">Sort:</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none bg-white border border-[#DED7C9] pl-4 pr-9 py-2 text-xs tracking-[0.08em] text-[#1C1917] focus:outline-none focus:border-[#9A7B3E] rounded-sm cursor-pointer"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#78716C]"
                />
              </div>
            </div>
          </div>

          {authUser?.role === "admin" && (
            <section id="admin-controls" className="mb-14 border border-[#C6A769] bg-[#F4F0E8] p-6 sm:p-8">
              <div className="mb-6">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#9A7B3E] mb-2">Admin Controls</p>
                <h3 className="text-3xl" style={{ fontFamily: "'Cormorant Garamond', serif" }}>Manage Jewelry</h3>
              </div>
              <form onSubmit={handleAdminAdd} className="grid sm:grid-cols-2 gap-4 border-b border-[#DED7C9] pb-7 mb-7">
                {[
                  ["name", "Name"], ["price", "Price"], ["material", "Material"],
                  ["image", "Image URL"], ["description", "Description"]
                ].map(([key, label]) => (
                  <label key={key} className={`text-xs text-[#57534E] ${key === "description" ? "sm:col-span-2" : ""}`}>
                    {label}
                    <input required value={adminForm[key]} onChange={(e) => setAdminForm({ ...adminForm, [key]: e.target.value })}
                      type={key === "price" ? "number" : "text"}
                      className="mt-1.5 w-full border border-[#DED7C9] bg-white px-3 py-2.5 text-sm" />
                  </label>
                ))}
                <label className="text-xs text-[#57534E]">Category
                  <select value={adminForm.category} onChange={(e) => setAdminForm({ ...adminForm, category: e.target.value })}
                    className="mt-1.5 w-full border border-[#DED7C9] bg-white px-3 py-2.5 text-sm">
                    {CATEGORIES.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <button className="sm:col-span-2 bg-[#1C1917] text-white py-3 text-xs uppercase tracking-[0.18em]">Add Jewelry</button>
              </form>
              <div className="space-y-3">
                {products.map((product) => (
                  <div key={product.id} className="flex items-center gap-4 border border-[#E5DFD3] bg-white p-3">
                    <img src={product.image} alt="" className="w-14 h-14 object-cover" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{product.name}</p>
                      <p className="text-xs text-[#78716C]">{product.category} · {formatPrice(product.price)}</p>
                    </div>
                    <button onClick={() => handleAdminRemove(product.id)} className="text-xs uppercase tracking-[0.12em] text-red-700 border border-red-700 px-3 py-2">Remove</button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-lg text-[#78716C] mb-4" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                No pieces matched your search.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="text-xs uppercase tracking-[0.2em] border-b border-[#1C1917] pb-1 hover:text-[#9A7B3E] hover:border-[#9A7B3E] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
              {filteredProducts.map((product) => {
                const isWished = wishlist.includes(product.id);
                return (
                  <article
                    key={product.id}
                    onClick={() => openProductModal(product)}
                    className="group cursor-pointer flex flex-col"
                  >
                    {/* Image Container */}
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#F1ECE3] mb-4">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      {/* Wishlist Toggle */}
                      <button
                        onClick={(e) => toggleWishlist(e, product.id)}
                        aria-label="Toggle wishlist"
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FAF8F5]/90 backdrop-blur-sm flex items-center justify-center text-[#1C1917] hover:text-[#9A7B3E] transition-colors shadow-sm cursor-pointer"
                      >
                        <Heart
                          size={16}
                          strokeWidth={1.5}
                          fill={isWished ? "#9A7B3E" : "none"}
                          className={isWished ? "text-[#9A7B3E]" : ""}
                        />
                      </button>

                      {/* Quick Add Overlay Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(product, product.metals[0], product.sizes[0]);
                        }}
                        className="absolute bottom-0 inset-x-0 bg-[#1C1917]/90 text-[#FAF8F5] py-3.5 text-[11px] uppercase tracking-[0.22em] translate-y-full group-hover:translate-y-0 transition-transform duration-300 hover:bg-[#9A7B3E] cursor-pointer"
                      >
                        Quick Add · {formatPrice(product.price)}
                      </button>
                    </div>

                    {/* Product Meta */}
                    <div className="flex flex-col flex-grow">
                      <p className="text-[11px] text-[#9A7B3E] uppercase tracking-[0.14em] mb-1">
                        {product.category}
                      </p>
                      <h3
                        className="text-xl font-medium text-[#1C1917] group-hover:text-[#9A7B3E] transition-colors leading-snug"
                        style={{ fontFamily: "'Cormorant Garamond', serif" }}
                      >
                        {product.name}
                      </h3>
                      <p className="text-xs text-[#78716C] mt-1 font-light">
                        {product.material}
                      </p>
                      <p className="text-sm font-medium text-[#1C1917] mt-2.5">
                        {formatPrice(product.price)}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-[#1C1917] text-[#E7E2D8] pt-16 pb-10 px-6 lg:px-10">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 pb-12 border-b border-[#332F2C]">
            {/* Brand Story */}
            <div className="md:col-span-2 max-w-md">
              <h3
                className="text-3xl tracking-[0.22em] text-[#FAF8F5] mb-4"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Swetha's Bridal Jewels
              </h3>
              <p className="text-xs text-[#A8A29E] leading-relaxed font-light mb-6">
                Swetha's Bridal Jewels crafts fine jewelry using precious metals and carefully selected stones, designed to be worn today and cherished for generations.
              </p>
              <div className="flex items-center gap-4 text-[#A8A29E]">
                <a href="https://www.instagram.com/swethas_bridal_jewels/" target="_blank" rel="noreferrer" className="hover:text-[#C6A769] transition-colors" aria-label="Instagram">
                  <Instagram size={18} strokeWidth={1.5} />
                </a>
                <a href="https://l.instagram.com/?u=https%3A%2F%2Fwa.me%2Fmessage%2FMGTPOZBTXLZFP1&e=AUARNGKEixIJ64fMDqw676D72bVfmd7GCgEpQDI3Ck9q1suFCoz8gwPPl41KHiIScnwSgDBcILCIyTOqDzaW54RHQ8uvOnNiNeE3PwgVB8tl69pM6-cpVnNzUVkKq1E26OjYXHfexeIJXaBUkopS4g" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#C6A769] transition-colors" aria-label="WhatsApp">
                  <WhatsApp size={18} strokeWidth={1.5} /><span className="text-xs uppercase tracking-widest">WhatsApp</span>
                </a>
                <a href="https://maps.apple.com/place?map=explore&address=41%2C+Subbarayan+Nagar%2C+Jagir+Ammapalayam%2C+Salem%2C+636302%2C+Tamil+Nadu%2C+India&coordinate=11.687227%2C78.118877&name=Dropped%2520Pin" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#C6A769] transition-colors" aria-label="Maps">
                  <Maps size={18} strokeWidth={1.5} /><span className="text-xs uppercase tracking-widest">Maps</span>
                </a>
              </div>
            </div>

            {/* Maison Links */}
            <div className="md:justify-self-end">
              <h4 className="text-[11px] uppercase tracking-[0.22em] text-[#C6A769] mb-4">
                Collections
              </h4>
              <ul className="space-y-2.5 text-xs text-[#A8A29E]">
                {["Rings", "Necklaces", "Earrings", "Bracelets"].map((item) => (
                  <li key={item}>
                    <button
                      onClick={() => scrollToCollection(item)}
                      className="hover:text-[#FAF8F5] transition-colors cursor-pointer"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-end justify-between text-[11px] text-[#78716C] gap-4">
            <p>© {new Date().getFullYear()} Swetha's Bridal Jewels. All rights reserved.</p>
            <div className="text-right leading-relaxed">
              <p>41, Subbarayan Nagar</p>
              <p>Jagir Ammapalayam</p>
              <p>Salem, 636302</p>
              <p>Tamil Nadu, India</p>
              <a href="tel:+919962988118" className="text-[#C6A769] hover:text-[#FAF8F5]">9962988118</a>
            </div>
          </div>
        </footer>

        {/* Product Detail Modal */}
        {activeProduct && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setActiveProduct(null)}
          >
            <div
              className="bg-[#FAF8F5] w-full max-w-4xl max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 relative shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setActiveProduct(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 z-10 w-9 h-9 bg-[#FAF8F5]/90 rounded-full flex items-center justify-center text-[#1C1917] hover:text-[#9A7B3E] cursor-pointer"
              >
                <X size={18} />
              </button>

              {/* Product Image */}
              <div className="bg-[#F1ECE3] aspect-square md:aspect-auto md:h-full">
                <img
                  src={activeProduct.image}
                  alt={activeProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Product Details */}
              <div className="p-6 sm:p-10 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#9A7B3E] mb-2">
                    {activeProduct.category}
                  </p>
                  <h2
                    className="text-3xl font-normal text-[#1C1917] mb-2"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    {activeProduct.name}
                  </h2>
                  <p className="text-lg font-medium text-[#1C1917] mb-4">
                    {formatPrice(activeProduct.price)}
                  </p>
                  <p className="text-xs text-[#78716C] uppercase tracking-[0.14em] mb-4">
                    {activeProduct.material}
                  </p>
                  <p className="text-sm text-[#57534E] font-light leading-relaxed mb-8">
                    {activeProduct.description}
                  </p>

                  {/* Metal Selector */}
                  <div className="mb-6">
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#44403C] mb-2.5">
                      Metal: <span className="text-[#1C1917] font-medium">{selectedMetal}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {activeProduct.metals.map((metal) => (
                        <button
                          key={metal}
                          onClick={() => setSelectedMetal(metal)}
                          className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                            selectedMetal === metal
                              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                              : 'border-[#DED7C9] text-[#57534E] hover:border-[#9A7B3E]'
                          }`}
                        >
                          {metal}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Size Selector */}
                  <div className="mb-8">
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#44403C] mb-2.5">
                      Size: <span className="text-[#1C1917] font-medium">{selectedSize}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {activeProduct.sizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
                          className={`min-w-[48px] px-3 py-2 text-xs border transition-colors cursor-pointer ${
                            selectedSize === size
                              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                              : 'border-[#DED7C9] text-[#57534E] hover:border-[#9A7B3E]'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => addToCart(activeProduct, selectedMetal, selectedSize)}
                  className="w-full bg-[#1C1917] text-[#FAF8F5] hover:bg-[#9A7B3E] py-4 text-xs uppercase tracking-[0.24em] transition-colors cursor-pointer"
                >
                  Add to Bag — {formatPrice(activeProduct.price)}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Slide-Over Shopping Cart Drawer */}
        {isCartOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
            onClick={() => setIsCartOpen(false)}
          >
            <div
              className="w-full max-w-md bg-[#FAF8F5] h-full flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5DFD3]">
                <h3
                  className="text-2xl font-normal text-[#1C1917]"
                  style={{ fontFamily: "'Cormorant Garamond', serif" }}
                >
                  Your Bag ({totalItems})
                </h3>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12">
                    <ShoppingBag size={36} strokeWidth={1} className="text-[#C6A769] mb-4" />
                    <p className="text-lg text-[#1C1917] mb-2" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                      Your bag is currently empty
                    </p>
                    <p className="text-xs text-[#78716C] mb-6">
                      Explore our latest creations to find something timeless.
                    </p>
                    <button
                      onClick={() => setIsCartOpen(false)}
                      className="border border-[#1C1917] px-6 py-2.5 text-xs uppercase tracking-[0.18em] hover:bg-[#1C1917] hover:text-white transition-colors cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.cartKey} className="flex gap-4 pb-6 border-b border-[#E5DFD3]">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-24 object-cover bg-[#F1ECE3]"
                      />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-2">
                            <h4
                              className="text-base font-medium text-[#1C1917] leading-snug"
                              style={{ fontFamily: "'Cormorant Garamond', serif" }}
                            >
                              {item.name}
                            </h4>
                            <button
                              onClick={() => removeFromCart(item.cartKey)}
                              className="text-[#A8A29E] hover:text-[#1C1917] cursor-pointer"
                              aria-label="Remove item"
                            >
                              <X size={15} />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#78716C] mt-0.5">
                            {item.selectedMetal} · Size {item.selectedSize}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center border border-[#DED7C9] bg-white">
                            <button
                              onClick={() => updateQuantity(item.cartKey, -1)}
                              className="px-2.5 py-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="px-2 text-xs">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.cartKey, 1)}
                              className="px-2.5 py-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <span className="text-sm font-medium text-[#1C1917]">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Cart Footer */}
              {cart.length > 0 && (
                <div className="px-6 py-6 border-t border-[#E5DFD3] bg-[#F4F0E8]">
                  <div className="flex justify-between text-sm mb-6">
                    <span className="text-[#57534E]">Subtotal</span>
                    <span className="font-medium text-[#1C1917]">{formatPrice(subtotal)}</span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    className="w-full bg-[#1C1917] text-[#FAF8F5] hover:bg-[#9A7B3E] py-4 text-xs uppercase tracking-[0.22em] transition-colors cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Checkout Confirmation Modal */}
        {isCheckoutSuccess && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-[#FAF8F5] max-w-md w-full p-8 text-center border border-[#E5DFD3] shadow-2xl">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-[#F2EDE3] border border-[#C6A769] flex items-center justify-center text-[#9A7B3E]">
                <Check size={24} />
              </div>
              <h3
                className="text-3xl font-normal text-[#1C1917] mb-3"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Order Confirmed
              </h3>
              <p className="text-sm text-[#57534E] font-light leading-relaxed mb-6">
                Thank you for choosing Swetha's Bridal Jewels. Your handcrafted pieces are being prepared in our atelier.
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A7B3E] mb-8">
                Reference #{Math.floor(100000 + Math.random() * 900000)}
              </p>
              <button
                onClick={closeCheckoutSuccess}
                className="w-full bg-[#1C1917] text-[#FAF8F5] hover:bg-[#9A7B3E] py-3.5 text-xs uppercase tracking-[0.22em] transition-colors cursor-pointer"
              >
                Return to Boutique
              </button>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] bg-[#1C1917] text-[#FAF8F5] px-6 py-3 text-xs tracking-[0.16em] uppercase shadow-lg border border-[#C6A769]/40">
            {toastMessage}
          </div>
        )}
        {isAuthOpen && (
          <AuthModal
            onClose={() => setIsAuthOpen(false)}
            onAuthenticated={(user) => {
              setAuthUser(user);
              showToast(`Welcome, ${user.name}`);
            }}
          />
        )}
      </div>
    );
  }