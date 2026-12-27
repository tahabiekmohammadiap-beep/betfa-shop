const $ = (s) => document.querySelector(s);
const registerForm = $("#registerForm"), loginForm = $("#loginForm");
document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === tab));
  registerForm.classList.toggle("hidden", tab.dataset.tab !== "register");
  loginForm.classList.toggle("hidden", tab.dataset.tab !== "login");
  $("#notice").textContent = "";
}));
async function send(url, data) {
  const response = await fetch(url, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "مشکلی پیش آمد.");
  return result;
}
function showProfile(user) {
  $("#profile").classList.remove("hidden");
  $("#profile").innerHTML = `<strong>خوش اومدی ${escapeText(user.name)} 👋</strong><br><span>${escapeText(user.email)}</span><br><button id="logout" class="submit-btn" style="margin-top:14px">خروج از حساب</button>`;
  $("#logout").addEventListener("click", async () => {
    await fetch("/api/logout", {method:"POST"});
    $("#profile").classList.add("hidden");
    $("#notice").textContent = "از حساب خارج شدی.";
  });
}
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
registerForm.addEventListener("submit", async e => {
  e.preventDefault(); $("#notice").textContent = "در حال ساخت حساب...";
  const data = Object.fromEntries(new FormData(registerForm));
  try { const result = await send("/api/register", data); $("#notice").textContent = result.message; showProfile(result.user); registerForm.reset(); }
  catch(err) { $("#notice").textContent = err.message; }
});
loginForm.addEventListener("submit", async e => {
  e.preventDefault(); $("#notice").textContent = "در حال ورود...";
  const data = Object.fromEntries(new FormData(loginForm));
  try { const result = await send("/api/login", data); $("#notice").textContent = result.message; showProfile(result.user); loginForm.reset(); }
  catch(err) { $("#notice").textContent = err.message; }
});
fetch("/api/me").then(r=>r.json()).then(data=>{if(data.user) showProfile(data.user)}).catch(()=>{});
