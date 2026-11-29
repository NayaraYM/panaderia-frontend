import { listarProductos, obtenerProducto } from "./js/services/productoService.js";
import { listarCategorias } from "./js/services/categoriaService.js";
import { get, post } from "./js/api/httpClient.js";
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCAbkJOqpDNOJEx30LtyGp_NLIZSdYKU4s",
    authDomain: "dulce-horno-prod.firebaseapp.com",
    projectId: "dulce-horno-prod",
    storageBucket: "dulce-horno-prod.firebasestorage.app",
    messagingSenderId: "435669369171",
    appId: "1:435669369171:web:3bfa94f589bffd889da1a6"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let usuarioActual = null;
let rolActual = "cliente";

const $ = s => document.querySelector(s);
const escapeHtml = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => `S/ ${Number(n || 0).toFixed(2)}`;
const fallback = "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80";
const safeImage = u => {try {const x=new URL(u);return ["https:","http:"].includes(x.protocol)?x.href:fallback;}catch{return fallback;}};
let productos = [], carrito = new Map(), toastTimer;
try {const saved=JSON.parse(localStorage.getItem("dulceHornoCarrito")||"[]");if(Array.isArray(saved))carrito=new Map(saved.filter(x=>Array.isArray(x)&&x.length===2));}catch{}
function notify(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2700);}
function save(){try{localStorage.setItem("dulceHornoCarrito",JSON.stringify([...carrito]));}catch{}renderCart();}
function productById(id){return productos.find(p=>String(p.id)===String(id));}
function addToCart(id){const p=productById(id);if(!p)return notify("Producto no disponible.");const stock=Number(p.stock||0);const n=(carrito.get(String(id))||0)+1;if(n>stock)return notify("No hay más unidades disponibles.");carrito.set(String(id),n);save();notify("¡Agregado a tu carrito! ♡");}
function renderCart(){let count=0,total=0;const items=[];for(const [id,q] of carrito){const p=productById(id);if(!p)continue;const qty=Math.min(Number(q)||0,Number(p.stock)||0);if(qty<=0)continue;count+=qty;total+=qty*p.precioFinal;items.push(`<div class="cart-item"><img src="${escapeHtml(safeImage(p.imagen))}" alt=""><div><strong>${escapeHtml(p.nombre)}</strong><small>${money(p.precioFinal)} c/u</small><div class="qty-controls"><button data-action="minus" data-id="${escapeHtml(id)}" aria-label="Quitar una unidad">−</button><span>${qty}</span><button data-action="plus" data-id="${escapeHtml(id)}" aria-label="Agregar una unidad">+</button></div></div><button class="remove-item" data-action="remove" data-id="${escapeHtml(id)}">Quitar</button></div>`);}$("#cantidadCarrito").textContent=count;$("#carritoTotal").textContent=money(total);$("#carritoLista").innerHTML=items.length?items.join(""):'<div class="status">Tu carrito está vacío ♡<br>¡Elige algo delicioso!</div>';}
function openCart(){$("#overlay").classList.remove("hidden");$("#panelCarrito").classList.add("open");$("#panelCarrito").setAttribute("aria-hidden","false");}function closeCart(){$("#overlay").classList.add("hidden");$("#panelCarrito").classList.remove("open");$("#panelCarrito").setAttribute("aria-hidden","true");}
function closeDetail(){$("#modalOverlay").classList.add("hidden");$("#modalDetalle").classList.add("hidden");}

// ==========================================
// CONTROL DE SESIÓN Y ROLES (CLIENTE / EMPLEADO / ADMIN)
// ==========================================
function openAuthModal(modo = "login") {
    $("#authOverlay").classList.remove("hidden");
    $("#modalAuth").classList.remove("hidden");
    if (!usuarioActual) {
        if (modo === "registro") {
            $("#tabRegBtn").click();
        } else {
            $("#tabLoginBtn").click();
        }
    }
}
function closeAuthModal() {
    $("#authOverlay").classList.add("hidden");
    $("#modalAuth").classList.add("hidden");
}

$("#abrirAuth").addEventListener("click", () => openAuthModal("login"));
$("#cerrarAuth").addEventListener("click", closeAuthModal);
$("#authOverlay").addEventListener("click", closeAuthModal);

$("#tabLoginBtn").addEventListener("click", () => {
    $("#tabLoginBtn").classList.add("active");
    $("#tabRegBtn").classList.remove("active");
    $("#formLoginPublic").classList.remove("hidden");
    $("#formRegPublic").classList.add("hidden");
});

