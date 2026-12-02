/**
 * Bot de Telegram — Remesas El Samán
 * Proyecto de Apps Script NUEVO e independiente (no toques el de la API).
 * Lee tus tasas desde tu API actual, así que no depende de cómo la programaste.
 */
const API_URL   = "PEGA_AQUÍ_LA_MISMA_URL_DE_TU_API"; // la misma de const API_URL en index.html
const WHATSAPP  = "https://wa.me/573225762090";
const UMBRALES  = {COP:100000, VES:3000, PEN:80, MXN:400, ARS:20000, CLP:20000};
const props     = PropertiesService.getScriptProperties();
const TOKEN     = () => props.getProperty("BOT_TOKEN");      // lo da @BotFather
const CANAL     = () => props.getProperty("CHANNEL_ID");     // opcional: @tu_canal para el aviso diario

function tasas_() {
  const j = JSON.parse(UrlFetchApp.fetch(API_URL, {muteHttpExceptions:true}).getContentText());
  return j.rates || j.tasas || j;
}
const fmt_ = (n, d) => Number(n).toLocaleString("es-CO", {maximumFractionDigits: d === undefined ? 2 : d});

function mensajeTasas_() {
  const r = tasas_(), hoy = Utilities.formatDate(new Date(), "America/Bogota", "dd/MM/yyyy HH:mm");
  let t = "💱 *Tasas de hoy — Remesas El Samán*\n_" + hoy + " (hora Colombia)_\n\n";
  ["COP","PEN","MXN","ARS","CLP"].forEach(o => {
    const x = r[o] && r[o].VES; if (!x) return;
    t += "🇻🇪 *1 " + o + "* → Regular " + fmt_(x.regular, 4) + " · Preferencial " + fmt_(x.preferencial, 4) + " VES\n";
  });
  return t + "\n⭐ Preferencial desde: COP 100.000 · PEN 80 · MXN 400 · ARS 20.000 · CLP 20.000\n" +
         "Para calcular escribe, por ejemplo: `150000 COP`\n_La tasa final la confirma un asesor por WhatsApp._\n👉 " + WHATSAPP;
}

function calcular_(monto, o) {
  const x = (tasas_()[o] || {}).VES;
  if (!x) return "No tengo tasa para " + o + " → VES. Prueba con COP, PEN, MXN, ARS o CLP.";
  const pref = monto >= (x.umbralAplicado || UMBRALES[o]), tasa = pref ? x.preferencial : x.regular;
  return "📤 Envías: *" + fmt_(monto, 0) + " " + o + "*\n📥 Recibe: *" + fmt_(monto * tasa, 2) + " VES*\n" +
         "Tasa " + (pref ? "⭐ Preferencial" : "📊 Regular") + ": " + fmt_(tasa, 4) + "\n\n¿Lo confirmamos? 👉 " + WHATSAPP;
}

function responder_(texto) {
  const t = (texto || "").trim(), m = t.match(/^([\d.,]+)\s*([A-Za-z]{3})$/);
  if (m) return calcular_(parseFloat(m[1].replace(/\./g, "").replace(",", ".")), m[2].toUpperCase());
  if (/^\/start/i.test(t)) return "¡Hola! 👋 Soy el bot de *Remesas El Samán*.\n\n/tasas — ver las tasas de hoy\nEscribe un monto y moneda (ej. `100000 COP`) y te digo cuánto recibe tu familia en Venezuela.";
  return mensajeTasas_();
}

function doPost(e) {
  try {
    const m = JSON.parse(e.postData.contents).message;
    if (m && m.text) enviar_(m.chat.id, responder_(m.text));
  } catch (err) { console.error(err); }
  return ContentService.createTextOutput("ok");
}

function enviar_(chat, text) {
  UrlFetchApp.fetch("https://api.telegram.org/bot" + TOKEN() + "/sendMessage", {method:"post", contentType:"application/json",
    payload: JSON.stringify({chat_id: chat, text: text, parse_mode: "Markdown", disable_web_page_preview: true})});
}

/** Ejecútala UNA vez después de desplegar como "Aplicación web" */
function activarBot() {
  const url = ScriptApp.getService().getUrl();
  Logger.log(UrlFetchApp.fetch("https://api.telegram.org/bot" + TOKEN() + "/setWebhook?url=" + encodeURIComponent(url)).getContentText());
}

/** Aviso diario automático al canal. Actívalo con un activador de tiempo (ver LEEME) */
function publicarTasasDelDia() { if (CANAL()) enviar_(CANAL(), mensajeTasas_()); }
