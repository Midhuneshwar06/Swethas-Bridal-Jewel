import React, { useEffect, useMemo, useState } from "react";
import AuthModal from "./AuthModal";
import { getDemoSession, getSupabaseSession, onSupabaseAuthChange, signOutSupabase } from "./authService";
import { loadProducts, addProduct, removeProduct, saveLocalProducts, updateProductCategory, uploadProductImage } from "./productService";
import { loadCart, saveCart, loadWishlist, saveWishlist, createOrder, loadOrders } from "./commerceService";
import { supabase, hasSupabaseConfig } from "./supabaseClient";

const DEFAULT_CATEGORIES = ["All", "Rings", "Necklaces", "Earrings", "Bracelets"];
const CATEGORY_KEY = "swethas-bridal-jewels-custom-categories";
const LEGACY_CATEGORY_KEY = "xyz-jewelers-custom-categories";
const readCategories = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CATEGORY_KEY) || localStorage.getItem(LEGACY_CATEGORY_KEY));
    return Array.isArray(saved) && saved.length ? saved : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
};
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
const InstagramIcon=()=> <Icon size={18}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></Icon>;
const WhatsAppIcon=()=> <Icon size={18}><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-5.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 7.8c.3-.7.6-.7.9-.7h.4c.2 0 .4.1.5.4l.7 1.7c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4-.1.6.4.8 1.2 1.6 2 2 .3.1.5.1.7-.1l.8-.9c.2-.2.4-.3.7-.1l1.6.8c.3.1.4.3.4.5 0 .3-.2 1.1-.8 1.5-.6.5-1.4.7-2.3.4-1.1-.3-2.5-1-3.8-2.3-1.2-1.2-2-2.7-2.2-3.8-.2-.7 0-1.3.2-1.7Z"/></Icon>;
const MapsIcon=()=> <Icon size={18}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></Icon>;