$("#tabRegBtn").addEventListener("click", () => {
    $("#tabRegBtn").classList.add("active");
    $("#tabLoginBtn").classList.remove("active");
    $("#formRegPublic").classList.remove("hidden");
    $("#formLoginPublic").classList.add("hidden");
});

onAuthStateChanged(auth, async (user) => {
    usuarioActual = user;
    if (user) {
        let nombreMostrar = user.email.split("@")[0];
        rolActual = user.email === "admin@dulcehorno.pe" ? "admin" : "cliente";

        try {
            const snap = await getDoc(doc(db, "usuarios", user.uid));
            if (snap.exists()) {
                const datos = snap.data();
                if (datos.nombre) nombreMostrar = datos.nombre;
                if (datos.rol) rolActual = datos.rol;
            }
        } catch {}

        $("#authBtnTexto").textContent = nombreMostrar;
        $("#authFormsWrapper").classList.add("hidden");
        $("#authLoggedWrapper").classList.remove("hidden");
        $("#loggedUserName").textContent = nombreMostrar;
        $("#loggedUserEmail").textContent = user.email;

        if (rolActual === "admin" || rolActual === "empleado") {
            $("#btnIrAdminModal").classList.remove("hidden");
        } else {
            $("#btnIrAdminModal").classList.add("hidden");
        }
    } else {
        rolActual = "cliente";
        $("#authBtnTexto").textContent = "Iniciar sesión";
        $("#authFormsWrapper").classList.remove("hidden");
        $("#authLoggedWrapper").classList.add("hidden");
    }
});

$("#formLoginPublic").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#pubLoginError").textContent = "";
    const btn = $("#btnPubLogin");
    btn.disabled = true;
    btn.textContent = "Ingresando...";

    const email = $("#pubLoginEmail").value.trim();
    const pass = $("#pubLoginPass").value;

    try {
        const cred = await signInWithEmailAndPassword(auth, email, pass);
        let rol = email === "admin@dulcehorno.pe" ? "admin" : "cliente";
        try {
            const snap = await getDoc(doc(db, "usuarios", cred.user.uid));
            if (snap.exists() && snap.data().rol) rol = snap.data().rol;
        } catch {}

        if (rol === "admin" || rol === "empleado") {
            window.location.href = "/admin.html";
            return;
        }
        closeAuthModal();
        notify("¡Bienvenido de vuelta a Dulce Horno! ♡");
    } catch {
        $("#pubLoginError").textContent = "Correo o contraseña incorrectos.";
    } finally {
        btn.disabled = false;
        btn.textContent = "Entrar";
    }
});

$("#formRegPublic").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#pubRegError").textContent = "";
    const btn = $("#btnPubReg");
    btn.disabled = true;
    btn.textContent = "Creando cuenta...";

    const nombreCompleto = $("#pubRegNombre").value.trim();
    const telefono = $("#pubRegTel").value.trim();
    const email = $("#pubRegEmail").value.trim();
    const pass = $("#pubRegPass").value;

    const partes = nombreCompleto.split(/\s+/);
    const nombre = partes[0] || nombreCompleto;
    const apellido = partes.slice(1).join(" ") || "-";

    try {
        // 1. Crea credenciales en Firebase Authentication
        const cred = await createUserWithEmailAndPassword(auth, email, pass);

        // 2. Guarda perfil y rol en Firestore
        await setDoc(doc(db, "usuarios", cred.user.uid), {
            nombre: nombreCompleto,
            telefono,
            correo: email,
            rol: "cliente"
        });

        // 3. Sincroniza con la API REST (.NET) solo si el correo aún no existe allí
        const clientesApi = await get("/clientes").catch(() => []);
        const yaExiste = Array.isArray(clientesApi) && clientesApi.some(
            c => String(c.correo || "").toLowerCase() === email.toLowerCase()
        );
        if (!yaExiste) {
            await post("/clientes", {
                nombre,
                apellido,
                telefono,
                correo: email,
                direccion: "Registrado desde tienda web"
            }).catch(() => {});
        }

        $("#formRegPublic").reset();
        closeAuthModal();
        notify("¡Cuenta creada! Ya puedes confirmar tu compra ♡");
    } catch (err) {
        $("#pubRegError").textContent = err.code === "auth/email-already-in-use"
            ? "Este correo ya está registrado. Inicia sesión."
            : "Error al registrar. Verifica tus datos.";
    } finally {
        btn.disabled = false;
        btn.textContent = "Crear cuenta y continuar";
    }
});

$("#btnPubLogout").addEventListener("click", async () => {
    await signOut(auth);
    closeAuthModal();
    notify("Sesión cerrada.");
});

