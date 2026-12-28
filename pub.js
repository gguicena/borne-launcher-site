// Publicité : rien ne s'affiche tant que le compte AdSense n'est pas rempli dans mes-liens.js. Google demande lui-même l'accord pour les cookies.
{
const L=window.MES_LIENS||{};
if(/^ca-pub-\d{10,20}$/.test(L.pubGoogle||'')&&/^\d{6,14}$/.test(L.pubBloc||'')){const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+L.pubGoogle;document.head.append(s);for(const p of document.querySelectorAll('.pub')){p.hidden=false;p.textContent='Publicité';const i=document.createElement('ins');i.className='adsbygoogle';i.style.display='block';Object.assign(i.dataset,{adClient:L.pubGoogle,adSlot:L.pubBloc,adFormat:'auto',fullWidthResponsive:'true'});p.append(i);(window.adsbygoogle=window.adsbygoogle||[]).push({})}}
}
