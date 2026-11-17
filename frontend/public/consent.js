/* Latente first-party consent preferences (not a certified IAB TCF CMP).
 * Default deny is pushed before Google tags; do not remove this script
 * while measurement is enabled. For EEA/UK/CH advertising use a certified CMP.
 */
(function () {
  "use strict";
  var key = "latente-cookie-preferences-v1";
  var dataLayer = window.dataLayer = window.dataLayer || [];
  // Google gtag/GTM consumes argument objects, not arbitrary array messages.
  // Queue both defaults and changes before or after the tag initializes.
  function gtag() { dataLayer.push(arguments); }
  function consent(command, settings) { gtag("consent", command, settings); }
  var denied = {ad_storage:"denied",analytics_storage:"denied",
    ad_user_data:"denied",ad_personalization:"denied"};
  consent("default", Object.assign({}, denied, {wait_for_update:500}));
  function stored() {
    try {
      var value = JSON.parse(localStorage.getItem(key) || "null");
      return ["all","analytics","none"].includes(value) ? value : null;
    } catch (_) {return null;}
  }
  function settings(value) {
    return {ad_storage:value==="all"?"granted":"denied",
      analytics_storage:value==="all"||value==="analytics"?"granted":"denied",
      ad_user_data:value==="all"?"granted":"denied",
      ad_personalization:value==="all"?"granted":"denied"};
  }
  var initial = stored();
  if (initial) consent("update",settings(initial));
  function language() {
    var choice;
    try {choice = localStorage.getItem("latente-language");} catch (_){}
    return choice==="en"||choice==="pt"?choice:"es";
  }
  var messages = {
    es:["Privacidad y cookies","Usamos medición de Google y anuncios de redes como Adsterra. Los banners de esa red solo se cargan si aceptás publicidad. Podés modificar tu elección.","Rechazar","Solo analíticas","Aceptar todo","Política de privacidad"],
    en:["Privacy and cookies","We use Google analytics and ads from networks such as Adsterra. Those banners load only if you accept advertising. You can change your choice.","Reject","Analytics only","Accept all","Privacy policy"],
    pt:["Privacidade e cookies","Usamos análise do Google e anúncios de redes como Adsterra. Esses banners só carregam se você aceitar publicidade. Você pode mudar sua escolha.","Rejeitar","Só análise","Aceitar tudo","Política de privacidade"]
  };
  var notice = null;
  function show() {
    if (!document.body) return;
    if (notice) notice.remove();
    var lang = language(), t=messages[lang];
    notice = document.createElement("section");
    notice.className="latente-consent";
    notice.setAttribute("role","dialog");
    notice.setAttribute("aria-label",t[0]);
    notice.setAttribute("aria-modal","false");
    var heading=document.createElement("strong");heading.textContent=t[0];
    var copy=document.createElement("p");copy.textContent=t[1];
    var more=document.createElement("a");
    more.href=lang==="en"?"/en/privacidad.html":lang==="pt"?"/pt/privacidad.html":"/privacidad.html";
    more.textContent=t[5];
    var choices=document.createElement("div");choices.className="latente-consent-actions";
    [["none",t[2]],["analytics",t[3]],["all",t[4]]].forEach(function(choice){
      var button=document.createElement("button");
      button.type="button";button.textContent=choice[1];button.dataset.choice=choice[0];
      button.addEventListener("click",function(){
        consent("update",settings(choice[0]));
        try {localStorage.setItem(key,JSON.stringify(choice[0]));} catch (_){}
        window.dispatchEvent(new Event("latente:consent-updated"));
        notice.remove();notice=null;
      });
      choices.appendChild(button);
    });
    notice.append(heading,copy,more,choices);
    document.body.appendChild(notice);
  }
  window.latenteManageCookies=show;
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){
    if(!initial||new URLSearchParams(location.search).get("consent")==="manage")show();
  },{once:true});
  else if(!initial||new URLSearchParams(location.search).get("consent")==="manage")show();
})();