// ================== Helpers ==================
const $ = id => document.getElementById(id);
const uid = () => '_' + Math.random().toString(36).substr(2,9);

// LocalStorage utils
const saveLS = (key,val)=>localStorage.setItem(key,JSON.stringify(val));
const loadLS = (key)=>JSON.parse(localStorage.getItem(key)||'[]');

// Keys
const LS = {
  USERS:"fo_users",
  SESSION:"fo_session",
  CART:"fo_cart",
  ORDERS:"fo_orders"
};

// State
let MENU = [
  {id:1, name:"Pizza", price:250},
  {id:2, name:"Burger", price:120},
  {id:3, name:"Pasta", price:150},
  {id:4, name:"Sandwich", price:100},
  {id:5, name:"Fries", price:80},
  {id:6, name:"Cold Drink", price:60},
  {id:7, name:"Momos", price:90},
  {id:8, name:"Ice Cream", price:70}
];
let CART = [];
let ORDERS = [];
let isLoginMode = true; // toggle login/signup

// ================== Snackbar ==================
function showSnack(msg){
  const bar = document.createElement("div");
  bar.style.position="fixed";
  bar.style.bottom="20px";
  bar.style.left="50%";
  bar.style.transform="translateX(-50%)";
  bar.style.background="#333";
  bar.style.color="#fff";
  bar.style.padding="10px 20px";
  bar.style.borderRadius="8px";
  bar.style.zIndex=9999;
  bar.innerText = msg;
  document.body.appendChild(bar);
  setTimeout(()=>bar.remove(),2500);
}

// ================== Auth ==================
function openModal(){ $("authModal").style.display="flex"; }
function closeModal(){ $("authModal").style.display="none"; }

function toggleAuth(){
  isLoginMode = !isLoginMode;
  $("modalTitle").innerText = isLoginMode ? "Login" : "Sign Up";
  document.querySelector(".toggle-link").innerText = isLoginMode
    ? "Don't have an account? Sign Up"
    : "Already have an account? Login";
}

function submitAuth(){
  const username = $("username").value.trim();
  const password = $("password").value.trim();
  if(!username || !password){ showSnack("⚠️ Fill all fields"); return; }

  let users = loadLS(LS.USERS);

  if(isLoginMode){
    // LOGIN
    const user = users.find(u=>u.username===username && u.password===password);
    if(!user){ showSnack("❌ Invalid username or password"); return; }
    saveLS(LS.SESSION, user);
    $("userName").innerText = user.username;
    closeModal();
    showSnack("✅ Logged in successfully!");
  }else{
    // SIGNUP
    if(users.find(u=>u.username===username)){ showSnack("⚠️ Username already exists"); return; }
    const newUser = {username, password};
    users.push(newUser);
    saveLS(LS.USERS, users);
    saveLS(LS.SESSION, newUser);
    $("userName").innerText = newUser.username;
    closeModal();
    showSnack("🎉 Account created & logged in!");
  }
}

// ================== Cart ==================
function addToCart(id){
  CART = loadLS(LS.CART);
  const idx = CART.findIndex(c=>c.id===id);
  if(idx>-1) CART[idx].qty++;
  else CART.push({id,qty:1});
  saveLS(LS.CART,CART);
  showSnack("🛒 Added to cart");
  renderCart();
}

function renderCart(){
  const box = $("cartBox");
  if(!box) return;
  CART = loadLS(LS.CART);
  box.innerHTML="";
  if(CART.length===0){ box.innerHTML='<div class="muted">Cart empty</div>'; return; }

  let total=0;
  CART.forEach(ci=>{
    const mi = MENU.find(m=>m.id===ci.id);
    if(!mi) return;
    total+=mi.price*ci.qty;
    const div=document.createElement("div");
    div.className="summary";
    div.innerHTML=`
      ${mi.name} x${ci.qty} = ₹${mi.price*ci.qty}
      <button onclick="removeFromCart(${mi.id})">❌</button>
    `;
    box.appendChild(div);
  });
  const t=document.createElement("div");
  t.className="total";
  t.innerHTML=`Total: ₹${total} <br><button onclick="checkout()">Proceed to Checkout</button>`;
  box.appendChild(t);
}

function removeFromCart(id){
  CART = loadLS(LS.CART);
  CART = CART.filter(c=>c.id!==id);
  saveLS(LS.CART,CART);
  renderCart();
}

function clearCart(){
  CART=[];
  saveLS(LS.CART,CART);
  renderCart();
}

// ================== Place Order ==================
function checkout(){
  if(CART.length===0){ showSnack("⚠️ Cart empty"); return; }
  $("cartModal").style.display="block";
  renderCart();
}

function placeOrderClient(){
  CART = loadLS(LS.CART);
  if(CART.length===0){ showSnack('🛒 Cart empty'); return; }

  const user = loadLS(LS.SESSION);
  if(!user){
    showSnack('⚠️ Please login first to place an order');
    openModal();
    return;
  }

  const items = CART.map(ci=>{
    const mi = MENU.find(m=>m.id===ci.id);
    return { id: mi.id, name: mi.name, price: mi.price, qty: ci.qty };
  });
  const total = items.reduce((s,it)=>s+it.price*it.qty,0);

  const newOrder = {
    id: uid(),
    user: user.username,
    ts: new Date().toLocaleString(),
    items,
    total
  };

  ORDERS = loadLS(LS.ORDERS);
  ORDERS.push(newOrder);
  saveLS(LS.ORDERS, ORDERS);

  clearCart();
  $("cartModal").style.display="none";
  showSnack("✅ Order placed successfully!");
  renderHistory();
}

// ================== History ==================
function renderHistory(){
  const box = $("historyBox");
  if(!box) return;
  const user = loadLS(LS.SESSION);
  if(!user){ box.innerHTML='<div class="muted">Login to see order history</div>'; return; }

  const list = loadLS(LS.ORDERS).filter(o=>o.user===user.username);
  if(list.length===0){ box.innerHTML='<div class="muted">No past orders</div>'; return; }

  box.innerHTML="";
  list.slice().reverse().forEach(order=>{
    const div=document.createElement("div");
    div.className="summary";
    div.innerHTML=`
      <div><b>🧾 Order ID:</b> ${order.id}</div>
      <div><b>📅 Date:</b> ${order.ts}</div>
      <div style="margin-top:6px;">
        ${order.items.map(it=>`${it.name} x${it.qty} — ₹${it.price*it.qty}`).join("<br/>")}
      </div>
      <div class="total">Total: ₹${order.total}</div>
    `;
    box.appendChild(div);
  });
}

// ================== Init ==================
window.onload = ()=>{
  const user = loadLS(LS.SESSION);
  if(user) $("userName").innerText = user.username;
  renderCart();
  renderHistory();
}