export default function App() {
  const [theme,setTheme]=useState(()=>localStorage.getItem("xyz-theme")||"light");
  const [products,setProducts]=useState(PRODUCTS);
  const [category,setCategory]=useState("All");
  const [categories,setCategories]=useState(readCategories);
  const [newCategory,setNewCategory]=useState("");
  const [sort,setSort]=useState("featured");
  const [cart,setCart]=useState([]);
  const [wishlist,setWishlist]=useState([]);
  const [authUser,setAuthUser]=useState(()=>getDemoSession());
  const [authOpen,setAuthOpen]=useState(false);
  const [accountOpen,setAccountOpen]=useState(false);
  const [cartOpen,setCartOpen]=useState(false);
  const [ordersOpen,setOrdersOpen]=useState(false);
  const [orders,setOrders]=useState([]);
  const [active,setActive]=useState(null);
  const [toast,setToast]=useState("");
  const [adminForm,setAdminForm]=useState({name:"",category:"Rings",price:"",material:"",image:"",description:""});
  const [imageFile,setImageFile]=useState(null);
  const [imagePreview,setImagePreview]=useState("");
  const userId=authUser?.id;
  const notify=(m)=>{setToast(m);setTimeout(()=>setToast(""),2300)};
  const dark=theme==="dark";
  const bg=dark?"bg-[#11110f] text-[#f3efe6]":"bg-[#f7f2e9] text-[#1b1815]";
  const card=dark?"bg-[#1b1a17] border-[#34312b]":"bg-[#fffdf8] border-[#e2dacd]";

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
    return unsubscribe;
  },[]);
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

  const filtered=useMemo(()=>products.filter((p)=>category==="All"||p.category===category).sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:sort==="rating"?b.rating-a.rating:Number(b.featured)-Number(a.featured)),[products,category,sort]);
  const cartCount=cart.reduce((s,i)=>s+i.quantity,0);
  const subtotal=cart.reduce((s,i)=>s+(products.find((p)=>String(p.id)===String(i.productId))?.price||0)*i.quantity,0);
  const addCart=(p)=>{const n=cart.some((i)=>String(i.productId)===String(p.id))?cart.map((i)=>String(i.productId)===String(p.id)?{...i,quantity:i.quantity+1}:i):[...cart,{productId:p.id,quantity:1}];setCart(n);saveCart(userId,n).catch((e)=>notify(e.message));notify("Added to your bag")};
  const toggleWish=(id)=>{const n=wishlist.includes(id)?wishlist.filter((x)=>x!==id):[...wishlist,id];setWishlist(n);saveWishlist(userId,n).catch((e)=>notify(e.message))};
  const loadRazorpay=()=>new Promise((resolve,reject)=>{
    if(window.Razorpay)return resolve();
    const script=document.createElement("script");
    script.src="https://checkout.razorpay.com/v1/checkout.js";
    script.onload=resolve;
    script.onerror=()=>reject(new Error("Razorpay Checkout could not load."));
    document.head.appendChild(script);
  });
  const checkout=async()=>{
    if(!authUser){setAuthOpen(true);notify("Sign in to place your order");return}
    const items=cart.map((i)=>({productId:i.productId,quantity:i.quantity}));
    try{
      if(!hasSupabaseConfig){
        const orderItems=cart.map((i)=>{const p=products.find((x)=>String(x.id)===String(i.productId));return{productId:i.productId,name:p.name,price:p.price,quantity:i.quantity}});
        const o=await createOrder({userId,email:authUser.email,items:orderItems,subtotal});
        setOrders((x)=>[o,...x]);setCart([]);saveCart(userId,[]);setCartOpen(false);notify(`Order ${o.id||""} confirmed`);
        return;
      }
      const {data:created,error:createError}=await supabase.functions.invoke("create-razorpay-order",{body:{items}});
      if(createError)throw createError;
      await loadRazorpay();
      const options={
        key:created.key_id,
        amount:created.amount,
        currency:created.currency,
        order_id:created.order_id,
        name:"Swetha's Bridal Jewels",
        description:"Jewelry order",
        prefill:{name:authUser.name,email:authUser.email},
        theme:{color:"#b18a42"},
        handler:async(response)=>{
          try{
            const {data:verified,error:verifyError}=await supabase.functions.invoke("verify-razorpay-payment",{body:{...response,items}});
            if(verifyError)throw verifyError;
            setOrders((x)=>[verified.order,...x]);setCart([]);saveCart(userId,[]);setCartOpen(false);notify(`Order ${verified.order.id||""} confirmed`);
          }catch(e){notify(e.message);}
        }
      };
      const razorpay=new window.Razorpay(options);
      razorpay.on("payment.failed",(response)=>notify(response.error?.description||"Payment failed."));
      razorpay.open();
    }catch(e){notify(e.message);}
  };
  const addJewelry=async(e)=>{
    e.preventDefault();
    try{
      let imageUrl=adminForm.image.trim();
      if(imageFile) imageUrl=await uploadProductImage(imageFile);
      if(!imageUrl) throw new Error("Upload an image or enter an image URL.");
      const p={...adminForm,image:imageUrl,price:Number(adminForm.price),featured:false,rating:5,reviews:0,metals:["18k Yellow Gold"],sizes:["One Size"]};
      const saved=await addProduct(p);
      const n=[...products,saved];
      setProducts(n);saveLocalProducts(n);
      setAdminForm({name:"",category:"Rings",price:"",material:"",image:"",description:""});
      setImageFile(null);setImagePreview("");notify("Jewelry added");
    }catch(e){notify(e.message);}
  };
  const removeJewelry=async(id)=>{try{await removeProduct(id);const n=products.filter((p)=>p.id!==id);setProducts(n);saveLocalProducts(n);notify("Jewelry removed")}catch(e){notify(e.message)}};
  const saveCategories=(next)=>{setCategories(next);localStorage.setItem(CATEGORY_KEY,JSON.stringify(next));};
  const addCategory=()=>{const name=newCategory.trim();if(!name)return;if(categories.some((c)=>c.toLowerCase()===name.toLowerCase())){notify("Category already exists");return;}saveCategories([...categories,name]);setNewCategory("");notify("Collection category added");};
  const deleteCategory=async(name)=>{
    if(name==="All")return;
    const next=categories.filter((c)=>c!==name);
    const updated=products.map((p)=>p.category===name?{...p,category:"Uncategorized"}:p);
    try{
      await updateProductCategory(name,"Uncategorized");
      saveCategories(next);
      setProducts(updated);
      saveLocalProducts(updated);
      if(category===name)setCategory("All");
      notify("Collection category removed");
    }catch(e){notify(e.message);}
  };
  const signOut=async()=>{await signOutSupabase();setAuthUser(null);setAccountOpen(false);notify("Signed out")};

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bg}`} style={{fontFamily:"Inter, sans-serif"}}>
      <header className={`sticky top-0 z-50 border-b backdrop-blur-xl ${dark?"bg-[#11110f]/90 border-[#34312b]":"bg-[#f7f2e9]/90 border-[#e2dacd]"}`}>
        <div className="max-w-[1480px] mx-auto px-5 py-4 flex items-center gap-5">
          <button onClick={()=>window.scrollTo({top:0,behavior:"smooth"})} className="flex items-center gap-3 whitespace-nowrap">
            <img src={LOGO_URL} alt="Swetha's Bridal Jewels" className="w-12 h-12 object-contain"/>
            <span className="text-lg sm:text-xl uppercase font-medium tracking-[.08em]" style={{fontFamily:"Cormorant Garamond, serif"}}>Swetha's Bridal Jewels</span>
          </button>
          <nav className="hidden xl:flex gap-6 text-xs uppercase tracking-[.14em]">{categories.slice(1).map((c)=><button key={c} onClick={()=>navigateCategory(c)} className="hover:text-[#b18a42]">{c}</button>)}</nav>
          <div className="ml-auto"/>
          <button onClick={()=>setTheme(dark?"light":"dark")} aria-label="Toggle theme" className="w-10 h-10 border rounded-full flex items-center justify-center hover:text-[#b18a42]">{dark?"☀":"☾"}</button>
          <div className="relative">
            <button onClick={()=>authUser?setAccountOpen(!accountOpen):setAuthOpen(true)} aria-label="Account"><User/></button>
            {accountOpen&&authUser&&<div className={`absolute right-0 top-12 w-72 border shadow-2xl p-5 ${card}`}><p className="font-medium">{authUser.name}</p><p className="text-xs opacity-60 mb-4">{authUser.email}</p>{authUser.role==="admin"&&<button onClick={()=>{setAccountOpen(false);document.getElementById("admin")?.scrollIntoView({behavior:"smooth"})}} className="w-full bg-[#b18a42] text-white py-2 mb-2">Manage Jewelry</button>}<button onClick={()=>{setOrdersOpen(true);setAccountOpen(false)}} className="w-full border py-2 mb-2">Your Orders</button><button onClick={signOut} className="w-full border py-2">Sign Out</button></div>}
          </div>
          <button onClick={()=>setCartOpen(true)} className="relative"><Bag/><span className="absolute -top-2 -right-2 bg-[#b18a42] text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">{cartCount}</span></button>
        </div>
      </header>

      <main>
        <section className="relative min-h-[78vh] overflow-hidden">
          <img src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1800&q=90" alt="Fine jewelry" className="absolute inset-0 w-full h-full object-cover"/>
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent"/>
          <div className="relative min-h-[78vh] max-w-[1480px] mx-auto px-5 flex items-center">
            <div className="text-[#f8f3e8] max-w-2xl">
              <p className="text-[#d7b873] uppercase tracking-[.28em] text-xs mb-5">Modern heirlooms · Hand finished</p>
              <h1 className="text-5xl sm:text-7xl xl:text-8xl leading-[.92] font-normal" style={{fontFamily:"Cormorant Garamond, serif"}}>Jewelry for<br/><i>your becoming.</i></h1>
              <p className="mt-7 max-w-xl text-sm sm:text-base leading-7 text-white/75">Distinctive pieces, consciously made in precious metals and ethically sourced stones. Designed to be lived in, not saved for later.</p>
              <button onClick={()=>navigateCategory("Rings")} className="mt-8 bg-[#d7b873] text-[#171714] px-7 py-3 text-xs uppercase tracking-[.18em]">Explore the collection</button>
            </div>
          </div>
        </section>

        <section className="max-w-[1480px] mx-auto px-5 py-20">
          <div className="grid lg:grid-cols-[1fr_1.2fr] gap-10 items-end mb-12">
            <div><p className="text-[#b18a42] uppercase tracking-[.24em] text-xs mb-3">The signature edit</p><h2 className="text-4xl sm:text-6xl font-normal" style={{fontFamily:"Cormorant Garamond, serif"}}>Objects of<br/><i>quiet radiance.</i></h2></div>
            <p className="opacity-65 leading-7 max-w-xl lg:ml-auto">From sculptural gold to brilliant stones, each piece is made to feel personal from the first wear. Discover forms that are softened, balanced, and intentionally understated.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              ["The Ring Collection","Rings","https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85"],
              ["The Necklace Collection","Necklaces","https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85"],
              ["The Earring Collection","Earrings","https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85"],
              ["The Bracelet Collection","Bracelets","https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85"]
            ].map(([title,c,img])=> <button key={c} onClick={()=>navigateCategory(c)} className="group text-left"><div className="overflow-hidden"><img src={img} alt={title} className="w-full h-[360px] object-cover group-hover:scale-105 transition duration-700"/></div><div className="py-4"><h3 className="text-2xl" style={{fontFamily:"Cormorant Garamond, serif"}}>{title}</h3></div></button>)}
          </div>
        </section>

        {authUser?.role==="admin"&&<section id="admin" className={`max-w-[1480px] mx-auto m-5 border p-6 sm:p-8 ${card}`}><p className="text-[#b18a42] uppercase tracking-[.22em] text-xs mb-2">Private controls</p><h2 className="text-3xl mb-6" style={{fontFamily:"Cormorant Garamond, serif"}}>Manage collection</h2><div className="grid sm:grid-cols-[1fr_auto] gap-3 mb-8"><input value={newCategory} onChange={(e)=>setNewCategory(e.target.value)} placeholder="New collection category" className={`border px-3 py-2.5 bg-transparent ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}/><button onClick={addCategory} className="bg-[#b18a42] text-white px-5 py-2.5 text-xs uppercase tracking-widest">Create Category</button></div><div className="flex flex-wrap gap-2 mb-8">{categories.slice(1).map((c)=><span key={c} className={`inline-flex items-center gap-2 border px-3 py-2 text-xs ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}>{c}<button onClick={()=>deleteCategory(c)} className="text-red-500" aria-label={`Delete ${c}`}>×</button></span>)}</div><form onSubmit={addJewelry} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">{["name","price","material","description"].map((k)=><label key={k} className="text-xs uppercase tracking-widest">{k}<input required value={adminForm[k]} onChange={(e)=>setAdminForm({...adminForm,[k]:e.target.value})} type={k==="price"?"number":"text"} className={`mt-2 w-full border px-3 py-2.5 bg-transparent ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}/></label>)}<label className="text-xs uppercase tracking-widest">Image URL<input value={adminForm.image} onChange={(e)=>setAdminForm({...adminForm,image:e.target.value})} placeholder="Optional when uploading" className={`mt-2 w-full border px-3 py-2.5 bg-transparent ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}/></label><label className="text-xs uppercase tracking-widest">Upload Image<input type="file" accept="image/*" onChange={(e)=>{const file=e.target.files?.[0];setImageFile(file||null);setImagePreview(file?URL.createObjectURL(file):"")}} className={`mt-2 w-full border px-3 py-2.5 bg-transparent ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}/></label>{imagePreview&&<img src={imagePreview} alt="Product preview" className="w-full h-40 object-cover border"/>}<label className="text-xs uppercase tracking-widest">Category<select value={adminForm.category} onChange={(e)=>setAdminForm({...adminForm,category:e.target.value})} className={`mt-2 w-full border px-3 py-2.5 bg-transparent ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}>{categories.slice(1).map((c)=><option key={c} className={dark?"bg-[#111]":"bg-white"}>{c}</option>)}</select></label><button className="bg-[#b18a42] text-white py-3 self-end">Add jewelry</button></form><div className="space-y-2">{products.map((p)=><div key={p.id} className={`flex items-center gap-4 border p-3 ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}><img src={p.image} alt="" className="w-12 h-12 object-cover"/><b className="flex-1">{p.name}</b><span className="text-sm">{money(p.price)}</span><button onClick={()=>removeJewelry(p.id)} className="text-red-500 border border-red-500 px-3 py-1.5 text-xs uppercase">Remove</button></div>)}</div></section>}

        <section id="collection" className="max-w-[1480px] mx-auto px-5 py-20">
          <div className="flex flex-wrap justify-between gap-5 mb-10"><div><p className="text-[#b18a42] uppercase tracking-[.24em] text-xs mb-2">The collection</p><h2 className="text-4xl sm:text-5xl" style={{fontFamily:"Cormorant Garamond, serif"}}>{category==="All"?"All pieces":category}</h2></div><select value={sort} onChange={(e)=>setSort(e.target.value)} className={`border px-4 py-2.5 bg-transparent ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}><option value="featured" className={dark?"bg-[#111]":"bg-white"}>Featured</option><option value="rating" className={dark?"bg-[#111]":"bg-white"}>Top rated</option><option value="low" className={dark?"bg-[#111]":"bg-white"}>Price low to high</option><option value="high" className={dark?"bg-[#111]":"bg-white"}>Price high to low</option></select></div>
          <div className="flex flex-wrap gap-2 mb-10">{categories.map((c)=><button key={c} onClick={()=>c==="All"?navigateAll():navigateCategory(c)} className={`px-5 py-2 border rounded-full text-xs uppercase tracking-widest ${category===c?"bg-[#b18a42] text-white border-[#b18a42]":dark?"border-[#34312b]":"border-[#e2dacd]"}`}>{c}</button>)}</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-12">{filtered.map((p)=><article key={p.id} className="group"><button onClick={()=>setActive(p)} className="block w-full text-left"><div className="overflow-hidden"><img src={p.image} alt={p.name} className="w-full h-[360px] object-cover group-hover:scale-[1.03] transition duration-700"/></div><p className="text-[10px] uppercase tracking-[.18em] text-[#b18a42] mt-4">{p.category}</p><h3 className="text-xl mt-1" style={{fontFamily:"Cormorant Garamond, serif"}}>{p.name}</h3></button><p className="text-xs opacity-55 mt-1">{p.material}</p><div className="flex justify-between items-center mt-3"><b>{money(p.price)}</b><span className="text-xs opacity-60">★ {p.rating} ({p.reviews})</span></div><div className="flex gap-2 mt-4"><button onClick={()=>addCart(p)} className="flex-1 border border-[#b18a42] py-2.5 text-xs uppercase tracking-widest hover:bg-[#b18a42] hover:text-white">Add to bag</button><button onClick={()=>toggleWish(p.id)} className={`border px-3 ${wishlist.includes(p.id)?"text-[#b18a42]":dark?"border-[#34312b]":"border-[#e2dacd]"}`}><Heart/></button></div></article>)}</div>
        </section>
      </main>

      <footer className={`border-t px-5 py-14 ${dark?"border-[#34312b]":"border-[#e2dacd]"}`}><div className="max-w-[1480px] mx-auto grid md:grid-cols-3 gap-8"><div><img src={LOGO_URL} alt="Swetha's Bridal Jewels" className="w-20 h-20 object-contain mb-3"/><h2 className="text-2xl uppercase tracking-[.08em]" style={{fontFamily:"Cormorant Garamond, serif"}}>Swetha's Bridal Jewels</h2></div><div><p className="text-sm opacity-60 leading-7">Modern jewelry, consciously made. Designed for daily rituals and lasting stories.</p><div className="flex flex-wrap gap-5 mt-5 text-xs uppercase tracking-[.14em] text-[#b18a42]"><a href="https://www.instagram.com/swethas_bridal_jewels/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2"><InstagramIcon/>Instagram</a><a href="https://l.instagram.com/?u=https%3A%2F%2Fwa.me%2Fmessage%2FMGTPOZBTXLZFP1&e=AUARNGKEixIJ64fMDqw676D72bVfmd7GCgEpQDI3Ck9q1suFCoz8gwPPl41KHiIScnwSgDBcILCIyTOqDzaW54RHQ8uvOnNiNeE3PwgVB8tl69pM6-cpVnNzUVkKq1E26OjYXHfexeIJXaBUkopS4g" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2"><WhatsAppIcon/>WhatsApp</a><a href="https://maps.apple.com/place?map=explore&address=41%2C+Subbarayan+Nagar%2C+Jagir+Ammapalayam%2C+Salem%2C+636302%2C+Tamil+Nadu%2C+India&coordinate=11.687227%2C78.118877&name=Dropped%2520Pin" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2"><MapsIcon/>Maps</a></div></div><div className="text-sm md:text-right opacity-75 leading-7"><p>41, Subbarayan Nagar</p><p>Jagir Ammapalayam</p><p>Salem, 636302</p><p>Tamil Nadu, India</p><a href="tel:+919962988118" className="text-[#b18a42]">9962988118</a></div></div></footer>

      {active&&<div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-4" onClick={()=>setActive(null)}><div onClick={(e)=>e.stopPropagation()} className={`max-w-4xl w-full grid md:grid-cols-2 gap-7 p-6 ${card}`}><img src={active.image} alt={active.name} className="w-full h-[480px] object-cover"/><div className="flex flex-col"><p className="text-[#b18a42] text-xs uppercase tracking-widest">{active.category}</p><h2 className="text-4xl mt-3" style={{fontFamily:"Cormorant Garamond, serif"}}>{active.name}</h2><p className="text-xl mt-4">{money(active.price)}</p><p className="opacity-65 leading-7 mt-5">{active.description}</p><p className="text-sm mt-5"><b>Material:</b> {active.material}</p><button onClick={()=>{addCart(active);setActive(null)}} className="mt-auto bg-[#b18a42] text-white py-3 uppercase tracking-widest text-xs">Add to bag</button></div></div></div>}
      {cartOpen&&<div className="fixed inset-0 z-[70] bg-black/60 flex justify-end" onClick={()=>setCartOpen(false)}><aside onClick={(e)=>e.stopPropagation()} className={`w-full max-w-md h-full flex flex-col ${card}`}><div className="p-5 border-b flex justify-between"><b className="text-xl">Your bag ({cartCount})</b><button onClick={()=>setCartOpen(false)}>×</button></div><div className="flex-1 overflow-y-auto p-5 space-y-4">{cart.length===0?<p className="opacity-60">Your bag is empty.</p>:cart.map((i)=>{const p=products.find((x)=>String(x.id)===String(i.productId));return p?<div key={i.productId} className="flex gap-3 border-b pb-4"><img src={p.image} alt="" className="w-20 h-20 object-cover"/><div className="flex-1"><b>{p.name}</b><p>{money(p.price)}</p><div className="mt-2 flex gap-3"><button onClick={()=>{const n=cart.map((x)=>x.productId===i.productId?{...x,quantity:x.quantity-1}:x).filter((x)=>x.quantity>0);setCart(n);saveCart(userId,n)}}>−</button><b>{i.quantity}</b><button onClick={()=>{const n=cart.map((x)=>x.productId===i.productId?{...x,quantity:x.quantity+1}:x);setCart(n);saveCart(userId,n)}}>+</button></div></div></div>:null})}</div>{cart.length>0&&<div className="p-5 border-t"><p className="text-xl mb-4">Subtotal <b>{money(subtotal)}</b></p><button onClick={checkout} className="w-full bg-[#b18a42] text-white py-3 uppercase tracking-widest text-xs">Checkout</button></div>}</aside></div>}
      {ordersOpen&&<div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4" onClick={()=>setOrdersOpen(false)}><div onClick={(e)=>e.stopPropagation()} className={`max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 ${card}`}><div className="flex justify-between mb-5"><h2 className="text-3xl" style={{fontFamily:"Cormorant Garamond, serif"}}>Your orders</h2><button onClick={()=>setOrdersOpen(false)}>×</button></div>{!authUser?<p>Sign in to view orders.</p>:orders.length===0?<p>No orders yet.</p>:orders.map((o)=><div key={o.id} className="border p-4 mb-3"><b>{o.id}</b><p className="text-sm opacity-60">{o.status} · {money(o.subtotal)}</p><p className="text-sm mt-2">{o.items?.map((i)=>`${i.quantity}× ${i.name}`).join(", ")}</p></div>)}</div></div>}
      {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onAuthenticated={(u)=>{setAuthUser(u);notify(`Welcome, ${u.name}`)}}/>}
      {toast&&<div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] bg-[#171714] text-[#f8f3e8] px-5 py-3 text-sm shadow-xl">{toast}</div>}
    </div>
  );
}
