import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { getDemoSession, getSupabaseSession, onSupabaseAuthChange, signOutSupabase } from "./authService";

const AdminDashboard = lazy(() => import("./AdminDashboard"));
const AuthModal = lazy(() => import("./AuthModal"));
import {
  loadProducts,
  addProduct,
  updateProduct,
  removeProduct,
  saveLocalProducts,
  updateProductCategory,
  uploadProductImage,
  readLocalCategories,
  saveLocalCategories,
  loadCategories,
  createCategory,
  removeCategory
} from "./productService";
import {
  loadCart,
  saveCart,
  loadWishlist,
  saveWishlist,
  createOrder,
  loadOrders,
  loadAllOrders,
  loadAllProfiles,
  clearLocalSessionCart,
  updateOrderStatus
} from "./storeService";
import { supabase, hasSupabaseConfig } from "./supabaseClient";

const DEFAULT_CATEGORIES = ["All", "Rings", "Necklaces", "Earrings", "Bracelets"];
const LOGO_URL = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT07yOHpIFvwDxbOg-DPZu5xMjsgfBQGs6KAelui9KgsQ&s";
const PRODUCTS = [
  { id:1,name:"The Halo Ring",category:"Rings",price:345000,rating:4.9,reviews:128,featured:true,material:"18k yellow gold · 1.2ct lab-grown diamond",image:"https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=85",description:"A light-catching solitaire balanced by a fine, sculptural halo.",metals:["18k Yellow Gold","Platinum","18k Rose Gold"],sizes:["5","6","7","8","9"] },
  { id:2,name:"Quiet Light Bracelet",category:"Bracelets",price:485000,rating:4.8,reviews:94,featured:true,material:"18k white gold · 3.5ct diamonds",image:"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1000&q=85",description:"A fluid line of hand-set diamonds designed to move with the wrist.",metals:["18k White Gold","18k Yellow Gold"],sizes:["6.5 in","7 in","7.5 in"] },
  { id:3,name:"Moon Drop Earrings",category:"Earrings",price:135000,rating:4.7,reviews:76,featured:true,material:"18k yellow gold · South Sea pearl",image:"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=85",description:"Organic pearls suspended from polished diamond studs.",metals:["18k Yellow Gold","18k Rose Gold"],sizes:["One Size"] },
  { id:4,name:"North Star Pendant",category:"Necklaces",price:175000,rating:4.9,reviews:63,featured:true,material:"18k yellow gold · 0.25ct diamond",image:"https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1000&q=85",description:"A celestial medallion with a quiet diamond centre.",metals:["18k Yellow Gold","18k Rose Gold"],sizes:["16 in","18 in","20 in"] },
  { id:5,name:"Arc Eternity Band",category:"Rings",price:245000,rating:4.8,reviews:52,featured:false,material:"Platinum · 1.8ct emerald-cut diamonds",image:"https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=1000&q=85",description:"Clean geometry and emerald-cut diamonds in a modern eternity band.",metals:["Platinum","18k Yellow Gold"],sizes:["5","6","7","8"] },
  { id:6,name:"Liquid Gold Chain",category:"Necklaces",price:155000,rating:4.6,reviews:41,featured:false,material:"18k solid gold · 4mm width",image:"https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=85",description:"A smooth Italian-woven chain with an uninterrupted golden shine.",metals:["18k Yellow Gold","18k Rose Gold"],sizes:["16 in","18 in"] },
  { id:7,name:"Dawn Huggie Hoops",category:"Earrings",price:105000,rating:4.7,reviews:88,featured:false,material:"18k rose gold · 0.6ct diamonds",image:"https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=1000&q=85",description:"Small hoops with diamonds set along the front and inner edge.",metals:["18k Rose Gold","18k Yellow Gold"],sizes:["10mm","12mm"] },
  { id:8,name:"Sculpted Gold Cuff",category:"Bracelets",price:285000,rating:4.8,reviews:37,featured:false,material:"18k solid gold · satin finish",image:"https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=1000&q=85",description:"An architectural cuff shaped by hand in solid gold.",metals:["18k Yellow Gold","18k Rose Gold"],sizes:["Small","Medium","Large"] }
];

const money=(n)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n);
const Icon=({children,size=22})=> <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const Bag=()=> <Icon><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/></Icon>;
const Heart=()=> <Icon><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></Icon>;
const User=()=> <Icon><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></Icon>;
const MenuIcon=()=> <Icon><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></Icon>;
const CloseIcon=()=> <Icon><path d="M18 6 6 18"/><path d="m6 6 12 12"/></Icon>;
const InstagramIcon=()=> <Icon size={18}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></Icon>;
const WhatsAppIcon=()=> <Icon size={18}><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-5.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 7.8c.3-.7.6-.7.9-.7h.4c.2 0 .4.1.5.4l.7 1.7c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4-.1.6.4.8 1.2 1.6 2 2 .3.1.5.1.7-.1l.8-.9c.2-.2.4-.3.7-.1l1.6.8c.3.1.4.3.4.5 0 .3-.2 1.1-.8 1.5-.6.5-1.4.7-2.3.4-1.1-.3-2.5-1-3.8-2.3-1.2-1.2-2-2.7-2.2-3.8-.2-.7 0-1.3.2-1.7Z"/></Icon>;
const MapsIcon=()=> <Icon size={18}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></Icon>;

