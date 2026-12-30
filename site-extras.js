(function(){"use strict";
/* Umami analytics placeholder: add website ID from cloud.umami.is to enable.
   <script defer src="https://cloud.umami.is/script.js" data-website-id="REPLACE_ME"></script> */
/* Translate: persists choice in localStorage + googtrans cookie, all pages. */
var sel=document.createElement("select");sel.id="lang-select";sel.setAttribute("aria-label","Language");
sel.style.cssText="position:fixed;top:70px;right:14px;z-index:2147483000;background:#0b1430;color:#dfe8ff;border:1px solid rgba(55,224,255,.5);border-radius:999px;padding:6px 10px";
[["en","English"],["hy","Հայերեն"],["fa","فارسی"],["es","Español"],["fr","Français"],["de","Deutsch"],["ru","Русский"],["ar","العربية"],["zh-CN","中文"],["ja","日本語"]].forEach(function(o){var op=document.createElement("option");op.value=o[0];op.textContent=o[1];sel.appendChild(op)});
var saved="en";try{saved=localStorage.getItem("site-lang")||"en"}catch(e){}
sel.value=saved;document.body.appendChild(sel);
var gt=document.createElement("div");gt.id="google_translate_element";gt.style.display="none";document.body.appendChild(gt);
window.googleTranslateElementInit=function(){new google.translate.TranslateElement({pageLanguage:"en",autoDisplay:false},"google_translate_element");if(saved!=="en")setTimeout(function(){applyLang(saved)},800)};
function applyLang(l){var c=document.querySelector(".goog-te-combo");if(c){c.value=l;c.dispatchEvent(new Event("change"))}}
sel.addEventListener("change",function(){var l=sel.value;try{localStorage.setItem("site-lang",l)}catch(e){}
 document.cookie="googtrans=/en/"+l+";path=/";applyLang(l);if(l==="en")location.reload()});
var gs=document.createElement("script");gs.src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";document.body.appendChild(gs);
/* Music player: cleared track Powers Rising (Mikael Hellman). */
var btn=document.createElement("button");btn.id="music-toggle";btn.type="button";btn.textContent="♪ Music: muted (tap to unmute)";
btn.style.cssText="position:fixed;left:14px;bottom:58px;z-index:2147483000;background:#0b1430;color:#dfe8ff;border:1px solid rgba(232,179,75,.6);border-radius:999px;padding:8px 14px;cursor:pointer";
document.body.appendChild(btn);var audio=null;
btn.addEventListener("click",function(){if(!audio){if(!window.BG_MUSIC)return;audio=new Audio(window.BG_MUSIC);audio.loop=true}
 if(audio.paused){audio.play();btn.textContent="♪ Music: on"}else{audio.pause();btn.textContent="♪ Music: muted (tap to unmute)"}});
})();
