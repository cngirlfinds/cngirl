const cats=["Camisetas","Chaquetas","Sudaderas y jerséis","Pantalones","Conjuntos","Vestidos y faldas","Ropa interior y baño","Zapatillas","Botas y botines","Zapatos y tacones","Sandalias y chanclas","Bolsos","Joyería","Accesorios","Maletas y equipaje","Perfumes","Electrónica"];
const lifestyleCats=["Peluches","Figuras","Juguetes y coleccionables","Decoración","Hogar & Bienestar"];
const featured=["Juicy Couture","Victoria's Secret","Rick Owens","Chrome Hearts","Miu Miu","Balenciaga","Nike","Vivienne Westwood"];
const palette={Negro:"#151515",Blanco:"#fff",Rosa:"#f28cbd",Rojo:"#ba2d3e",Azul:"#4c7dc3",Marrón:"#81583c",Gris:"#999",Verde:"#4d956d",Beige:"#d4bba0",Morado:"#8c61b0",Amarillo:"#edca53",Naranja:"#eb8843",Dorado:"#c6a24b",Plateado:"#b6bdc5"};

let products=[],brands=[],cat="",gender="",color="";
let visitasPorProducto={};
let catalogError=false;
let onlyFavorites=false;
const FAVORITES_KEY="cngirl-favorites-v1";
function readFavorites(){
 try{const value=JSON.parse(localStorage.getItem(FAVORITES_KEY)||"[]");return new Set(Array.isArray(value)?value.filter(k=>typeof k==="string"):[])}
 catch{return new Set()}
}
let savedFavorites=readFavorites();
// El nombre, marca y foto identifican el artículo sin depender de su posición ni su enlace.
function favoriteKey(p){
 return JSON.stringify([String(p.brand||"").trim().toLowerCase(),String(p.name||"").trim().toLowerCase(),String(p.previewOriginalImage||p.image||"").replace(/^\/assets\//,"assets/")]);
}
function activeFavoriteCount(){return products.filter(p=>savedFavorites.has(favoriteKey(p))).length}
function updateFavoriteUI(){
 const count=activeFavoriteCount();
 const toggle=el("favorites-toggle"),bottom=el("bottom-favorites");
 toggle.setAttribute("aria-label",t("Favoritos")+" ("+count+")");
 toggle.title=t("Favoritos");
 toggle.setAttribute("aria-pressed",String(onlyFavorites));
 bottom.setAttribute("aria-pressed",String(onlyFavorites));
 el("favorite-count").textContent=String(count);
 el("favorite-count").hidden=count===0;
 el("catalog-title").textContent=t(onlyFavorites?"Favoritos":"Novedades");
 el("return-catalog").hidden=!onlyFavorites;
 el("quick-categories").hidden=onlyFavorites;
}
function toggleFavorite(p,button){
 const key=favoriteKey(p);
 if(savedFavorites.has(key))savedFavorites.delete(key);else savedFavorites.add(key);
 try{localStorage.setItem(FAVORITES_KEY,JSON.stringify([...savedFavorites]))}
 catch{showStatus(t("No se pudieron guardar los favoritos en este navegador."))}
 const active=savedFavorites.has(key);
 if(onlyFavorites&&!active){render();el("catalog-title").setAttribute("tabindex","-1");el("catalog-title").focus({preventScroll:true})}
 else{paintFavorite(button,p);updateFavoriteUI()}
}
function paintFavorite(button,p){
 const active=savedFavorites.has(favoriteKey(p));
 button.textContent=active?"♥":"♡";
 button.setAttribute("aria-pressed",String(active));
 const label=t(active?"Quitar de favoritos":"Guardar en favoritos");
 button.title=label;
 button.setAttribute("aria-label",label+": "+(p.name||t("Producto")));
}
function showFavorites(open){
 onlyFavorites=open;
 menu(false);
 el("clear").onclick();
 el("catalogo").scrollIntoView({behavior:"smooth"});
}


const SUPABASE_STATS_URL="https://vrydzhkdofhmgkjpwywu.supabase.co/rest/v1/rpc/cngirl_public_views";
const SUPABASE_PUBLIC_KEY="sb_publishable_lf6NPiYEJqdvsW8PU1_VOA_nGuOinYb";

const el=id=>document.getElementById(id);
const norm=v=>String(v||"").trim().toLocaleLowerCase("es");

function normalizarBusqueda(v){
 return norm(v)
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"")
  .replace(/[’‘`´]/g,"'")
  .replace(/\s+/g," ");
}

// VISITAS PÚBLICAS
async function cargarVisitas(){
 try{
  const r=await fetch(SUPABASE_STATS_URL,{
   method:"POST",
   headers:{
    "apikey":SUPABASE_PUBLIC_KEY,
    "Content-Type":"application/json"
   },
   body:"{}"
  });

  if(!r.ok)throw Error("Error HTTP "+r.status);

  const datos=await r.json();
  visitasPorProducto={};

  datos.forEach(p=>{
   visitasPorProducto[String(p.product_id)]=Number(p.visitas)||0;
  });
 }catch(e){
  console.warn("No se pudieron cargar las visitas:",e);
 }
}

function makeButton(label,active,fn){
 const b=document.createElement("button");
 b.type="button";
 b.textContent=t(label);
 b.setAttribute("aria-pressed",String(active));
 b.className=active?"active":"";
 b.onclick=fn;
 return b;
}

// FILTROS
function filters(){
 renderQuickCategories();
 el("categories").replaceChildren();

 ["Todas",...cats].forEach(c=>{
  el("categories").append(
   makeButton(c,c==="Todas"?!cat:cat===c,()=>{
    cat=c==="Todas"?"":c;
    filters();
    render();
   })
  );
 });

 const titulo=document.createElement("div");
 titulo.textContent="🎀 "+t("Lifestyle & Coleccionables");
 titulo.style.cssText="font-weight:700;margin:14px 0 7px;color:#f0a3c6;width:100%";
 el("categories").append(titulo);

 lifestyleCats.forEach(c=>{
  el("categories").append(
   makeButton(c,cat===c,()=>{
    cat=cat===c?"":c;
    filters();
    render();
   })
  );
 });

 el("genders").replaceChildren();

 // UNISEX NO APARECE COMO BOTÓN.
 // SUS PRODUCTOS SIGUEN INCLUIDOS EN LOS DEMÁS FILTROS.
 ["Todos","Mujer","Hombre"].forEach(g=>{
  el("genders").append(
   makeButton(g,g==="Todos"?!gender:gender===g,()=>{
    gender=g==="Todos"?"":g;
    filters();
    render();
   })
  );
 });

 el("colors").replaceChildren();

 el("colors").append(
  makeButton("Todos",!color,()=>{
   color="";
   filters();
   render();
  })
 );

 Object.entries(palette).forEach(([name,hex])=>{
  const b=document.createElement("button");
  b.type="button";
  b.title=t(name);
  b.setAttribute("aria-label",t(name));
  b.setAttribute("aria-pressed",String(color===name));
  b.className="color-dot"+(color===name?" active":"");
  b.style.setProperty("--swatch",hex);

  b.onclick=()=>{
   color=color===name?"":name;
   filters();
   render();
  };

  el("colors").append(b);
 });
}

// MARCAS
function setBrand(b){
 const select=el("brand");

 if(b && !Array.from(select.options).some(o=>o.value===b)){
  select.add(new Option(b,b));
 }

 select.value=b;
 el("brand-search").value="";
 updateBrandOptions();
 render();

 el("catalogo").scrollIntoView({behavior:"smooth"});
}

function updateBrandOptions(){
 const search=normalizarBusqueda(el("brand-search").value);
 const select=el("brand");
 const selected=select.value;

 select.replaceChildren(new Option(t("Todas las marcas"),""));

 brands
  .filter(b=>
   normalizarBusqueda(b).includes(search)||
   b===selected
  )
  .forEach(b=>select.add(new Option(b,b)));

 if(selected&&!Array.from(select.options).some(o=>o.value===selected))select.add(new Option(selected,selected));
 select.value=selected;
}

function buscarMarcaConEnter(){
 const busqueda=normalizarBusqueda(el("brand-search").value);
 if(!busqueda)return;

 const marca=
  brands.find(b=>normalizarBusqueda(b)===busqueda)||
  brands.find(b=>normalizarBusqueda(b).startsWith(busqueda))||
  brands.find(b=>normalizarBusqueda(b).includes(busqueda));

 if(marca){
  setBrand(marca);
 }else{
  el("brand").value="";
  el("search").value=el("brand-search").value;
  el("header-search").value=el("brand-search").value;
  render();
  el("catalogo").scrollIntoView({behavior:"smooth"});
 }
}

// BUSCAR PRODUCTOS POR NOMBRE O MARCA
function coincideBusqueda(p,q){
 if(!q)return true;

 const marcasAdicionales=Array.isArray(p.extraBrands)
  ?p.extraBrands
  :[];

 const campos=[
  p.name,
  p.brand,
  p.category,
  t(p.category),
  ...marcasAdicionales
 ];

 const texto=normalizarBusqueda(campos.join(" "));

 if(texto.includes(q))return true;

 const palabras=q.split(/\s+/).filter(Boolean);

 if(palabras.length>1 &&
    palabras.every(palabra=>texto.includes(palabra))){
  return true;
 }

 return brands.some(marca=>{
  const nombreMarca=normalizarBusqueda(marca);

  if(!nombreMarca.includes(q))return false;

  return normalizarBusqueda(p.brand)===nombreMarca ||
   marcasAdicionales.some(b=>
    normalizarBusqueda(b)===nombreMarca
   );
 });
}

// FILTRO DE PRESUPUESTO (precios del catálogo en EUR).
function readPriceBounds(){
 const minInput=el("price-min"),maxInput=el("price-max");
 const parse=input=>input.value.trim()===""?null:Number(input.value);
 const min=parse(minInput),max=parse(maxInput);
 const invalidAmount=input=>input.validity?.badInput||input.validity?.stepMismatch;
 const invalidMin=invalidAmount(minInput)||(min!==null&&(!Number.isFinite(min)||min<0));
 const invalidMax=invalidAmount(maxInput)||(max!==null&&(!Number.isFinite(max)||max<0));
 const inverted=min!==null&&max!==null&&min>max;
 const valid=!invalidMin&&!invalidMax&&!inverted;
 minInput.setAttribute("aria-invalid",String(!!invalidMin||inverted));
 maxInput.setAttribute("aria-invalid",String(!!invalidMax||inverted));
 const error=el("price-error");
 error.hidden=valid;
 error.textContent=valid?"":t(inverted?"El mínimo no puede superar el máximo.":"Introduce un precio válido.");
 return {min,max,valid};
}
function matchesPrice(p,{min,max,valid}){
 if(!valid)return false;
 if(min===null&&max===null)return true;
 const numeric=v=>(typeof v==="number"||typeof v==="string"&&v.trim()!=="")&&Number.isFinite(Number(v))&&Number(v)>=0;
 const range=Array.isArray(p.priceEURRange)&&p.priceEURRange.length===2&&p.priceEURRange.every(numeric)&&Number(p.priceEURRange[0])<=Number(p.priceEURRange[1])?p.priceEURRange:null;
 if(!range&&!numeric(p.price))return false;
 const low=Number(range?range[0]:p.price),high=Number(range?range[1]:p.price);
 return (min===null||high>=min)&&(max===null||low<=max);
}

// MOSTRAR PRODUCTOS
function render(){
 const q=normalizarBusqueda(
  el("search").value||el("header-search").value
 );

 const b=el("brand").value;
 const budget=readPriceBounds();

 let arr=products.filter(p=>{
  const pg=norm(p.gender);
  const pc=norm(p.color);

  // LOS PRODUCTOS UNISEX APARECEN EN TODOS,
  // MUJER Y HOMBRE.
  const genderOk=
   !gender||
   pg===norm(gender)||
   (gender!=="Unisex"&&pg==="unisex");

  const brandOk=
   !b||
   normalizarBusqueda(p.brand)===normalizarBusqueda(b)||
   (
    Array.isArray(p.extraBrands)&&
    p.extraBrands.some(m=>
     normalizarBusqueda(m)===normalizarBusqueda(b)
    )
   );

  return (!onlyFavorites||savedFavorites.has(favoriteKey(p)))
   &&(!cat||norm(p.category)===norm(cat))
   &&brandOk
   &&genderOk
   &&(!color||pc===norm(color))
   &&matchesPrice(p,budget)
   &&coincideBusqueda(p,q);
 });

 arr=arr.filter(p=>/^https?:\/\//.test(p.url||""));
 const sort=el("sort").value;

 arr.sort((a,b)=>
  sort==="cheap"
   ?Number(a.price)-Number(b.price)
   :sort==="expensive"
   ?Number(b.price)-Number(a.price)
   :sort==="az"
   ?String(a.name).localeCompare(String(b.name),"es")
   :String(b.date||"").localeCompare(String(a.date||""))
 );

 updateFavoriteUI();
 el("count").textContent=arr.length.toLocaleString(currentLanguage)+" "+t(arr.length===1?"producto":"productos");

 const box=el("products");
 box.replaceChildren();

 if(!arr.length){
  const div=document.createElement("div");
  div.className="empty";

  div.textContent=!budget.valid?t("Revisa el intervalo de precios."):catalogError?t("Error al cargar el catálogo. Abre la web desde GitHub Pages."):onlyFavorites&&!activeFavoriteCount()?t("Todavía no tienes favoritos. Pulsa el corazón de cualquier producto para guardarlo."):products.some(p=>p&&!p._retired&&/^https?:\/\//.test(p.url||""))
   ?t("No encontramos productos con esos filtros ♡")
   :t("Próximamente, tus nuevos favoritos ♡ — Estamos preparando los primeros hallazgos de CNgirl.");

  box.append(div);
 }

 arr.forEach(p=>{
  if(!/^https?:\/\//.test(p.url||""))return;

  const id=products.indexOf(p);

  const a=document.createElement("a");
  a.className="product";
  a.href="producto.html?id="+encodeURIComponent(id);

  const img=document.createElement("img");
  img.src=(p.image||"").replace(/^\/assets\//,"assets/");
  img.alt=p.name||t("Producto");
  img.loading="lazy";

  const info=document.createElement("div");
  info.className="info";

  const brand=document.createElement("div");
  brand.className="brand";
  brand.textContent=p.brand||"";

  const name=document.createElement("h3");
  name.textContent=p.name||"";

  const price=document.createElement("strong");
  price.textContent=Number(p.price).toLocaleString(currentLanguage,{
   style:"currency",
   currency:"EUR"
  });

  const link=document.createElement("span");
  link.className="link";
  link.textContent=t("Ver fotos y producto")+" ↗";

  // CONTADOR DE VISITAS
  const contador=document.createElement("span");
  contador.className="cngirl-views";
  contador.setAttribute("aria-label",t("Visitas del producto"));

  contador.textContent=
   "👁️ "+(visitasPorProducto[String(id)]||0)
    .toLocaleString(currentLanguage);

  contador.style.display="inline-block";
  contador.style.marginTop="9px";
  contador.style.fontSize="13px";
  contador.style.color="#95657e";
  contador.style.fontWeight="600";

  info.append(brand,name,price,link,contador);
  a.append(img,info);
  const card=document.createElement("article");
  card.className="product-card";
  const favorite=document.createElement("button");
  favorite.type="button";
  favorite.className="product-favorite";
  paintFavorite(favorite,p);
  favorite.onclick=()=>toggleFavorite(p,favorite);
  card.append(a,favorite);
  box.append(card);
 });
}

// CARGAR CATÁLOGO
async function init(){
 try{
  const [loadedBrands,loadedProducts]=await Promise.all([
   fetch("data/brands.json").then(x=>{if(!x.ok)throw Error(x.status);return x.json()}),
   fetch("data/products.json",{cache:"no-cache"}).then(x=>{if(!x.ok)throw Error(x.status);return x.json()})
  ]);

  brands=Array.isArray(loadedBrands)?loadedBrands:[];

  products=Array.isArray(loadedProducts)
   ?loadedProducts
   :(loadedProducts&&typeof loadedProducts==="object"
     ?[loadedProducts]
     :[]);

  brands.forEach(b=>{
   const btn=document.createElement("button");
   btn.textContent=b;
   btn.onclick=()=>{if(onlyFavorites){onlyFavorites=false;el("clear").onclick()}setBrand(b)};
   el("all-brands").append(btn);
  });

  featured.forEach(b=>{
   const btn=document.createElement("button");
   btn.textContent=b;
   btn.onclick=()=>{if(onlyFavorites){onlyFavorites=false;el("clear").onclick()}setBrand(b)};
   el("featured").append(btn);
  });

  updateBrandOptions();
  filters();
  render();

  await cargarVisitas();
  render();

 }catch(e){
  console.error("Error al cargar el catálogo:",e);
  catalogError=true;
  render();
 }
}

// BUSCADOR GENERAL
["search","header-search"].forEach(id=>{
 el(id).addEventListener("input",()=>{
  const other=id==="search"
   ?"header-search"
   :"search";

  el(other).value=el(id).value;
  render();
 });
});

// FILTRO DE MARCAS Y ORDEN
["brand","sort"].forEach(id=>{
 el(id).addEventListener("change",render);
});

["price-min","price-max"].forEach(id=>{
 el(id).addEventListener("input",render);
 el(id).addEventListener("change",render);
});

// BUSCADOR DE MARCAS
el("brand-search").addEventListener(
 "input",
 updateBrandOptions
);

el("brand-search").addEventListener("keydown",e=>{
 if(e.key==="Enter"){
  e.preventDefault();
  buscarMarcaConEnter();
 }
});

// LIMPIAR FILTROS
el("clear").onclick=()=>{
 cat="";
 gender="";
 color="";

 el("search").value="";
 el("header-search").value="";
 el("brand").value="";
 el("brand-search").value="";
 el("sort").value="new";
 el("price-min").value="";
 el("price-max").value="";

 updateBrandOptions();
 filters();
 render();
};

// PANEL DE FILTROS
let previousPanelFocus=null;
const mobileLayout=window.matchMedia("(max-width:760px)");
function panel(open){
 if(open&&!mobileLayout.matches){el("filter-panel").scrollIntoView({block:"start"});return;}
 const wasOpen=el("filter-panel").classList.contains("open");
 if(open&&!wasOpen)previousPanelFocus=document.activeElement;
 if(open)menu(false);
 el("filter-panel").classList.toggle("open",open);
 el("toggle-filters").setAttribute("aria-expanded",String(open));
 el("filter-backdrop").hidden=!open;
 document.body.classList.toggle("filter-open",open);
 if(open){
  el("filter-panel").setAttribute("role","dialog");
  el("filter-panel").setAttribute("aria-modal","true");
  el("close-filters").focus();
 }else{
  el("filter-panel").removeAttribute("role");
  el("filter-panel").removeAttribute("aria-modal");
  if(wasOpen&&previousPanelFocus&&mobileLayout.matches)previousPanelFocus.focus();
 }
}

el("toggle-filters").onclick=()=>{
 panel(!el("filter-panel").classList.contains("open"));
};

el("close-filters").onclick=()=>panel(false);
el("apply-filters").onclick=()=>panel(false);



// Idiomas incluidos: ES, EN, CA, FR, IT, PT, DE. Los valores del catálogo
// siguen en español; solo cambian las etiquetas visibles.
const columns=["en","ca","fr","it","pt","de"];
const rows=[
["Precio (€)","Price (€)","Preu (€)","Prix (€)","Prezzo (€)","Preço (€)","Preis (€)"],
["Mínimo","Minimum","Mínim","Minimum","Minimo","Mínimo","Minimum"],
["Máximo","Maximum","Màxim","Maximum","Massimo","Máximo","Maximum"],
["El mínimo no puede superar el máximo.","The minimum cannot exceed the maximum.","El mínim no pot superar el màxim.","Le minimum ne peut pas dépasser le maximum.","Il minimo non può superare il massimo.","O mínimo não pode exceder o máximo.","Das Minimum darf das Maximum nicht überschreiten."],
["Introduce un precio válido.","Enter a valid price.","Introdueix un preu vàlid.","Saisissez un prix valide.","Inserisci un prezzo valido.","Introduza um preço válido.","Gib einen gültigen Preis ein."],
["Revisa el intervalo de precios.","Check the price range.","Revisa l'interval de preus.","Vérifiez la fourchette de prix.","Controlla l'intervallo di prezzo.","Verifica o intervalo de preços.","Überprüfe die Preisspanne."],
["Inicio","Home","Inici","Accueil","Home","Início","Start"],
["Categorías","Categories","Categories","Catégories","Categorie","Categorias","Kategorien"],
["Marcas","Brands","Marques","Marques","Brand","Marcas","Marken"],
["Novedades","New in","Novetats","Nouveautés","Novità","Novidades","Neuheiten"],
["Tutorial","Tutorial","Tutorial","Tutoriel","Tutorial","Tutorial","Anleitung"],
["Buscar","Search","Cerca","Rechercher","Cerca","Pesquisar","Suche"],
["Buscar productos y marcas...","Search products and brands...","Cerca productes i marques...","Rechercher produits et marques...","Cerca prodotti e brand...","Pesquisar produtos e marcas...","Produkte und Marken suchen..."],
["Buscar productos, marcas...","Search products, brands...","Cerca productes, marques...","Rechercher produits, marques...","Cerca prodotti, brand...","Pesquisar produtos, marcas...","Produkte, Marken suchen..."],
["Buscar productos y marcas","Search products and brands","Cerca productes i marques","Rechercher produits et marques","Cerca prodotti e brand","Pesquisar produtos e marcas","Produkte und Marken suchen"],
["Buscar productos","Search products","Cerca productes","Rechercher des produits","Cerca prodotti","Pesquisar produtos","Produkte suchen"],
["Idioma","Language","Idioma","Langue","Lingua","Idioma","Sprache"],
["Ir al catálogo","Go to catalog","Ves al catàleg","Voir le catalogue","Vai al catalogo","Ver catálogo","Zum Katalog"],
["Menú","Menu","Menú","Menu","Menu","Menu","Menü"],
["Filtros","Filters","Filtres","Filtres","Filtri","Filtros","Filter"],
["Filtros del catálogo","Catalog filters","Filtres del catàleg","Filtres du catalogue","Filtri del catalogo","Filtros do catálogo","Katalogfilter"],
["Filtrar","Filter","Filtra","Filtrer","Filtra","Filtrar","Filtern"],
["Cerrar filtros","Close filters","Tanca els filtres","Fermer les filtres","Chiudi filtri","Fechar filtros","Filter schließen"],
["Género","Gender","Gènere","Genre","Genere","Género","Geschlecht"],
["Filtrar por género","Filter by gender","Filtra per gènere","Filtrer par genre","Filtra per genere","Filtrar por género","Nach Geschlecht filtern"],
["Categoría","Category","Categoria","Catégorie","Categoria","Categoria","Kategorie"],
["Filtrar por categoría","Filter by category","Filtra per categoria","Filtrer par catégorie","Filtra per categoria","Filtrar por categoria","Nach Kategorie filtern"],
["Marca","Brand","Marca","Marque","Brand","Marca","Marke"],
["Buscar una marca...","Search for a brand...","Cerca una marca...","Rechercher une marque...","Cerca un brand...","Pesquisar uma marca...","Marke suchen..."],
["Buscar una marca","Search for a brand","Cerca una marca","Rechercher une marque","Cerca un brand","Pesquisar uma marca","Marke suchen"],
["Filtrar por marca","Filter by brand","Filtra per marca","Filtrer par marque","Filtra per brand","Filtrar por marca","Nach Marke filtern"],
["Todas las marcas","All brands","Totes les marques","Toutes les marques","Tutti i brand","Todas as marcas","Alle Marken"],
["Color","Colour","Color","Couleur","Colore","Cor","Farbe"],
["Filtrar por color","Filter by colour","Filtra per color","Filtrer par couleur","Filtra per colore","Filtrar por cor","Nach Farbe filtern"],
["Ordenar por","Sort by","Ordena per","Trier par","Ordina per","Ordenar por","Sortieren nach"],
["Ordenar productos","Sort products","Ordena els productes","Trier les produits","Ordina prodotti","Ordenar produtos","Produkte sortieren"],
["Más recientes","Newest","Més recents","Plus récents","Più recenti","Mais recentes","Neueste"],
["Precio: menor a mayor","Price: low to high","Preu: de menor a major","Prix : croissant","Prezzo: crescente","Preço: crescente","Preis: aufsteigend"],
["Precio: mayor a menor","Price: high to low","Preu: de major a menor","Prix : décroissant","Prezzo: decrescente","Preço: decrescente","Preis: absteigend"],
["Nombre: A-Z","Name: A-Z","Nom: A-Z","Nom : A-Z","Nome: A-Z","Nome: A-Z","Name: A-Z"],
["Limpiar filtros","Clear filters","Neteja filtres","Effacer les filtres","Cancella filtri","Limpar filtros","Filter zurücksetzen"],
["Ver productos","Show products","Mostra productes","Voir les produits","Mostra prodotti","Ver produtos","Produkte anzeigen"],
["Marcas populares","Popular brands","Marques populars","Marques populaires","Brand popolari","Marcas populares","Beliebte Marken"],
["Ver todas las marcas","View all brands","Mostra totes les marques","Voir toutes les marques","Vedi tutti i brand","Ver todas as marcas","Alle Marken anzeigen"],
["CNgirl reúne enlaces de compra externos. Haz clic en cualquier producto para visitar su tienda. Los precios pueden variar.","CNgirl brings together external shopping links. Click any product to visit its store. Prices may vary.","CNgirl reuneix enllaços de compra externs. Fes clic en un producte per visitar-ne la botiga. Els preus poden variar.","CNgirl rassemble des liens d'achat externes. Cliquez sur un produit pour visiter sa boutique. Les prix peuvent varier.","CNgirl raccoglie link di acquisto esterni. Clicca su un prodotto per visitare il negozio. I prezzi possono variare.","CNgirl reúne links de compra externos. Clique num produto para visitar a loja. Os preços podem variar.","CNgirl sammelt externe Kauflinks. Klicke auf ein Produkt, um den Shop zu besuchen. Preise können variieren."],
["Directorio independiente. No afiliado oficialmente a las marcas.","Independent directory. Not officially affiliated with the brands.","Directori independent. Sense afiliació oficial amb les marques.","Annuaire indépendant. Non affilié officiellement aux marques.","Directory indipendente. Non affiliata ufficialmente ai brand.","Diretório independente. Sem afiliação oficial às marcas.","Unabhängiges Verzeichnis. Keine offizielle Verbindung zu den Marken."],
["Navegación rápida","Quick navigation","Navegació ràpida","Navigation rapide","Navigazione rapida","Navegação rápida","Schnellnavigation"],
["Todas","All","Totes","Toutes","Tutte","Todas","Alle"],
["Todos","All","Tots","Tous","Tutti","Todos","Alle"],
["Mujer","Women","Dona","Femme","Donna","Mulher","Damen"],
["Hombre","Men","Home","Homme","Uomo","Homem","Herren"],
["Camisetas","T-shirts","Samarretes","T-shirts","Magliette","Camisetas","T-Shirts"],
["Chaquetas","Jackets","Jaquetes","Vestes","Giacche","Casacos","Jacken"],
["Sudaderas y jerséis","Hoodies & sweaters","Dessuadores i jerseis","Sweats et pulls","Felpe e maglioni","Sweatshirts e camisolas","Hoodies & Pullover"],
["Pantalones","Trousers","Pantalons","Pantalons","Pantaloni","Calças","Hosen"],
["Conjuntos","Sets","Conjunts","Ensembles","Completi","Conjuntos","Sets"],
["Zapatillas","Sneakers","Vambes","Baskets","Sneakers","Sapatilhas","Sneaker"],
["Botas y botines","Boots & ankle boots","Botes i botins","Bottes et bottines","Stivali e stivaletti","Botas e botins","Stiefel & Stiefeletten"],
["Zapatos y tacones","Shoes & heels","Sabates i talons","Chaussures et talons","Scarpe e tacchi","Sapatos e saltos","Schuhe & Absatzschuhe"],
["Sandalias y chanclas","Sandals & flip-flops","Sandàlies i xancletes","Sandales et tongs","Sandali e infradito","Sandálias e chinelos","Sandalen & Flip-Flops"],
["Bolsos","Bags","Bosses","Sacs","Borse","Bolsas","Taschen"],
["Joyería","Jewellery","Joieria","Bijoux","Gioielli","Joias","Schmuck"],
["Accesorios","Accessories","Accessoris","Accessoires","Accessori","Acessórios","Accessoires"],
["Vestidos y faldas","Dresses & skirts","Vestits i faldilles","Robes et jupes","Vestiti e gonne","Vestidos e saias","Kleider & Röcke"],
["Ropa interior y baño","Underwear & swimwear","Roba interior i bany","Sous-vêtements et maillots","Intimo e costumi da bagno","Roupa interior e de banho","Unterwäsche & Bademode"],
["Perfumes","Perfumes","Perfums","Parfums","Profumi","Perfumes","Parfüms"],
["Electrónica","Electronics","Electrònica","Électronique","Elettronica","Eletrónica","Elektronik"],
["Maletas y equipaje","Luggage","Maletes i equipatge","Bagages","Valigie e bagagli","Malas e bagagem","Gepäck"],
["Lifestyle & Coleccionables","Lifestyle & collectibles","Lifestyle i col·leccionables","Lifestyle et objets de collection","Lifestyle e collezionabili","Lifestyle e colecionáveis","Lifestyle & Sammlerstücke"],
["Peluches","Plush toys","Peluixos","Peluches","Peluche","Peluches","Plüschtiere"],
["Figuras","Figures","Figures","Figurines","Action figure","Figuras","Figuren"],
["Juguetes y coleccionables","Toys & collectibles","Joguines i col·leccionables","Jouets et objets de collection","Giocattoli e collezionabili","Brinquedos e colecionáveis","Spielzeug & Sammlerstücke"],
["Decoración","Decor","Decoració","Décoration","Decorazioni","Decoração","Dekoration"],
["Hogar & Bienestar","Home & wellness","Llar i benestar","Maison et bien-être","Casa e benessere","Casa e bem-estar","Wohnen & Wellness"],
["Negro","Black","Negre","Noir","Nero","Preto","Schwarz"],
["Blanco","White","Blanc","Blanc","Bianco","Branco","Weiß"],
["Rosa","Pink","Rosa","Rose","Rosa","Rosa","Rosa"],
["Rojo","Red","Vermell","Rouge","Rosso","Vermelho","Rot"],
["Azul","Blue","Blau","Bleu","Blu","Azul","Blau"],
["Marrón","Brown","Marró","Marron","Marrone","Castanho","Braun"],
["Gris","Grey","Gris","Gris","Grigio","Cinzento","Grau"],
["Verde","Green","Verd","Vert","Verde","Verde","Grün"],
["Beige","Beige","Beix","Beige","Beige","Bege","Beige"],
["Morado","Purple","Lila","Violet","Viola","Roxo","Lila"],
["Amarillo","Yellow","Groc","Jaune","Giallo","Amarelo","Gelb"],
["Naranja","Orange","Taronja","Orange","Arancione","Laranja","Orange"],
["Dorado","Gold","Daurat","Doré","Oro","Dourado","Gold"],
["Plateado","Silver","Platejat","Argenté","Argento","Prateado","Silber"],
["producto","product","producte","produit","prodotto","produto","Produkt"],
["productos","products","productes","produits","prodotti","produtos","Produkte"],
["Producto","Product","Producte","Produit","Prodotto","Produto","Produkt"],
["Ver fotos y producto","View photos & product","Veure fotos i producte","Voir photos et produit","Vedi foto e prodotto","Ver fotos e produto","Fotos & Produkt ansehen"],
["Visitas del producto","Product views","Visites del producte","Vues du produit","Visualizzazioni prodotto","Visualizações do produto","Produktaufrufe"],
["No encontramos productos con esos filtros ♡","No products match these filters ♡","No trobem productes amb aquests filtres ♡","Aucun produit ne correspond à ces filtres ♡","Nessun prodotto corrisponde ai filtri ♡","Nenhum produto corresponde aos filtros ♡","Keine Produkte für diese Filter ♡"],
["Próximamente, tus nuevos favoritos ♡ — Estamos preparando los primeros hallazgos de CNgirl.","Coming soon, your new favourites ♡ — We are preparing the first CNgirl finds.","Aviat, els teus nous preferits ♡ — Preparem les primeres troballes de CNgirl.","Bientôt vos nouveaux favoris ♡ — Nous préparons les premières trouvailles de CNgirl.","Presto i tuoi nuovi preferiti ♡ — Stiamo preparando le prime scoperte di CNgirl.","Em breve, os teus novos favoritos ♡ — Estamos a preparar os primeiros achados de CNgirl.","Bald deine neuen Favoriten ♡ — Wir bereiten die ersten CNgirl-Fundstücke vor."],
["Error al cargar el catálogo. Abre la web desde GitHub Pages.","Could not load the catalog. Open the website via GitHub Pages.","Error en carregar el catàleg. Obre el web des de GitHub Pages.","Erreur de chargement du catalogue. Ouvrez le site via GitHub Pages.","Impossibile caricare il catalogo. Apri il sito da GitHub Pages.","Erro ao carregar o catálogo. Abre o site através do GitHub Pages.","Katalog konnte nicht geladen werden. Öffne die Website über GitHub Pages."],
["¿Quieres traducir esta página?","Translate this page?","Vols traduir aquesta pàgina?","Traduire cette page ?","Vuoi tradurre questa pagina?","Queres traduzir esta página?","Diese Seite übersetzen?"],
["Navega por CN Girl en tu idioma.","Browse CN Girl in your language.","Navega per CN Girl en el teu idioma.","Naviguez sur CN Girl dans votre langue.","Esplora CN Girl nella tua lingua.","Navega na CN Girl no teu idioma.","Entdecke CN Girl in deiner Sprache."],
["Ahora no","Not now","Ara no","Pas maintenant","Non ora","Agora não","Jetzt nicht"],
["Traducir","Translate","Tradueix","Traduire","Traduci","Traduzir","Übersetzen"],
["Cerrar","Close","Tanca","Fermer","Chiudi","Fechar","Schließen"],
["Más categorías","More categories","Més categories","Plus de catégories","Altre categorie","Mais categorias","Weitere Kategorien"],
["Favoritos","Favourites","Preferits","Favoris","Preferiti","Favoritos","Favoriten"],
["Volver al catálogo","Back to catalog","Torna al catàleg","Retour au catalogue","Torna al catalogo","Voltar ao catálogo","Zurück zum Katalog"],
["Guardar en favoritos","Save to favourites","Desa als preferits","Ajouter aux favoris","Salva nei preferiti","Guardar nos favoritos","Zu Favoriten hinzufügen"],
["Quitar de favoritos","Remove from favourites","Treu dels preferits","Retirer des favoris","Rimuovi dai preferiti","Remover dos favoritos","Aus Favoriten entfernen"],
["Todavía no tienes favoritos. Pulsa el corazón de cualquier producto para guardarlo.","You have no favourites yet. Tap the heart on any product to save it.","Encara no tens preferits. Toca el cor de qualsevol producte per desar-lo.","Vous n’avez pas encore de favoris. Touchez le cœur d’un produit pour le sauvegarder.","Non hai ancora preferiti. Tocca il cuore di un prodotto per salvarlo.","Ainda não tens favoritos. Toca no coração de um produto para guardá-lo.","Du hast noch keine Favoriten. Tippe auf das Herz eines Produkts, um es zu speichern."],
["No se pudieron guardar los favoritos en este navegador.","Favourites could not be saved in this browser.","No s'han pogut desar els preferits en aquest navegador.","Impossible d’enregistrer les favoris dans ce navigateur.","Impossibile salvare i preferiti in questo browser.","Não foi possível guardar favoritos neste navegador.","Favoriten konnten in diesem Browser nicht gespeichert werden."]
];
const dictionary=Object.fromEntries(columns.map((lang,i)=>[lang,Object.fromEntries(rows.map(r=>[r[0],r[i+1]]))]));
const languageNames={es:"Español",en:"English",ca:"Català",fr:"Français",it:"Italiano",pt:"Português",de:"Deutsch",nl:"Nederlands",pl:"Polski",ro:"Română",sv:"Svenska",tr:"Türkçe",ar:"العربية",uk:"Українська",ru:"Русский",zh:"中文",ja:"日本語",ko:"한국어",hi:"हिन्दी",id:"Bahasa Indonesia",vi:"Tiếng Việt",th:"ไทย"};
let currentLanguage="es",suggestedLanguage="es",languageRequest=0,statusTimer;
const t=(key,lang=currentLanguage)=>dictionary[lang]?.[key]||key;
const getPref=key=>{try{return localStorage.getItem("cngirl-language-"+key)}catch{return null}};
const setPref=(key,value)=>{try{localStorage.setItem("cngirl-language-"+key,value)}catch{}};
function showStatus(message,timeout=6000){
 clearTimeout(statusTimer);el("language-status").textContent=message;el("language-status").hidden=false;
 if(timeout)statusTimer=setTimeout(()=>{el("language-status").hidden=true},timeout);
}
function closeStatus(){clearTimeout(statusTimer);el("language-status").hidden=true}
function applyLanguage(lang){
 currentLanguage=lang;document.documentElement.lang=lang;
 document.querySelectorAll("[data-i18n]").forEach(node=>node.textContent=t(node.dataset.i18n));
 document.querySelectorAll("[data-placeholder]").forEach(node=>node.placeholder=t(node.dataset.placeholder));
 document.querySelectorAll("[data-label]").forEach(node=>node.setAttribute("aria-label",t(node.dataset.label)));
 el("language").value=lang;
 updateBrandOptions();filters();render();
}
async function automaticDictionary(lang){
 if(typeof globalThis.Translator==="undefined")throw Error("Browser translation API unavailable");
 const options={sourceLanguage:"es",targetLanguage:lang};
 const availability=await globalThis.Translator.availability(options);
 if(availability==="unavailable")throw Error("Language unavailable");
 const translator=await globalThis.Translator.create(options);
 const next={};
 try{
  // Traducir solo etiquetas, nunca marcas, enlaces, precios o valores internos.
  for(let i=0;i<rows.length;i+=4){
   const part=rows.slice(i,i+4);
   const values=await Promise.all(part.map(row=>translator.translate(row[0])));
   part.forEach((row,j)=>next[row[0]]=values[j]);
  }
 }finally{translator.destroy?.()}
 dictionary[lang]=next;
 setPref("dictionary-"+lang,JSON.stringify(next));
}
async function selectLanguage(lang){
 const request=++languageRequest;
 el("translate-prompt").hidden=true;
 closeStatus();
 if(lang!=="es"&&!dictionary[lang]){
  showStatus("Preparing translation… / Preparando traducción…",0);
  try{await automaticDictionary(lang)}
  catch(e){
   if(request!==languageRequest)return;
   el("language").value=currentLanguage;
   showStatus("This language is unavailable here. Use your browser’s Translate page option. / Usa la opción Traducir página de tu navegador.",12000);
   return;
  }
 }
 if(request!==languageRequest)return;
 closeStatus();applyLanguage(lang);setPref("selected",lang);
}
function initLanguage(){
 const browser=(navigator.language||"es").toLowerCase().split("-")[0];
 if(/^[a-z]{2,3}$/.test(browser)&&!languageNames[browser]){
  try{languageNames[browser]=new Intl.DisplayNames([browser],{type:"language"}).of(browser)||browser.toUpperCase()}
  catch{languageNames[browser]=browser.toUpperCase()}
 }
 Object.entries(languageNames).forEach(([code,name])=>{
  const option=new Option(name,code);if(code!=="es"&&!columns.includes(code))option.textContent=name+" *";
  el("language").add(option);
 });
 el("language").title="* Automatic translation depends on your browser / Depende del navegador";
 el("language").addEventListener("change",()=>selectLanguage(el("language").value));
 const saved=getPref("selected");
 if(saved&&!dictionary[saved]&&saved!=="es"){
  try{const cached=JSON.parse(getPref("dictionary-"+saved));if(cached&&rows.every(row=>typeof cached[row[0]]==="string"))dictionary[saved]=cached}catch{}
 }
 if(saved&&languageNames[saved]){
  if(saved==="es"||dictionary[saved])applyLanguage(saved);
  // Los idiomas que requieren descarga se activan al pulsar el aviso, no sin permiso.
  else if(saved!=="es")suggestTranslation(saved);
 }else if(browser!=="es"&&getPref("dismissed")!==browser)suggestTranslation(browser);
}
function suggestTranslation(lang){
 if(!languageNames[lang])return;
 suggestedLanguage=lang;
 const copyLang=dictionary[lang]?lang:"en";
 el("translate-title").textContent=t("¿Quieres traducir esta página?",copyLang);
 el("translate-description").textContent=t("Navega por CN Girl en tu idioma.",copyLang)+" ("+languageNames[lang]+")";
 el("translate-no").textContent=t("Ahora no",copyLang);
 el("translate-yes").textContent=t("Traducir",copyLang);
 el("translate-close").setAttribute("aria-label",t("Cerrar",copyLang));
 el("translate-prompt").hidden=false;
}
function dismissTranslation(){
 setPref("dismissed",suggestedLanguage);
 el("translate-prompt").hidden=true;
}
el("translate-no").onclick=dismissTranslation;
el("translate-close").onclick=dismissTranslation;
el("translate-yes").onclick=()=>selectLanguage(suggestedLanguage);

// Accesos rápidos móviles: las categorías corresponden al catálogo actual.
const shortcutCategories=[["Camisetas","👕"],["Zapatillas","👟"],["Bolsos","👜"],["Joyería","◇"],["Sudaderas y jerséis","♧"],["Accesorios","✧"],["Botas y botines","🥾"],["Más categorías","☷"]];
function renderQuickCategories(){
 const box=el("quick-categories");box.replaceChildren();
 shortcutCategories.forEach(([label,icon])=>{
  const b=document.createElement("button");b.type="button";
  const mark=document.createElement("span");mark.textContent=icon;mark.setAttribute("aria-hidden","true");
  const name=document.createElement("span");name.textContent=t(label);b.append(mark,name);
  if(label===cat)b.classList.add("active");
  if(label!=="Más categorías")b.setAttribute("aria-pressed",String(label===cat));
  b.onclick=()=>{if(label==="Más categorías"){panel(true);return}cat=cat===label?"":label;filters();render();el("products").scrollIntoView({block:"start",behavior:"smooth"})};
  box.append(b);
 });
}
function menu(open){
 el("main-nav").classList.toggle("open",open);
 el("menu-toggle").setAttribute("aria-expanded",String(open));
 el("menu-toggle").textContent=open?"✕":"☰";
}
el("menu-toggle").onclick=()=>menu(!el("main-nav").classList.contains("open"));
el("main-nav").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{
 menu(false);
 if(onlyFavorites&&["#catalogo","#inicio"].includes(a.getAttribute("href"))){onlyFavorites=false;el("clear").onclick()}
}));
function focusSearch(){
 menu(false);
 el("catalogo").scrollIntoView({block:"start",behavior:"smooth"});
 el("search").focus({preventScroll:true});
}
el("mobile-search-link").onclick=focusSearch;
el("bottom-search").onclick=focusSearch;
el("bottom-filters").onclick=()=>panel(true);
el("favorites-toggle").onclick=()=>showFavorites(!onlyFavorites);
el("bottom-favorites").onclick=()=>showFavorites(!onlyFavorites);
document.querySelector(".mobile-bottom a[href='#inicio']")?.addEventListener("click",()=>{if(onlyFavorites){onlyFavorites=false;el("clear").onclick()}});
el("return-catalog").onclick=()=>showFavorites(false);
window.addEventListener("storage",event=>{if(event.key===FAVORITES_KEY){savedFavorites=readFavorites();render()}});

el("filter-backdrop").onclick=()=>panel(false);
mobileLayout.addEventListener("change",()=>{panel(false);menu(false)});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"){
  if(el("filter-panel").classList.contains("open"))panel(false);
  else if(el("main-nav").classList.contains("open")){menu(false);el("menu-toggle").focus()}
  else if(!el("translate-prompt").hidden)dismissTranslation();
 }
 if(event.key==="Tab"&&el("filter-panel").classList.contains("open")){
  const nodes=[...el("filter-panel").querySelectorAll("button,input,select,a[href]")].filter(node=>!node.disabled&&node.getClientRects().length);
  if(!nodes.length)return;
  if(event.shiftKey&&document.activeElement===nodes[0]){event.preventDefault();nodes.at(-1).focus()}
  else if(!event.shiftKey&&document.activeElement===nodes.at(-1)){event.preventDefault();nodes[0].focus()}
 }
});
initLanguage();
init();