export default function BridalJewelsApp() {
  const [theme,setTheme]=useState(()=>localStorage.getItem("xyz-theme")||"light");
  const [products,setProducts]=useState(PRODUCTS);
  const [category,setCategory]=useState("All");
  const [categories,setCategories]=useState(()=>readLocalCategories(DEFAULT_CATEGORIES));
  const [newCategory,setNewCategory]=useState("");
  const [categoryBusy,setCategoryBusy]=useState(false);
  const [sort,setSort]=useState("featured");
  const [searchQuery,setSearchQuery]=useState("");
  const [cart,setCart]=useState([]);
  const [wishlist,setWishlist]=useState([]);
  const [wishlistOpen,setWishlistOpen]=useState(false);
  const [authUser,setAuthUser]=useState(()=>getDemoSession());
  const [authOpen,setAuthOpen]=useState(false);
  const [accountOpen,setAccountOpen]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const [cartOpen,setCartOpen]=useState(false);
  const [ordersOpen,setOrdersOpen]=useState(false);
  const [confirmedOrder,setConfirmedOrder]=useState(null);
  const [orders,setOrders]=useState([]);
  const [adminOrders,setAdminOrders]=useState([]);
  const [adminProfiles,setAdminProfiles]=useState([]);
  const [adminOrdersLoading,setAdminOrdersLoading]=useState(false);
  const [adminOrdersError,setAdminOrdersError]=useState("");
  const [active,setActive]=useState(null);
  const [toast,setToast]=useState("");
  const [adminForm,setAdminForm]=useState({name:"",category:"Rings",price:"",material:"",image:"",description:""});
  const [editingProductId,setEditingProductId]=useState(null);
  const [imageFile,setImageFile]=useState(null);
  const [imagePreview,setImagePreview]=useState("");
  const userId=authUser?.id;
  const notify=(m)=>{setToast(m);setTimeout(()=>setToast(""),2300)};
  const dark=theme==="dark";
  const bg=dark?"bg-[#14070a] text-[#f8f1e4]":"bg-[#fbf5f0] text-[#240c11]";
  const card=dark?"bg-[#200c11] border-[#5a3926]":"bg-[#fffdf9] border-[#e4cf9f]";

  const navigateCategory=(next)=>{
    setCategory(next);
    window.history.pushState(null,"",`#category/${next.toLowerCase().replaceAll(" ","-").replaceAll("/","-")}`);
    setTimeout(()=>document.getElementById("collection")?.scrollIntoView({behavior:"smooth"}),0);
  };
  const navigateAll=()=>{
    setCategory("All");
    window.history.pushState(null,"",window.location.pathname);
    setTimeout(()=>document.getElementById("collection")?.scrollIntoView({behavior:"smooth"}),0);
  };

  useEffect(()=>{localStorage.setItem("xyz-theme",theme)},[theme]);
  useEffect(()=>{
    const unsubscribe=onSupabaseAuthChange((u)=>setAuthUser(u));
    getSupabaseSession().then((u)=>{if(u)setAuthUser(u)});
    loadProducts(PRODUCTS).then((data)=>{
      setProducts(data.length?data:PRODUCTS);
    }).catch(()=>setProducts(PRODUCTS));
    loadCategories(DEFAULT_CATEGORIES).then((data)=>{
      setCategories(data);
      saveLocalCategories(data);
    }).catch((e)=>notify(e.message));
    return unsubscribe;
  },[]);
  const selectableCategories=useMemo(()=>categories.filter((c)=>c!=="All"),[categories]);
  const isMenuOpen=menuOpen && selectableCategories.length>0;
  const selectedAdminCategory=selectableCategories.includes(adminForm.category)?adminForm.category:(selectableCategories[0]||"");
  useEffect(()=>{
    if(!isMenuOpen)return;
    const onKeyDown=(e)=>{if(e.key==="Escape")setMenuOpen(false);};
    window.addEventListener("keydown",onKeyDown);
    return ()=>window.removeEventListener("keydown",onKeyDown);
  },[isMenuOpen]);
  useEffect(()=>{
    const readRoute=()=>{
      const match=window.location.hash.match(/^#category\/(.+)$/);
      if(!match){setCategory("All");return;}
      const routeCategory=categories.find((c)=>c.toLowerCase().replaceAll(" ","-").replaceAll("/","-")==match[1]);
      if(routeCategory){setCategory(routeCategory);setTimeout(()=>document.getElementById("collection")?.scrollIntoView({behavior:"smooth"}),0);}
    };
    readRoute();
    window.addEventListener("hashchange",readRoute);
    window.addEventListener("popstate",readRoute);
    return ()=>{window.removeEventListener("hashchange",readRoute);window.removeEventListener("popstate",readRoute)};
  },[categories]);
  useEffect(()=>{loadCart(userId).then(setCart).catch(()=>{});loadWishlist(userId).then(setWishlist).catch(()=>{})},[userId]);
  useEffect(()=>{if(authUser)loadOrders(authUser.id).then(setOrders).catch(()=>{})},[authUser]);
  useEffect(()=>{
    if(authUser?.role!=="admin")return;
    let mounted=true;
    Promise.all([loadAllOrders(),loadAllProfiles()])
      .then(([ordersData,profilesData])=>{
        if(!mounted)return;
        setAdminOrders(ordersData);
        setAdminProfiles(profilesData);
        setAdminOrdersError("");
      })
      .catch((err)=>{
        if(!mounted)return;
        setAdminOrdersError(err.message||"Unable to load orders and accounts.");
      });
    return ()=>{mounted=false;};
  },[authUser]);
  const refreshAdminOrders=async()=>{
    setAdminOrdersLoading(true);
    setAdminOrdersError("");
    try{
      const [ordersData,profilesData]=await Promise.all([loadAllOrders(),loadAllProfiles()]);
      setAdminOrders(ordersData);
      setAdminProfiles(profilesData);
    }catch(err){
      setAdminOrdersError(err.message||"Unable to load orders and accounts.");
      notify(err.message||"Unable to load orders and accounts.");
    }finally{
      setAdminOrdersLoading(false);
    }
  };

  const openProduct=(p)=>{
    setActive(p);
  };
  const filtered=useMemo(()=>{
    const q=searchQuery.trim().toLowerCase();
    return products
      .filter((p)=>{
        const matchesCat=category==="All"||p.category===category;
        if(!matchesCat)return false;
        if(!q)return true;
        return (
          String(p.name||"").toLowerCase().includes(q) ||
          String(p.material||"").toLowerCase().includes(q) ||
          String(p.category||"").toLowerCase().includes(q) ||
          String(p.description||"").toLowerCase().includes(q)
        );
      })
      .sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:sort==="rating"?b.rating-a.rating:Number(b.featured)-Number(a.featured));
  },[products,category,sort,searchQuery]);
  const wishlistProducts=useMemo(()=>products.filter((p)=>wishlist.some((id)=>String(id)===String(p.id))),[products,wishlist]);
  const cartCount=cart.reduce((s,i)=>s+i.quantity,0);
  const subtotal=cart.reduce((s,i)=>s+(products.find((p)=>String(p.id)===String(i.productId))?.price||0)*i.quantity,0);
  const addCart=(p)=>{const n=cart.some((i)=>String(i.productId)===String(p.id))?cart.map((i)=>String(i.productId)===String(p.id)?{...i,quantity:i.quantity+1}:i):[...cart,{productId:p.id,quantity:1}];setCart(n);saveCart(userId,n).catch((e)=>notify(e.message));notify("Added to your bag")};
  const removeCartItem=(productId)=>{const n=cart.filter((i)=>String(i.productId)!==String(productId));setCart(n);saveCart(userId,n).catch((e)=>notify(e.message));};
  const toggleWish=(id)=>{const exists=wishlist.some((x)=>String(x)===String(id));const n=exists?wishlist.filter((x)=>String(x)!==String(id)):[...wishlist,id];setWishlist(n);saveWishlist(userId,n).catch((e)=>notify(e.message));notify(exists?"Removed from wishlist":"Saved to wishlist");};
  const loadRazorpay=()=>new Promise((resolve,reject)=>{
    if(window.Razorpay)return resolve();
    const script=document.createElement("script");
    script.src="https://checkout.razorpay.com/v1/checkout.js";
    script.onload=resolve;
    script.onerror=()=>reject(new Error("Razorpay Checkout could not load."));
    document.head.appendChild(script);
  });
  const clearCart=async()=>{
    setCart([]);
    try{
      await saveCart(userId,[]);
    }catch(e){
      notify(e.message);
    }
  };
  const checkout=async()=>{
    if(!authUser){setAuthOpen(true);notify("Sign in to place your order");return}
    const items=cart.map((i)=>({productId:i.productId,quantity:i.quantity}));
    try{
      if(!hasSupabaseConfig){
        const orderItems=cart.map((i)=>{const p=products.find((x)=>String(x.id)===String(i.productId));return{productId:i.productId,name:p.name,price:p.price,quantity:i.quantity}});
        const o=await createOrder({userId,customerName:authUser.name,email:authUser.email,items:orderItems,subtotal});
        setOrders((x)=>[o,...x]);
        if(authUser.role==="admin")setAdminOrders((x)=>[o,...x]);
        await clearCart();setCartOpen(false);setConfirmedOrder(o);notify(`Order ${o.id||""} confirmed`);
        return;
      }
      const {data:created,error:createError}=await supabase.functions.invoke("create-razorpay-order",{body:{items}});
      if(createError)throw createError;
      await loadRazorpay();
      let paymentCompleted=false;
      const options={
        key:created.key_id,
        amount:created.amount,
        currency:created.currency,
        order_id:created.order_id,
        name:"Swetha's Bridal Jewels",
        description:"Jewelry order",
        prefill:{name:authUser.name,email:authUser.email},
        theme:{color:"#c41e3a"},
        modal:{
          ondismiss:async()=>{
            if(paymentCompleted)return;
            await clearCart();
            setCartOpen(false);
            notify("Payment cancelled. Bag cleared.");
          }
        },
        handler:async(response)=>{
          paymentCompleted=true;
          try{
            const {data:verified,error:verifyError}=await supabase.functions.invoke("verify-razorpay-payment",{body:{...response,items}});
            if(verifyError)throw verifyError;
            const enrichedOrder={...verified.order,customer_name:verified.order.customer_name||authUser.name};
            setOrders((x)=>[enrichedOrder,...x]);
            if(authUser.role==="admin")setAdminOrders((x)=>[enrichedOrder,...x]);
            await clearCart();setCartOpen(false);setConfirmedOrder(enrichedOrder);notify(`Order ${verified.order.id||""} confirmed`);
          }catch(e){notify(e.message);}
        }
      };
      const razorpay=new window.Razorpay(options);
      razorpay.on("payment.failed",(response)=>notify(response.error?.description||"Payment failed."));
      razorpay.open();
    }catch(e){notify(e.message);}
  };
  const cancelEditProduct=()=>{
    setEditingProductId(null);
    setAdminForm({name:"",category:selectableCategories[0]||"",price:"",material:"",image:"",description:""});
    setImageFile(null);
    setImagePreview("");
  };
  const startEditProduct=(product)=>{
    setEditingProductId(product.id);
    setAdminForm({
      name:product.name||"",
      category:product.category||selectableCategories[0]||"",
      price:String(product.price??""),
      material:product.material||"",
      image:product.image||"",
      description:product.description||""
    });
    setImageFile(null);
    setImagePreview(product.image||"");
    document.getElementById("admin")?.scrollIntoView({behavior:"smooth"});
  };
  const addJewelry=async(e)=>{
    e.preventDefault();
    try{
      if(!selectedAdminCategory) throw new Error("Create a category first.");
      if(editingProductId){
        const imageUrl=imageFile ? await uploadProductImage(imageFile) : adminForm.image;
        const updates={
          name:adminForm.name.trim(),
          category:selectedAdminCategory,
          price:Number(adminForm.price),
          material:adminForm.material.trim(),
          description:adminForm.description.trim(),
          image:imageUrl
        };
        const updated=await updateProduct(editingProductId,updates);
        const n=products.map((item)=>String(item.id)===String(editingProductId)?{...item,...updated}:item);
        setProducts(n);saveLocalProducts(n);
        cancelEditProduct();
        notify("Jewelry updated");
        return;
      }
      if(!imageFile) throw new Error("Upload a product image.");
      const imageUrl=await uploadProductImage(imageFile);
      const p={...adminForm,category:selectedAdminCategory,image:imageUrl,price:Number(adminForm.price),featured:false,rating:5,reviews:0};
      const saved=await addProduct(p);
      const n=[...products,saved];
      setProducts(n);saveLocalProducts(n);
      cancelEditProduct();notify("Jewelry added");
    }catch(e){notify(e.message);}
  };
  const onChangeOrderStatus=async(orderId,status)=>{
    try{
      await updateOrderStatus(orderId,status);
      setAdminOrders((prev)=>prev.map((order)=>String(order.id)===String(orderId)?{...order,status}:order));
      setOrders((prev)=>prev.map((order)=>String(order.id)===String(orderId)?{...order,status}:order));
      notify(`Order status updated to ${status}`);
    }catch(e){
      notify(e.message||"Unable to update order status");
    }
  };
  const removeJewelry=async(id)=>{
    try{
      await removeProduct(id);
      const n=products.filter((p)=>String(p.id)!==String(id));
      setProducts(n);saveLocalProducts(n);notify("Jewelry removed");
    }catch(e){notify(e.message);}
  };
  const saveCategories=(next)=>{setCategories(next);saveLocalCategories(next);};
  const addCategory=async(e)=>{
    e?.preventDefault();
    if(categoryBusy)return;
    const name=newCategory.trim().replace(/\s+/g," ");
    if(!name){notify("Enter a category name");return;}
    if(name.toLowerCase()==="uncategorized"){notify("Uncategorized is reserved");return;}
    if(categories.some((c)=>c.toLowerCase()===name.toLowerCase())){notify("Category already exists");return;}
    setCategoryBusy(true);
    try{
      const {name:savedName,localOnly}=await createCategory(name);
      saveCategories([...categories,savedName]);
      setAdminForm((prev)=>({...prev,category:savedName}));
      setNewCategory("");
      notify(localOnly && hasSupabaseConfig ? "Category added locally (run migration 004 for DB sync)" : "Collection category added");
    }catch(err){notify(err.message);}
    finally{setCategoryBusy(false);}
  };
  const deleteCategory=async(name)=>{
    if(name==="All"||categoryBusy)return;
    const next=categories.filter((c)=>c!==name);
    const nextSelectable=next.filter((c)=>c!=="All");
    const hasProductsInCategory=products.some((p)=>p.category===name);
    const updated=products.map((p)=>p.category===name?{...p,category:"Uncategorized"}:p);
    setCategoryBusy(true);
    try{
      if(hasProductsInCategory) await updateProductCategory(name,"Uncategorized");
      const {localOnly}=await removeCategory(name);
      saveCategories(next);
      setProducts(updated);
      saveLocalProducts(updated);
      setAdminForm((prev)=>({
        ...prev,
        category:prev.category===name?(nextSelectable[0]||""):prev.category
      }));
      if(category===name){
        setCategory("All");
        if(window.location.hash.startsWith("#category/")) window.history.replaceState(null,"",window.location.pathname);
      }
      notify(localOnly && hasSupabaseConfig ? "Category removed locally (run migration 004 for DB sync)" : "Collection category removed");
    }catch(err){notify(err.message);}
    finally{setCategoryBusy(false);}
  };
  const signOut=async()=>{await signOutSupabase();clearLocalSessionCart();setCart([]);setWishlist([]);setOrders([]);setAuthUser(null);setAdminOrders([]);setAdminProfiles([]);setAdminOrdersError("");setAccountOpen(false);notify("Signed out")};

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bg}`} style={{fontFamily:"Inter, sans-serif"}}>
      <header className={`sticky top-0 z-50 border-b backdrop-blur-xl ${dark?"bg-[#14070a]/92 border-[#5a3926]":"bg-[#fbf5f0]/92 border-[#e4cf9f]"}`}>
        <div className="max-w-[1480px] mx-auto px-5 py-4 flex items-center gap-4 sm:gap-5">
          {selectableCategories.length>0&&(
            <button
              type="button"
              onClick={()=>{setAccountOpen(false);setMenuOpen((open)=>!open);}}
              aria-label={isMenuOpen?"Close categories menu":"Open categories menu"}
              aria-expanded={isMenuOpen}
              className={`w-10 h-10 border rounded-full flex items-center justify-center hover:text-[#c41e3a] hover:border-[#d4af37] transition-colors shrink-0 ${dark?"border-[#5a3926] text-[#ebd27c]":"border-[#d4af37]/70 text-[#240c11]"}`}
            >
              {isMenuOpen?<CloseIcon/>:<MenuIcon/>}
            </button>
          )}
          <button onClick={()=>window.scrollTo({top:0,behavior:"smooth"})} className="flex items-center gap-3 whitespace-nowrap">
            <img src={LOGO_URL} alt="Swetha's Bridal Jewels" className="w-12 h-12 object-contain"/>
            <span className="text-lg sm:text-xl uppercase font-medium tracking-[.08em]" style={{fontFamily:"Cormorant Garamond, serif"}}>Swetha's Bridal Jewels</span>
          </button>
          <div className="ml-auto"/>
          <button onClick={()=>setTheme(dark?"light":"dark")} aria-label="Toggle theme" className={`w-10 h-10 border rounded-full flex items-center justify-center hover:border-[#d4af37] hover:text-[#c41e3a] transition-colors ${dark?"border-[#5a3926] text-[#ebd27c]":"border-[#d4af37]/70 text-[#240c11]"}`}>{dark?"☀":"☾"}</button>
          <div className="relative">
            <button onClick={()=>{setMenuOpen(false);if(authUser)setAccountOpen(!accountOpen);else setAuthOpen(true);}} aria-label="Account" className="hover:text-[#c41e3a] transition-colors"><User/></button>
            {accountOpen&&authUser&&<div className={`absolute right-0 top-12 w-72 border shadow-2xl p-5 ${card}`}><p className="font-medium">{authUser.name}</p><p className="text-xs opacity-60 mb-4">{authUser.email}</p>{authUser.role==="admin"&&<button onClick={()=>{setAccountOpen(false);document.getElementById("admin")?.scrollIntoView({behavior:"smooth"})}} className="w-full bg-[#c41e3a] hover:bg-[#9e162e] text-[#fff8ee] py-2 mb-2 transition-colors">Admin Dashboard</button>}<button onClick={()=>{setOrdersOpen(true);setAccountOpen(false)}} className={`w-full border py-2 mb-2 hover:border-[#d4af37] transition-colors ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}>Your Orders</button><button onClick={signOut} className={`w-full border py-2 hover:border-[#c41e3a] hover:text-[#c41e3a] transition-colors ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}>Sign Out</button></div>}
          </div>
          <button onClick={()=>{setMenuOpen(false);setWishlistOpen(true)}} aria-label="Wishlist" className="relative hover:text-[#c41e3a] transition-colors"><Heart/>{wishlistProducts.length>0&&<span className="absolute -top-2 -right-2 bg-[#d4af37] text-[#240c11] text-[10px] font-semibold w-5 h-5 rounded-full flex items-center justify-center">{wishlistProducts.length}</span>}</button>
          <button onClick={()=>{setMenuOpen(false);setCartOpen(true)}} aria-label="Shopping bag" className="relative hover:text-[#c41e3a] transition-colors"><Bag/><span className="absolute -top-2 -right-2 bg-[#c41e3a] text-[#fff8ee] text-[10px] w-5 h-5 rounded-full flex items-center justify-center ring-1 ring-[#d4af37]">{cartCount}</span></button>
        </div>
      </header>

      {isMenuOpen&&(
        <div className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-[2px] flex" onClick={()=>setMenuOpen(false)}>
          <aside
            onClick={(e)=>e.stopPropagation()}
            aria-label="Categories menu"
            className={`w-full max-w-xs h-full border-r shadow-2xl flex flex-col ${card}`}
          >
            <div className={`p-5 border-b flex items-center justify-between ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}>
              <div>
                <p className={`text-[10px] uppercase tracking-[0.22em] ${dark?"text-[#ebd27c]":"text-[#a67c1a]"}`}>Browse</p>
                <h2 className="text-2xl font-normal" style={{fontFamily:"Cormorant Garamond, serif"}}>Categories</h2>
              </div>
              <button type="button" onClick={()=>setMenuOpen(false)} aria-label="Close categories menu" className="w-9 h-9 flex items-center justify-center hover:text-[#c41e3a]">
                <CloseIcon/>
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              {selectableCategories.map((c)=>{
                const isActive=category===c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={()=>{setMenuOpen(false);navigateCategory(c);}}
                    className={`w-full text-left px-4 py-3 text-xs uppercase tracking-[0.18em] border transition-colors ${
                      isActive
                        ? "bg-[#c41e3a] text-[#fff8ee] border-[#c41e3a]"
                        : "border-transparent hover:border-[#d4af37]/60 hover:text-[#c41e3a]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <main>
        <section className="relative min-h-[78vh] overflow-hidden">
          <img src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1800&q=90" alt="Fine jewelry" className="absolute inset-0 w-full h-full object-cover"/>
          <div className="absolute inset-0 bg-gradient-to-r from-[#24060d]/92 via-[#3a0a15]/55 to-transparent"/>
          <div className="relative min-h-[78vh] max-w-[1480px] mx-auto px-5 flex items-center">
            <div className="text-[#fbf5ea] max-w-2xl">
              <p className="text-[#ebd27c] uppercase tracking-[.28em] text-xs mb-5">Modern heirlooms · Hand finished</p>
              <h1 className="text-5xl sm:text-7xl xl:text-8xl leading-[.92] font-normal" style={{fontFamily:"Cormorant Garamond, serif"}}>Jewelry for<br/><i className="text-metallic-gold">your becoming.</i></h1>
              <p className="mt-7 max-w-xl text-sm sm:text-base leading-7 text-[#f5ebe0]/80">Distinctive pieces, consciously made in precious metals and ethically sourced stones. Designed to be lived in, not saved for later.</p>
              <button onClick={navigateAll} className="mt-8 btn-metallic-gold px-7 py-3 text-xs uppercase tracking-[.18em] font-medium">Explore the collection</button>
            </div>
          </div>
        </section>

        {authUser?.role==="admin"&&(
          <Suspense fallback={<section id="admin" className="max-w-[1480px] mx-auto px-5 py-12"><div className={`border p-8 text-sm opacity-70 ${card}`}>Loading admin dashboard…</div></section>}>
            <AdminDashboard
              dark={dark}
              card={card}
              money={money}
              products={products}
              categories={categories}
              selectableCategories={selectableCategories}
              selectedAdminCategory={selectedAdminCategory}
              newCategory={newCategory}
              setNewCategory={setNewCategory}
              categoryBusy={categoryBusy}
              addCategory={addCategory}
              deleteCategory={deleteCategory}
              adminForm={adminForm}
              setAdminForm={setAdminForm}
              imagePreview={imagePreview}
              setImageFile={setImageFile}
              setImagePreview={setImagePreview}
              addJewelry={addJewelry}
              removeJewelry={removeJewelry}
              editingProductId={editingProductId}
              startEditProduct={startEditProduct}
              cancelEditProduct={cancelEditProduct}
              adminOrders={adminOrders}
              adminProfiles={adminProfiles}
              adminOrdersLoading={adminOrdersLoading}
              adminOrdersError={adminOrdersError}
              refreshAdminOrders={refreshAdminOrders}
              onChangeOrderStatus={onChangeOrderStatus}
            />
          </Suspense>
        )}

        <section id="collection" className="max-w-[1480px] mx-auto px-5 py-20">
          <div className="flex flex-wrap items-end justify-between gap-5 mb-10">
            <div><p className={`uppercase tracking-[.24em] text-xs mb-2 ${dark?"text-[#ebd27c]":"text-[#c41e3a]"}`}>The collection</p><h2 className="text-4xl sm:text-5xl" style={{fontFamily:"Cormorant Garamond, serif"}}>{category==="All"?"All pieces":category}</h2></div>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e)=>setSearchQuery(e.target.value)}
                  placeholder="Search pieces, materials…"
                  aria-label="Search jewelry"
                  className={`w-full border px-4 py-2.5 text-sm bg-transparent focus:outline-none focus:border-[#d4af37] ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}
                />
              </div>
              <select value={sort} onChange={(e)=>setSort(e.target.value)} aria-label="Sort jewelry" className={`border px-4 py-2.5 text-sm bg-transparent focus:outline-none focus:border-[#d4af37] ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><option value="featured" className={dark?"bg-[#200c11]":"bg-white"}>Featured</option><option value="rating" className={dark?"bg-[#200c11]":"bg-white"}>Top rated</option><option value="low" className={dark?"bg-[#200c11]":"bg-white"}>Price low to high</option><option value="high" className={dark?"bg-[#200c11]":"bg-white"}>Price high to low</option></select>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mb-10">{categories.map((c)=><button key={c} onClick={()=>c==="All"?navigateAll():navigateCategory(c)} className={`px-5 py-2 border rounded-full text-xs uppercase tracking-widest transition-colors ${category===c?"bg-[#c41e3a] text-[#fff8ee] border-[#c41e3a]":`${dark?"border-[#5a3926]":"border-[#e4cf9f]"} hover:border-[#d4af37] hover:text-[#c41e3a]`}`}>{c}</button>)}</div>
          {filtered.length===0?(
            <div className={`border border-dashed p-14 text-center ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}>
              <p className="text-2xl mb-2" style={{fontFamily:"Cormorant Garamond, serif"}}>No pieces matched your filter</p>
              <p className="text-xs opacity-65 mb-6">Try clearing your search or choosing another category.</p>
              <button type="button" onClick={()=>{setSearchQuery("");navigateAll();}} className="btn-metallic-gold px-6 py-2.5 text-xs uppercase tracking-[0.16em] font-medium">View all pieces</button>
            </div>
          ):(
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-12">{filtered.map((p)=><article key={p.id} className="group"><button onClick={()=>openProduct(p)} className="block w-full text-left"><div className="overflow-hidden"><img src={p.image} alt={p.name} className="w-full h-[360px] object-cover group-hover:scale-[1.03] transition duration-700"/></div><p className={`text-[10px] uppercase tracking-[.18em] mt-4 ${dark?"text-[#ebd27c]":"text-[#a67c1a]"}`}>{p.category}</p><h3 className="text-xl mt-1" style={{fontFamily:"Cormorant Garamond, serif"}}>{p.name}</h3></button><p className="text-xs opacity-60 mt-1">{p.material}</p><div className="flex justify-between items-center mt-3"><b>{money(p.price)}</b><span className="text-xs opacity-65">★ {p.rating} ({p.reviews})</span></div><div className="flex gap-2 mt-4"><button onClick={()=>addCart(p)} className={`flex-1 border py-2.5 text-xs uppercase tracking-widest transition-colors hover:bg-[#c41e3a] hover:border-[#c41e3a] hover:text-[#fff8ee] ${dark?"border-[#d4af37]/70 text-[#ebd27c]":"border-[#d4af37] text-[#240c11]"}`}>Add to bag</button><button onClick={()=>toggleWish(p.id)} aria-label={wishlist.some((id)=>String(id)===String(p.id))?"Remove from wishlist":"Save to wishlist"} className={`border px-3 transition-colors ${wishlist.some((id)=>String(id)===String(p.id))?"text-[#c41e3a] border-[#c41e3a]":`${dark?"border-[#5a3926]":"border-[#e4cf9f]"} hover:border-[#d4af37] hover:text-[#c41e3a]`}`}><Heart/></button></div></article>)}</div>
          )}
        </section>
      </main>

      <footer className={`border-t px-5 py-14 ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><div className="max-w-[1480px] mx-auto grid md:grid-cols-3 gap-8"><div><img src={LOGO_URL} alt="Swetha's Bridal Jewels" className="w-20 h-20 object-contain mb-3"/><h2 className="text-2xl uppercase tracking-[.08em]" style={{fontFamily:"Cormorant Garamond, serif"}}>Swetha's Bridal Jewels</h2></div><div><p className="text-sm opacity-65 leading-7">Modern jewelry, consciously made. Designed for daily rituals and lasting stories.</p><div className={`flex flex-wrap gap-5 mt-5 text-xs uppercase tracking-[.14em] ${dark?"text-[#ebd27c]":"text-[#a67c1a]"}`}><a href="https://www.instagram.com/swethas_bridal_jewels/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#c41e3a] transition-colors"><InstagramIcon/>Instagram</a><a href="https://wa.me/message/MGTPOZBTXLZFP1" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#c41e3a] transition-colors"><WhatsAppIcon/>WhatsApp</a><a href="https://maps.apple.com/place?map=explore&address=41%2C+Subbarayan+Nagar%2C+Jagir+Ammapalayam%2C+Salem%2C+636302%2C+Tamil+Nadu%2C+India&coordinate=11.687227%2C78.118877&name=Dropped%2520Pin" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#c41e3a] transition-colors"><MapsIcon/>Maps</a></div></div><div className="text-sm md:text-right opacity-75 leading-7"><p>41, Subbarayan Nagar</p><p>Jagir Ammapalayam</p><p>Salem, 636302</p><p>Tamil Nadu, India</p><a href="tel:+919962988118" className={dark?"text-[#ebd27c] hover:text-[#c41e3a]":"text-[#c41e3a] hover:text-[#9e162e]"}>9962988118</a></div></div></footer>

      {active&&<div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4" onClick={()=>setActive(null)}><div onClick={(e)=>e.stopPropagation()} className={`max-w-4xl w-full grid md:grid-cols-2 gap-7 p-6 border relative ${card}`}><button type="button" onClick={()=>setActive(null)} aria-label="Close product details" className="absolute right-4 top-4 w-9 h-9 flex items-center justify-center hover:text-[#c41e3a]"><CloseIcon/></button><img src={active.image} alt={active.name} className="w-full h-[460px] object-cover"/><div className="flex flex-col"><p className={`text-xs uppercase tracking-widest ${dark?"text-[#ebd27c]":"text-[#a67c1a]"}`}>{active.category}</p><h2 className="text-4xl mt-3" style={{fontFamily:"Cormorant Garamond, serif"}}>{active.name}</h2><p className="text-xl mt-4">{money(active.price)}</p><p className="opacity-65 leading-7 mt-4">{active.description}</p><p className="text-sm mt-4"><b>Material:</b> {active.material}</p><div className="mt-auto pt-6 flex gap-2"><button onClick={()=>{addCart(active);setActive(null)}} className="flex-1 btn-metallic-gold py-3 uppercase tracking-widest text-xs font-medium">Add to bag</button><button type="button" onClick={()=>toggleWish(active.id)} aria-label="Toggle wishlist" className={`border px-4 transition-colors ${wishlist.some((id)=>String(id)===String(active.id))?"text-[#c41e3a] border-[#c41e3a]":`${dark?"border-[#5a3926]":"border-[#e4cf9f]"} hover:border-[#d4af37]`}`}><Heart/></button></div></div></div></div>}
      {wishlistOpen&&<div className="fixed inset-0 z-[70] bg-black/60 flex justify-end" onClick={()=>setWishlistOpen(false)}><aside onClick={(e)=>e.stopPropagation()} className={`w-full max-w-md h-full flex flex-col border-l ${card}`}><div className={`p-5 border-b flex justify-between items-center ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><b className="text-xl" style={{fontFamily:"Cormorant Garamond, serif"}}>Wishlist ({wishlistProducts.length})</b><button onClick={()=>setWishlistOpen(false)} aria-label="Close wishlist" className="hover:text-[#c41e3a]"><CloseIcon/></button></div><div className="flex-1 overflow-y-auto p-5 space-y-4">{wishlistProducts.length===0?<div className="py-12 text-center"><p className="opacity-65 mb-5">Your wishlist is empty.</p><button type="button" onClick={()=>{setWishlistOpen(false);navigateAll();}} className="btn-metallic-gold px-5 py-2.5 text-xs uppercase tracking-[0.16em] font-medium">Explore collection</button></div>:wishlistProducts.map((p)=><div key={p.id} className={`flex gap-3 border-b pb-4 ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><img src={p.image} alt={p.name} className="w-20 h-20 object-cover shrink-0"/><div className="flex-1 min-w-0"><button type="button" onClick={()=>{setWishlistOpen(false);openProduct(p);}} className="text-left font-medium hover:text-[#c41e3a] truncate block w-full">{p.name}</button><p className="text-sm mt-0.5">{money(p.price)}</p><div className="mt-2.5 flex gap-2"><button type="button" onClick={()=>{addCart(p);toggleWish(p.id);}} className="flex-1 bg-[#c41e3a] hover:bg-[#9e162e] text-[#fff8ee] py-1.5 text-[10px] uppercase tracking-wider">Move to bag</button><button type="button" onClick={()=>toggleWish(p.id)} className={`border px-2.5 py-1.5 text-[10px] uppercase tracking-wider hover:border-[#c41e3a] hover:text-[#c41e3a] ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}>Remove</button></div></div></div>)}</div></aside></div>}
      {cartOpen&&<div className="fixed inset-0 z-[70] bg-black/60 flex justify-end" onClick={()=>setCartOpen(false)}><aside onClick={(e)=>e.stopPropagation()} className={`w-full max-w-md h-full flex flex-col border-l ${card}`}><div className={`p-5 border-b flex justify-between items-center ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><b className="text-xl" style={{fontFamily:"Cormorant Garamond, serif"}}>Your bag ({cartCount})</b><button onClick={()=>setCartOpen(false)} aria-label="Close bag" className="hover:text-[#c41e3a]"><CloseIcon/></button></div><div className="flex-1 overflow-y-auto p-5 space-y-4">{cart.length===0?<div className="py-12 text-center"><p className="opacity-65 mb-5">Your bag is empty.</p><button type="button" onClick={()=>{setCartOpen(false);navigateAll();}} className="btn-metallic-gold px-5 py-2.5 text-xs uppercase tracking-[0.16em] font-medium">Explore collection</button></div>:cart.map((i)=>{const p=products.find((x)=>String(x.id)===String(i.productId));return p?<div key={i.productId} className={`flex gap-3 border-b pb-4 ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><img src={p.image} alt={p.name} className="w-20 h-20 object-cover shrink-0"/><div className="flex-1 min-w-0"><div className="flex justify-between gap-2"><b className="truncate">{p.name}</b><span className="text-sm font-semibold shrink-0">{money(p.price*i.quantity)}</span></div><p className="text-xs opacity-65">{money(p.price)} each</p><div className="mt-2.5 flex items-center justify-between"><div className={`inline-flex items-center border ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><button type="button" className="px-2.5 py-1 hover:text-[#c41e3a]" onClick={()=>{const n=cart.map((x)=>x.productId===i.productId?{...x,quantity:x.quantity-1}:x).filter((x)=>x.quantity>0);setCart(n);saveCart(userId,n).catch((e)=>notify(e.message));}}>−</button><b className="px-2 text-xs">{i.quantity}</b><button type="button" className="px-2.5 py-1 hover:text-[#c41e3a]" onClick={()=>{const n=cart.map((x)=>x.productId===i.productId?{...x,quantity:x.quantity+1}:x);setCart(n);saveCart(userId,n).catch((e)=>notify(e.message));}}>+</button></div><button type="button" onClick={()=>removeCartItem(i.productId)} className="text-[10px] uppercase tracking-wider text-[#c41e3a] hover:underline">Remove</button></div></div></div>:null})}</div>{cart.length>0&&<div className={`p-5 border-t ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><div className="flex justify-between items-baseline mb-4"><span className="text-xs uppercase tracking-[0.16em] opacity-70">Subtotal</span><b className="text-2xl" style={{fontFamily:"Cormorant Garamond, serif"}}>{money(subtotal)}</b></div><button onClick={checkout} className="w-full bg-[#c41e3a] hover:bg-[#9e162e] text-[#fff8ee] py-3 uppercase tracking-widest text-xs transition-colors">Checkout</button></div>}</aside></div>}
      {confirmedOrder&&<div className="fixed inset-0 z-[75] bg-black/70 flex items-center justify-center p-4" onClick={()=>setConfirmedOrder(null)}><div onClick={(e)=>e.stopPropagation()} className={`max-w-lg w-full p-7 sm:p-8 border shadow-2xl text-center ${card}`}><p className={`text-[10px] uppercase tracking-[0.26em] mb-2 ${dark?"text-[#ebd27c]":"text-[#a67c1a]"}`}>Order Confirmed</p><h2 className="text-4xl font-normal mb-2" style={{fontFamily:"Cormorant Garamond, serif"}}>Thank you for your order</h2><p className="text-xs opacity-70 mb-5">Reference: <span className="font-mono">{confirmedOrder.id}</span></p><div className={`text-left border p-4 mb-6 space-y-1.5 text-sm ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><p>{confirmedOrder.items?.map((i)=>`${i.quantity}× ${i.name}`).join(", ")}</p><p className="text-xs uppercase tracking-wider opacity-70 pt-1">Status: {confirmedOrder.status||"confirmed"} · Total: <b className="opacity-100">{money(Number(confirmedOrder.subtotal||0))}</b></p></div><div className="flex gap-3"><button type="button" onClick={()=>{setConfirmedOrder(null);setOrdersOpen(true);}} className={`flex-1 border py-2.5 text-xs uppercase tracking-[0.14em] hover:border-[#d4af37] ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}>View Orders</button><button type="button" onClick={()=>setConfirmedOrder(null)} className="flex-1 btn-metallic-gold py-2.5 text-xs uppercase tracking-[0.14em] font-medium">Continue Shopping</button></div></div></div>}
      {ordersOpen&&<div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4" onClick={()=>setOrdersOpen(false)}><div onClick={(e)=>e.stopPropagation()} className={`max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 border ${card}`}><div className="flex justify-between mb-5"><h2 className="text-3xl" style={{fontFamily:"Cormorant Garamond, serif"}}>Your orders</h2><button onClick={()=>setOrdersOpen(false)} className="hover:text-[#c41e3a]">×</button></div>{!authUser?<p>Sign in to view orders.</p>:orders.length===0?<p>No orders yet.</p>:orders.map((o)=><div key={o.id} className={`border p-4 mb-3 ${dark?"border-[#5a3926]":"border-[#e4cf9f]"}`}><b>{o.id}</b><p className="text-sm opacity-65">{o.status} · {money(o.subtotal)}</p><p className="text-sm mt-2">{o.items?.map((i)=>`${i.quantity}× ${i.name}`).join(", ")}</p></div>)}</div></div>}
      {authOpen&&<Suspense fallback={null}><AuthModal onClose={()=>setAuthOpen(false)} onAuthenticated={(u)=>{setAuthUser(u);notify(`Welcome, ${u.name}`)}}/></Suspense>}
      {toast&&<div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] bg-[#2b0b12] text-[#f5e3a8] border border-[#d4af37]/60 px-5 py-3 text-sm shadow-xl">{toast}</div>}
    </div>
  );
}