// ==========================================
// CATÁLOGO, PROMOCIONES Y COMPRA PROTEGIDA
// ==========================================
function renderProducts(){const term=$("#buscar").value.toLowerCase().trim(),category=$("#filtroCategoria").value,order=$("#ordenar").value;let list=productos.filter(p=>(!category||p.categoria===category)&&[p.nombre,p.descripcion,p.sabor,p.categoria].some(v=>String(v||"").toLowerCase().includes(term)));if(order==="precio-asc")list.sort((a,b)=>a.precioFinal-b.precioFinal);if(order==="precio-desc")list.sort((a,b)=>b.precioFinal-a.precioFinal);if(order==="nombre")list.sort((a,b)=>a.nombre.localeCompare(b.nombre));$("#contadorProductos").textContent=`${list.length} ${list.length===1?"producto encontrado":"productos encontrados"}`;$("#productosGrid").innerHTML=list.map(p=>`<article class="product-card"><div class="product-photo"><img src="${escapeHtml(safeImage(p.imagen))}" alt="${escapeHtml(p.nombre)}" loading="lazy" onerror="this.onerror=null;this.src='${fallback}'"><span class="tag">${p.descuento>0?`-${Number(p.descuento)}% de descuento`:Number(p.stock)>0?"Disponible":"Agotado"}</span></div><div class="product-body"><span class="category-label">${escapeHtml(p.categoria)}</span><h3>${escapeHtml(p.nombre)}</h3><p class="product-desc">${escapeHtml(p.descripcion||p.sabor||"Una delicia para compartir")}</p><div class="product-price"><strong>${money(p.precioFinal)}</strong>${p.descuento>0?`<del>${money(p.precio)}</del>`:""}</div><div class="card-actions"><button class="add" data-action="add" data-id="${escapeHtml(p.id)}" ${Number(p.stock)<=0?"disabled":""}>${Number(p.stock)>0?"+ Agregar al carrito":"Sin stock"}</button><button class="details" data-action="detail" data-id="${escapeHtml(p.id)}">Ver detalle</button></div></div></article>`).join("");$("#estado").classList.toggle("hidden",list.length>0);if(!list.length)$("#estado").textContent="No encontramos productos con esos filtros. Prueba otra búsqueda ♡";}
function renderPromos(){
 const promos=productos.filter(p=>Number(p.descuento)>0).slice(0,4);
 const grid=$("#promocionesGrid");
 grid.innerHTML=promos.map(p=>`<article class="promo-card"><img src="${escapeHtml(safeImage(p.imagen))}" alt="${escapeHtml(p.nombre)}"><div><strong>${escapeHtml(p.nombre)}</strong><p>${Number(p.descuento)}% de descuento</p><span>${money(p.precioFinal)}</span><button type="button" data-action="add" data-id="${escapeHtml(p.id)}" ${Number(p.stock)<=0?"disabled":""}>Agregar al carrito</button></div></article>`).join("");
 $("#sinPromociones").classList.toggle("hidden",promos.length>0);
}
async function showDetail(id){const p=productById(id);if(!p)return;$("#detalleContenido").innerHTML=`<div class="detail-layout"><img src="${escapeHtml(safeImage(p.imagen))}" alt="${escapeHtml(p.nombre)}"><div><span class="category-label">${escapeHtml(p.categoria)}</span><h2>${escapeHtml(p.nombre)}</h2><p>${escapeHtml(p.descripcion||"Elaborado con mucho cariño.")}</p><p><b>Presentación:</b> ${escapeHtml(p.presentacion||"No especificada")}</p><p><b>Sabor:</b> ${escapeHtml(p.sabor||"No especificado")}</p><p><b>Ingredientes:</b> ${escapeHtml(p.ingrediente||"Consultar en tienda")}</p><h2 style="color:var(--pink-dark)">${money(p.precioFinal)}</h2><button class="button primary" data-action="add" data-id="${escapeHtml(p.id)}" ${Number(p.stock)<=0?"disabled":""}>Agregar al carrito ♡</button></div></div>`;$("#modalOverlay").classList.remove("hidden");$("#modalDetalle").classList.remove("hidden");try{const latest=await obtenerProducto(id);if(!latest)return;}catch{}}
async function load(){ $("#estado").classList.remove("hidden");$("#estado").textContent="Cargando delicias desde nuestra panadería... ♡";$("#reintentar").classList.add("hidden");try{const [prodResult,catResult]=await Promise.allSettled([listarProductos(),listarCategorias()]);if(prodResult.status!=="fulfilled")throw prodResult.reason;productos=prodResult.value;if(!Array.isArray(productos))throw new Error("Respuesta de productos no válida");let categorias=catResult.status==="fulfilled"&&Array.isArray(catResult.value)?catResult.value.filter(c=>c.activa!==false).map(c=>c.nombre):[...new Set(productos.map(p=>p.categoria))];$("#filtroCategoria").innerHTML='<option value="">Todas las categorías</option>'+categorias.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");$("#estado").classList.add("hidden");renderProducts();renderPromos();renderCart();if(catResult.status!=="fulfilled")notify("No se pudieron cargar las categorías; se muestran las disponibles.");}catch(err){$("#estado").textContent="No pudimos conectar con la panadería. Intenta nuevamente en unos momentos.";$("#reintentar").classList.remove("hidden");$("#contadorProductos").textContent="";console.error(err);}}

$("#abrirCarrito").addEventListener("click",openCart);
$("#comprarCarrito").addEventListener("click", async () => {
    if (carrito.size === 0) {
        return notify("Tu carrito está vacío.");
    }
    if (!usuarioActual) {
        closeCart();
        notify("Inicia sesión o regístrate para completar tu pedido.");
        return openAuthModal("registro");
    }

    const btnComprar = $("#comprarCarrito");
    btnComprar.disabled = true;
    btnComprar.textContent = "Procesando pedido...";

    try {
        // 1. Calcular el total actual del carrito
        let totalPedido = 0;
        for (const [id, q] of carrito) {
            const p = productById(id);
            if (p) totalPedido += Number(q) * Number(p.precioFinal);
        }

        // 2. Buscar el cliente en la API .NET por correo (o crearlo si aún no existe, ej. karen@gmail.com)
        const clientesApi = await get("/clientes").catch(() => []);
        let clienteApi = Array.isArray(clientesApi)
            ? clientesApi.find(c => String(c.correo || "").toLowerCase() === usuarioActual.email.toLowerCase())
            : null;

        if (!clienteApi) {
            const nombreCompleto = $("#authBtnTexto").textContent.trim();
            const partes = nombreCompleto.split(/\s+/);
            clienteApi = await post("/clientes", {
                nombre: partes[0] || nombreCompleto,
                apellido: partes.slice(1).join(" ") || "-",
                telefono: "999999999",
                correo: usuarioActual.email,
                direccion: "Pedido desde tienda web"
            });
        }

        // 3. Registrar el pedido real en la API .NET
        await post("/pedidos", {
            clienteId: Number(clienteApi.id),
            total: Number(totalPedido.toFixed(2)),
            estado: "Pendiente"
        });

        carrito.clear();
        save();
        closeCart();
        notify(`¡Gracias por tu compra, ${$("#authBtnTexto").textContent}! Pedido registrado ♡`);
    } catch (err) {
        console.error("Error al registrar pedido:", err);
        notify("No se pudo registrar el pedido en el servidor. Intenta nuevamente.");
    } finally {
        btnComprar.disabled = false;
        btnComprar.textContent = "Comprar";
    }
});

$("#promocionesGrid").addEventListener("click",e=>{const b=e.target.closest("button[data-action=add]");if(b)addToCart(b.dataset.id);});$("#cerrarCarrito").addEventListener("click",closeCart);$("#overlay").addEventListener("click",closeCart);$("#cerrarDetalle").addEventListener("click",closeDetail);$("#modalOverlay").addEventListener("click",closeDetail);$("#vaciarCarrito").addEventListener("click",()=>{carrito.clear();save();});$("#reintentar").addEventListener("click",load);["#buscar","#filtroCategoria","#ordenar"].forEach(sel=>$(sel).addEventListener(sel==="#buscar"?"input":"change",renderProducts));$("#productosGrid").addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;if(b.dataset.action==="add")addToCart(b.dataset.id);if(b.dataset.action==="detail")showDetail(b.dataset.id);});$("#detalleContenido").addEventListener("click",e=>{const b=e.target.closest("button[data-action=add]");if(b)addToCart(b.dataset.id);});$("#carritoLista").addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;const id=b.dataset.id,old=carrito.get(id)||0;if(b.dataset.action==="remove"||b.dataset.action==="minus"&&old<=1)carrito.delete(id);else if(b.dataset.action==="minus")carrito.set(id,old-1);else if(b.dataset.action==="plus"){const p=productById(id);if(p&&old<Number(p.stock))carrito.set(id,old+1);else notify("No hay más unidades disponibles.");}save();});document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeCart();closeDetail();closeAuthModal();}});renderCart();load();
