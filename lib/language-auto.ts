/**
 * Первый заход по нейтральной ссылке: "/" (кнопка «Сайт» в Google-профиле)
 * или "/ru/...?lang=auto" (кнопки постов). Телефон на иврите получает /he,
 * все остальные остаются на русской версии. Русский среди языков телефона
 * важнее иврита. Прямые адреса /ru и /he и ручной выбор языка не трогаем.
 */
export const LANGUAGE_AUTO_SCRIPT = `(function(){try{
  var l=location,p=l.pathname,q=new URLSearchParams(l.search),auto=q.get('lang')==='auto';
  if(p!=='/'&&!(auto&&/^\\/ru(\\/|$)/.test(p)))return;
  var a=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']).map(function(x){return String(x).toLowerCase()});
  var he=a.some(function(x){return /^(he|iw)\\b/.test(x)}),ru=a.some(function(x){return /^(ru|uk|be)\\b/.test(x)});
  if(auto)q.delete('lang');
  var s=q.toString();s=s?'?'+s:'';
  if(he&&!ru)l.replace((p==='/'?'/he':p.replace(/^\\/ru/,'/he'))+s+l.hash);
  else if(auto)history.replaceState(history.state,'',p+s+l.hash);
}catch(e){}})();`;
