/* Вход в документы и курс Pllato: принимает пароль HR (проверка на HR-воркере)
   или отдельный пароль для документов (сравнение SHA-256, без раскрытия пароля в коде).
   Возвращает Promise<{ok:boolean}>, как fetch. */
(function(){
  var DOC_HASH = '462b6c1377ba87a8052098ecac5ab0d7d75534e99adf12831261cf2300d400d5';
  function sha(t){ return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function(b){ return Array.prototype.map.call(new Uint8Array(b), function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }); }
  window.pllatoDocLogin = function(hrw, pw){
    return sha(String(pw||'')).then(function(h){
      if (h === DOC_HASH) return { ok: true };
      return fetch(hrw + '/api/hr/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ password: pw }) });
    });
  };
})();
